import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { FountainEncoder } from '../lib/fountain';
import { generateSampleTextFile, generateSampleImageData } from '../lib/sampleFiles';
import { Play, Pause, RotateCcw, Upload, FileText, Image as ImageIcon, Zap, Maximize2, Minimize2, Settings } from 'lucide-react';

interface SenderProps {
  onPacketEmitted?: (rawString: string, seq: number, fps: number, blockLen: number, payloadSize: number, sessionId: string) => void;
}

export const Sender: React.FC<SenderProps> = ({ onPacketEmitted }) => {
  const [file, setFile] = useState<{ name: string; type: string; data: Uint8Array } | null>(null);
  const [blockSize, setBlockSize] = useState<number>(800);
  const [targetFps, setTargetFps] = useState<number>(30);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentSeq, setCurrentSeq] = useState<number>(0);
  const [encoder, setEncoder] = useState<FountainEncoder | null>(null);
  const [isFullscreenQR, setIsFullscreenQR] = useState<boolean>(false);
  const [textInput, setTextInput] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'upload' | 'text' | 'samples'>('samples');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const lastEmitTimeRef = useRef<number>(0);

  // Initialize with 365 KB sample payload (matching the screenshot!)
  useEffect(() => {
    loadSamplePayload(365);
  }, []);

  // Initialize encoder when file or blockSize changes
  useEffect(() => {
    if (file) {
      const enc = new FountainEncoder(file.data, file.name, file.type, blockSize);
      setEncoder(enc);
      setCurrentSeq(0);
      setIsPlaying(false);
    }
  }, [file, blockSize]);

  // Main high-frequency frame loop
  useEffect(() => {
    if (!isPlaying || !encoder) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    const frameInterval = 1000 / targetFps;

    const renderLoop = (time: number) => {
      if (time - lastEmitTimeRef.current >= frameInterval) {
        lastEmitTimeRef.current = time;

        const packet = encoder.nextPacket();
        setCurrentSeq(packet.seq);

        // Render QR Code onto canvas
        if (canvasRef.current) {
          QRCode.toCanvas(
            canvasRef.current,
            packet.rawString,
            {
              errorCorrectionLevel: 'M',
              margin: 1,
              width: isFullscreenQR ? 480 : 320,
              color: {
                dark: '#000000',
                light: '#ffffff',
              },
            },
            (err) => {
              if (err) console.error('QR draw error:', err);
            }
          );
        }

        if (onPacketEmitted) {
          onPacketEmitted(
            packet.rawString,
            packet.seq,
            targetFps,
            encoder.getBlockSize(),
            encoder.getPayloadSize(),
            encoder.getSessionId()
          );
        }
      }

      animFrameRef.current = requestAnimationFrame(renderLoop);
    };

    animFrameRef.current = requestAnimationFrame(renderLoop);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying, encoder, targetFps, isFullscreenQR, onPacketEmitted]);

  const loadSamplePayload = (sizeKb: number) => {
    if (sizeKb === 365) {
      // Create exact ~365 KB binary image/file payload
      const img = generateSampleImageData();
      // Expand to ~365 KB for exact benchmark matching
      const targetLength = 365 * 1024;
      const expanded = new Uint8Array(targetLength);
      for (let i = 0; i < targetLength; i += img.data.length) {
        expanded.set(img.data.subarray(0, Math.min(img.data.length, targetLength - i)), i);
      }
      setFile({
        name: 'decimen_benchmark_365kb.png',
        type: 'image/png',
        data: expanded,
      });
    } else {
      const txt = generateSampleTextFile(sizeKb);
      setFile(txt);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (!uploadedFile) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        const buffer = new Uint8Array(event.target.result as ArrayBuffer);
        setFile({
          name: uploadedFile.name,
          type: uploadedFile.type || 'application/octet-stream',
          data: buffer,
        });
      }
    };
    reader.readAsArrayBuffer(uploadedFile);
  };

  const handleSendText = () => {
    if (!textInput.trim()) return;
    const encoder = new TextEncoder();
    const data = encoder.encode(textInput);
    setFile({
      name: 'quick_note.txt',
      type: 'text/plain',
      data,
    });
  };

  const totalBlocks = encoder ? encoder.getTotalBlocks() : 0;
  const payloadSize = encoder ? encoder.getPayloadSize() : 0;

  return (
    <div className="flex flex-col items-center w-full max-w-xl mx-auto space-y-4 font-mono">
      {/* Visual QR Transmitter Canvas */}
      <div
        className={`relative flex flex-col items-center justify-center p-6 bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl transition-all ${
          isFullscreenQR ? 'fixed inset-0 z-50 rounded-none bg-black flex justify-center items-center p-0' : 'w-full'
        }`}
      >
        <div className="absolute top-3 left-4 flex items-center gap-2 text-xs text-slate-400">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
          <span className="font-bold uppercase tracking-wider text-slate-200">OPTICAL TRANSMITTER</span>
          {encoder && <span className="text-purple-400 font-semibold">[{encoder.getSessionId()}]</span>}
        </div>

        <button
          onClick={() => setIsFullscreenQR(!isFullscreenQR)}
          className="absolute top-3 right-4 p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 transition"
          title="Toggle Fullscreen Projector"
        >
          {isFullscreenQR ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>

        {/* The QR Code Canvas */}
        <div className="my-6 p-4 bg-white rounded-xl shadow-inner border-4 border-slate-900 flex items-center justify-center">
          <canvas ref={canvasRef} width={320} height={320} className="w-full max-w-[320px] aspect-square block" />
        </div>

        {/* Transmission Controls */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            disabled={!encoder}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition shadow-lg ${
              isPlaying
                ? 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4 fill-current" /> PAUSE BROADCAST
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" /> START FOUNTAIN BROADCAST
              </>
            )}
          </button>

          <button
            onClick={() => {
              if (encoder) {
                encoder.resetSequence();
                setCurrentSeq(0);
              }
            }}
            disabled={!encoder}
            className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800 transition"
            title="Reset Frame Sequence"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Frame Info Subtext */}
        <div className="mt-3 text-[11px] text-slate-400 flex items-center gap-4">
          <span>
            FRAME: <strong className="text-slate-200">{currentSeq}</strong>
          </span>
          <span>•</span>
          <span>
            TOTAL K: <strong className="text-emerald-400">{totalBlocks} BLOCKS</strong>
          </span>
          <span>•</span>
          <span>
            SPEED: <strong className="text-cyan-400">{targetFps} FPS</strong>
          </span>
        </div>
      </div>

      {/* Transmitter Controls & Config Card */}
      <div className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs">
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
          <span className="font-bold uppercase text-slate-200 flex items-center gap-1.5">
            <Settings className="w-4 h-4 text-cyan-400" /> FILE & TRANSMISSION SETTINGS
          </span>
          <span className="text-slate-400">{file ? `${file.name} (${(payloadSize / 1024).toFixed(1)} KB)` : 'No file'}</span>
        </div>

        {/* Tabs for source selection */}
        <div className="flex gap-2 mb-4 bg-slate-900 p-1 rounded-lg border border-slate-800">
          <button
            onClick={() => setActiveTab('samples')}
            className={`flex-1 py-1.5 rounded-md font-medium transition text-center ${
              activeTab === 'samples' ? 'bg-cyan-950 text-cyan-300 border border-cyan-800/60 font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Sample Benchmarks
          </button>
          <button
            onClick={() => setActiveTab('upload')}
            className={`flex-1 py-1.5 rounded-md font-medium transition text-center ${
              activeTab === 'upload' ? 'bg-cyan-950 text-cyan-300 border border-cyan-800/60 font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Upload File
          </button>
          <button
            onClick={() => setActiveTab('text')}
            className={`flex-1 py-1.5 rounded-md font-medium transition text-center ${
              activeTab === 'text' ? 'bg-cyan-950 text-cyan-300 border border-cyan-800/60 font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Text / Note
          </button>
        </div>

        {/* Tab content */}
        {activeTab === 'samples' && (
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => loadSamplePayload(20)}
              className="flex flex-col items-center justify-center p-2.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 hover:bg-slate-850 transition text-slate-200"
            >
              <FileText className="w-5 h-5 text-emerald-400 mb-1" />
              <span className="font-bold">20 KB Text</span>
              <span className="text-[10px] text-slate-400">~0.1s transfer</span>
            </button>
            <button
              onClick={() => loadSamplePayload(100)}
              className="flex flex-col items-center justify-center p-2.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 hover:bg-slate-850 transition text-slate-200"
            >
              <FileText className="w-5 h-5 text-cyan-400 mb-1" />
              <span className="font-bold">100 KB Doc</span>
              <span className="text-[10px] text-slate-400">~0.7s transfer</span>
            </button>
            <button
              onClick={() => loadSamplePayload(365)}
              className="flex flex-col items-center justify-center p-2.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 hover:bg-slate-850 transition text-slate-200 relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 bg-emerald-500 text-slate-950 text-[9px] font-bold px-1.5 py-0.5 rounded-bl">
                SCREENSHOT SPEC
              </div>
              <ImageIcon className="w-5 h-5 text-purple-400 mb-1" />
              <span className="font-bold">365 KB Payload</span>
              <span className="text-[10px] text-slate-400">2.6s benchmark</span>
            </button>
          </div>
        )}

        {activeTab === 'upload' && (
          <label className="flex flex-col items-center justify-center w-full p-4 border-2 border-dashed border-slate-800 hover:border-cyan-500/50 rounded-xl bg-slate-900/50 cursor-pointer transition">
            <Upload className="w-6 h-6 text-slate-400 mb-2" />
            <span className="text-slate-300 font-semibold mb-1">Click to browse or drop file here</span>
            <span className="text-[10px] text-slate-500">Supports images, pdfs, audio, zip, documents</span>
            <input type="file" className="hidden" onChange={handleFileUpload} />
          </label>
        )}

        {activeTab === 'text' && (
          <div className="space-y-2">
            <textarea
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Type message, URL, token, secret key, or notes..."
              rows={3}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500"
            />
            <button
              onClick={handleSendText}
              className="w-full py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg transition"
            >
              Convert Text To Fountain Stream
            </button>
          </div>
        )}

        {/* Sliders for FPS & Block Size */}
        <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-800">
          <div>
            <div className="flex justify-between text-slate-400 mb-1">
              <span>TARGET SPEED:</span>
              <span className="text-cyan-400 font-bold">{targetFps} FPS</span>
            </div>
            <input
              type="range"
              min="10"
              max="60"
              step="5"
              value={targetFps}
              onChange={(e) => setTargetFps(parseInt(e.target.value, 10))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-slate-400 mb-1">
              <span>BLOCK SIZE:</span>
              <span className="text-purple-400 font-bold">{blockSize} B</span>
            </div>
            <input
              type="range"
              min="200"
              max="2000"
              step="100"
              value={blockSize}
              onChange={(e) => setBlockSize(parseInt(e.target.value, 10))}
              className="w-full accent-purple-400 cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
