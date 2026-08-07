export type AppMode = 'sender' | 'receiver' | 'dual' | 'about';

export interface TransferStats {
  captureFps: number;
  decodeFps: number;
  isLocked: boolean;
  droppedFrames: number;
  goodputKbps: number;
  elapsedSeconds: number;
  framesNew: number;
  framesDup: number;
  framesRedundant: number;
  sessionId: string;
  blockLen: number;
  payloadSize: number; // in bytes
}

export interface FileMetadata {
  name: string;
  size: number;
  type: string;
  checksum: string; // CRC32 or simple hash
  totalBlocks: number;
  blockSize: number;
}

export interface PacketHeader {
  magic: number;      // 1 byte (0xDC for Decimen)
  sessionId: string;  // 4 char hex string (2 bytes)
  totalBlocks: number;// 2 bytes (K)
  seq: number;        // 2 bytes (packet index)
  degree: number;     // 1 byte (number of blocks XORed)
  indices: number[];  // block indices XORed together
  crc: number;        // 2 bytes CRC check
}

export interface FountainPacket {
  header: PacketHeader;
  payload: Uint8Array;
  rawString: string;
}

export interface ReceiverBlockState {
  receivedCount: number;
  totalRequired: number;
  decodedBlocks: (Uint8Array | null)[];
  isComplete: boolean;
  assembledFile: Blob | null;
  assembledFileName: string | null;
  assembledFileType: string | null;
}
