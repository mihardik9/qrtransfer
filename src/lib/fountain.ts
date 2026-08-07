import { PacketHeader, FountainPacket } from '../types';

// Simple CRC16 for fast frame integrity verification
export function crc16(data: Uint8Array): number {
  let crc = 0xffff;
  for (let i = 0; i < data.length; i++) {
    crc ^= data[i];
    for (let j = 0; j < 8; j++) {
      if (crc & 1) {
        crc = (crc >> 1) ^ 0xa001;
      } else {
        crc = crc >> 1;
      }
    }
  }
  return crc & 0xffff;
}

// Generate a 4-character hex session ID
export function generateSessionId(): string {
  const chars = '0123456789abcdef';
  let result = '';
  for (let i = 0; i < 4; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

// PRNG for deterministic pseudo-random degree and index generation for LT codes
function lcg(seed: number) {
  let s = seed;
  return function () {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

// Ideal / Robust Soliton degree distribution selector
function getDegree(seq: number, K: number): number {
  if (seq < K) return 1; // Systematic packets first
  const rand = lcg(seq)();
  if (K <= 2) return Math.min(2, K);
  // Pick degree between 2 and Math.min(K, 8)
  if (rand < 0.5) return 2;
  if (rand < 0.8) return 3;
  if (rand < 0.95) return 4;
  return Math.min(K, 5 + Math.floor(rand * (K - 5)));
}

function getIndices(seq: number, K: number, degree: number): number[] {
  if (degree === 1 && seq < K) {
    return [seq];
  }
  const rng = lcg(seq + 7919);
  const indicesSet = new Set<number>();
  while (indicesSet.size < degree) {
    const idx = Math.floor(rng() * K);
    indicesSet.add(idx);
  }
  return Array.from(indicesSet).sort((a, b) => a - b);
}

// Convert Uint8Array to Base64
export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Convert Base64 to Uint8Array
export function base64ToBytes(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export class FountainEncoder {
  private fileData: Uint8Array;
  private fileName: string;
  private fileType: string;
  private blockSize: number;
  private K: number; // total blocks
  private blocks: Uint8Array[];
  private sessionId: string;
  private seqCounter: number = 0;
  private fileCrc: number;

  constructor(fileData: Uint8Array, fileName: string, fileType: string, blockSize: number = 500, sessionId?: string) {
    this.fileData = fileData;
    this.fileName = fileName;
    this.fileType = fileType;
    this.blockSize = blockSize;
    this.sessionId = sessionId || generateSessionId();
    this.fileCrc = crc16(fileData);

    // Calculate total blocks K
    this.K = Math.ceil(fileData.length / blockSize);
    this.blocks = [];
    for (let i = 0; i < this.K; i++) {
      const start = i * blockSize;
      const end = Math.min(start + blockSize, fileData.length);
      const chunk = new Uint8Array(blockSize); // padded with 0 if last
      chunk.set(fileData.subarray(start, end));
      this.blocks.push(chunk);
    }
  }

  public getSessionId(): string {
    return this.sessionId;
  }

  public getTotalBlocks(): number {
    return this.K;
  }

  public getPayloadSize(): number {
    return this.fileData.length;
  }

  public getBlockSize(): number {
    return this.blockSize;
  }

  public getFileName(): string {
    return this.fileName;
  }

  public getFileType(): string {
    return this.fileType;
  }

  // Get next Fountain packet (QR string)
  public nextPacket(): { rawString: string; seq: number; isSystematic: boolean } {
    const seq = this.seqCounter++;
    const degree = getDegree(seq, this.K);
    const indices = getIndices(seq, this.K, degree);

    // XOR blocks together
    const payloadBlock = new Uint8Array(this.blockSize);
    for (const idx of indices) {
      const srcBlock = this.blocks[idx];
      for (let b = 0; b < this.blockSize; b++) {
        payloadBlock[b] ^= srcBlock[b];
      }
    }

    const payloadCrc = crc16(payloadBlock);
    const b64Payload = bytesToBase64(payloadBlock);
    const indicesStr = indices.join('.');

    // Format: DEC1|SessionId|K|Seq|Degree|Indices|FileName|FileType|TotalSize|PayloadCrc|Base64Payload
    // For systematic packets, we include header details
    const rawString = [
      'DEC1',
      this.sessionId,
      this.K,
      seq,
      degree,
      indicesStr,
      encodeURIComponent(this.fileName),
      encodeURIComponent(this.fileType || 'application/octet-stream'),
      this.fileData.length,
      payloadCrc,
      b64Payload,
    ].join('|');

    return {
      rawString,
      seq,
      isSystematic: seq < this.K,
    };
  }

  public resetSequence(): void {
    this.seqCounter = 0;
  }
}

export class FountainDecoder {
  private sessionId: string | null = null;
  private K: number = 0;
  private blockSize: number = 0;
  private totalPayloadSize: number = 0;
  private fileName: string = '';
  private fileType: string = '';

  private solvedBlocks: (Uint8Array | null)[] = [];
  private solvedCount: number = 0;

  // Linear system equations for degree > 1 blocks that can't be resolved immediately
  private equations: Array<{ indices: Set<number>; payload: Uint8Array }> = [];

  // Metrics
  private receivedSeqSet = new Set<number>();
  private framesNew: number = 0;
  private framesDup: number = 0;
  private framesRedundant: number = 0;

  public parsePacket(rawString: string): {
    success: boolean;
    reason?: string;
    isNew?: boolean;
    isDuplicate?: boolean;
    isRedundant?: boolean;
    isComplete?: boolean;
  } {
    if (!rawString.startsWith('DEC1|')) {
      return { success: false, reason: 'Invalid header prefix' };
    }

    const parts = rawString.split('|');
    if (parts.length < 11) {
      return { success: false, reason: 'Incomplete packet format' };
    }

    const [, sessId, kStr, seqStr, degreeStr, indicesStr, fileNameEnc, fileTypeEnc, totalSizeStr, crcStr, b64Payload] = parts;

    const K = parseInt(kStr, 10);
    const seq = parseInt(seqStr, 10);
    const degree = parseInt(degreeStr, 10);
    const totalSize = parseInt(totalSizeStr, 10);
    const expectedCrc = parseInt(crcStr, 10);
    const indices = indicesStr.split('.').map((x) => parseInt(x, 10)).filter((x) => !isNaN(x));

    if (isNaN(K) || isNaN(seq) || isNaN(degree) || isNaN(totalSize) || isNaN(expectedCrc)) {
      return { success: false, reason: 'Malformed numeric headers' };
    }

    let payload: Uint8Array;
    try {
      payload = base64ToBytes(b64Payload);
    } catch {
      return { success: false, reason: 'Base64 decode failed' };
    }

    // Verify payload CRC
    if (crc16(payload) !== expectedCrc) {
      return { success: false, reason: 'CRC mismatch - corrupt frame' };
    }

    // First frame initialization
    if (!this.sessionId) {
      this.sessionId = sessId;
      this.K = K;
      this.totalPayloadSize = totalSize;
      this.blockSize = payload.length;
      this.fileName = decodeURIComponent(fileNameEnc);
      this.fileType = decodeURIComponent(fileTypeEnc);
      this.solvedBlocks = new Array(K).fill(null);
    } else if (this.sessionId !== sessId) {
      // Session mismatch
      return { success: false, reason: 'Session ID mismatch' };
    }

    // Duplicate sequence check
    if (this.receivedSeqSet.has(seq)) {
      this.framesDup++;
      return { success: true, isDuplicate: true };
    }
    this.receivedSeqSet.add(seq);

    // If already fully solved, packet is redundant
    if (this.solvedCount >= this.K) {
      this.framesRedundant++;
      return { success: true, isRedundant: true, isComplete: true };
    }

    // Attempt to solve using new equation
    const indicesSet = new Set(indices);
    const processed = this.addEquation(indicesSet, payload);

    if (processed.useful) {
      this.framesNew++;
    } else {
      this.framesRedundant++;
    }

    return {
      success: true,
      isNew: processed.useful,
      isRedundant: !processed.useful,
      isComplete: this.solvedCount >= this.K,
    };
  }

  private addEquation(indices: Set<number>, payload: Uint8Array): { useful: boolean } {
    // 1. Reduce current equation using already solved blocks
    const reducedPayload = new Uint8Array(payload);
    const remainingIndices = new Set<number>();

    for (const idx of indices) {
      if (this.solvedBlocks[idx] !== null) {
        // XOR out known solved block
        const solved = this.solvedBlocks[idx]!;
        for (let b = 0; b < reducedPayload.length; b++) {
          reducedPayload[b] ^= solved[b];
        }
      } else {
        remainingIndices.add(idx);
      }
    }

    if (remainingIndices.size === 0) {
      // All blocks were already solved, no new info
      return { useful: false };
    }

    // If only 1 unknown block remains, we have solved a new block!
    if (remainingIndices.size === 1) {
      const solvedIdx = Array.from(remainingIndices)[0];
      this.solvedBlocks[solvedIdx] = reducedPayload;
      this.solvedCount++;

      // Cascade solve pending equations in system
      this.cascadeSolve();
      return { useful: true };
    }

    // Otherwise store as equation if it adds linear information
    this.equations.push({ indices: remainingIndices, payload: reducedPayload });
    this.cascadeSolve();
    return { useful: true };
  }

  private cascadeSolve(): void {
    let progress = true;
    while (progress) {
      progress = false;
      for (let i = this.equations.length - 1; i >= 0; i--) {
        const eq = this.equations[i];
        const newIndices = new Set<number>();
        const newPayload = new Uint8Array(eq.payload);

        for (const idx of eq.indices) {
          if (this.solvedBlocks[idx] !== null) {
            const solved = this.solvedBlocks[idx]!;
            for (let b = 0; b < newPayload.length; b++) {
              newPayload[b] ^= solved[b];
            }
          } else {
            newIndices.add(idx);
          }
        }

        if (newIndices.size === 0) {
          this.equations.splice(i, 1);
        } else if (newIndices.size === 1) {
          const solvedIdx = Array.from(newIndices)[0];
          this.solvedBlocks[solvedIdx] = newPayload;
          this.solvedCount++;
          this.equations.splice(i, 1);
          progress = true; // Cascade again!
        } else {
          eq.indices = newIndices;
          eq.payload = newPayload;
        }
      }
    }
  }

  public getProgress(): {
    solvedCount: number;
    totalK: number;
    percentage: number;
    isComplete: boolean;
  } {
    const totalK = this.K || 1;
    const percentage = Math.min(100, Math.round((this.solvedCount / totalK) * 100));
    return {
      solvedCount: this.solvedCount,
      totalK,
      percentage,
      isComplete: this.solvedCount >= totalK && totalK > 0,
    };
  }

  public getStats() {
    return {
      sessionId: this.sessionId || '----',
      blockLen: this.blockSize,
      payloadSize: this.totalPayloadSize,
      framesNew: this.framesNew,
      framesDup: this.framesDup,
      framesRedundant: this.framesRedundant,
      solvedCount: this.solvedCount,
      totalK: this.K,
      fileName: this.fileName,
      fileType: this.fileType,
    };
  }

  public getSolvedBlocksMap(): boolean[] {
    if (!this.K) return [];
    return this.solvedBlocks.map((b) => b !== null);
  }

  public assembleFile(): { blob: Blob; fileName: string; fileType: string } | null {
    if (this.solvedCount < this.K || !this.K) return null;

    // Combine blocks up to totalPayloadSize
    const fullBuffer = new Uint8Array(this.totalPayloadSize);
    let offset = 0;

    for (let i = 0; i < this.K; i++) {
      const block = this.solvedBlocks[i];
      if (!block) return null;
      const bytesToCopy = Math.min(block.length, this.totalPayloadSize - offset);
      fullBuffer.set(block.subarray(0, bytesToCopy), offset);
      offset += bytesToCopy;
    }

    const blob = new Blob([fullBuffer], { type: this.fileType || 'application/octet-stream' });
    return {
      blob,
      fileName: this.fileName || 'transferred_file',
      fileType: this.fileType || 'application/octet-stream',
    };
  }

  public reset(): void {
    this.sessionId = null;
    this.K = 0;
    this.blockSize = 0;
    this.totalPayloadSize = 0;
    this.fileName = '';
    this.fileType = '';
    this.solvedBlocks = [];
    this.solvedCount = 0;
    this.equations = [];
    this.receivedSeqSet.clear();
    this.framesNew = 0;
    this.framesDup = 0;
    this.framesRedundant = 0;
  }
}
