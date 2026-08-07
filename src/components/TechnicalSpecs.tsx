import React from 'react';
import { Cpu, Shield, Zap, RefreshCw, Smartphone, Layers, CheckCircle } from 'lucide-react';

export const TechnicalSpecs: React.FC = () => {
  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 text-slate-200 font-mono text-xs">
      {/* Article Post Header */}
      <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800 shadow-2xl">
        <div className="inline-block px-3 py-1 rounded-full bg-rose-500/20 text-rose-400 font-bold text-[11px] mb-3 border border-rose-500/30">
          DEVELOPER BUILDS OPEN-SOURCE FILE TRANSFER SYSTEM
        </div>

        <h1 className="text-xl md:text-2xl font-black text-white leading-snug mb-3">
          Sends Files Using ONLY Screen & Camera; No Wi-Fi, Bluetooth, Internet Or Cables.
        </h1>

        <p className="text-slate-400 text-sm leading-relaxed mb-6 font-sans">
          Air-gapped data transfer using Fountain Codes (Luby Transform) streamed over high-frequency QR codes at up to 60 FPS.
        </p>

        {/* Highlight Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 font-mono">
          <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl">
            <div className="text-[10px] text-slate-500 uppercase font-bold">TOP SPEED</div>
            <div className="text-lg font-extrabold text-cyan-400 mt-0.5">186-190 KB/s</div>
            <div className="text-[10px] text-slate-400 mt-0.5">When completely still</div>
          </div>
          <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl">
            <div className="text-[10px] text-slate-500 uppercase font-bold">HANDHELD SPEED</div>
            <div className="text-lg font-extrabold text-emerald-400 mt-0.5">128-129 KB/s</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Standard hand motion</div>
          </div>
          <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl">
            <div className="text-[10px] text-slate-500 uppercase font-bold">2 MB IMAGE TIME</div>
            <div className="text-lg font-extrabold text-purple-400 mt-0.5">~16-17s</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Full optical recovery</div>
          </div>
          <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl">
            <div className="text-[10px] text-slate-500 uppercase font-bold">REQUIRES</div>
            <div className="text-lg font-extrabold text-amber-400 mt-0.5">ZERO NET</div>
            <div className="text-[10px] text-slate-400 mt-0.5">No Wi-Fi/Bluetooth</div>
          </div>
        </div>

        {/* Main Article Paragraphs from Screenshot */}
        <div className="space-y-4 text-slate-300 font-sans text-sm leading-relaxed border-t border-slate-800 pt-6">
          <p>
            The system works by splitting a file into thousands of small data blocks. Each block is encoded into a QR code, and the sender displays these QR codes in rapid succession at around 60 frames per second. The receiving device scans the QR codes using its camera and reconstructs the original file once enough data has been received.
          </p>

          <p>
            To make the transfer reliable, the project uses <strong className="text-cyan-400">Fountain Codes</strong>, an advanced error-correction technique that allows the receiver to recover the complete file even if many QR code frames are missed during the transfer.
          </p>

          <p>
            According to the developer's tests, the system achieves transfer speeds of around 128-129 KB/s when the devices are handheld and up to 186-190 KB/s when they are kept completely still. At these speeds, a 2 MB image can be transferred in approximately 16-17 seconds.
          </p>

          <p>
            The project runs entirely in a web browser, so no app installation or pairing process is required. As long as both devices have a screen, a camera, and a modern web browser, files can be transferred across different platforms.
          </p>
        </div>
      </div>

      {/* Technical Breakdown Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono">
        <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
          <div className="flex items-center gap-2 text-cyan-400 font-bold text-xs uppercase">
            <Layers className="w-4 h-4" /> FOUNTAIN CODES
          </div>
          <p className="text-slate-400 text-xs font-sans leading-relaxed">
            Unbounded rateless erasure codes. Dropped or corrupted QR frames do not stall the stream—any $K$ distinct equations allow instantaneous matrix decoding.
          </p>
        </div>

        <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
          <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase">
            <Shield className="w-4 h-4" /> ZERO TRANSMISSION FOOTPRINT
          </div>
          <p className="text-slate-400 text-xs font-sans leading-relaxed">
            100% air-gapped optical communication. Leaves no radio frequency trace, cannot be intercepted via Wi-Fi/Bluetooth sniffers, and works in RF-restricted facilities.
          </p>
        </div>

        <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
          <div className="flex items-center gap-2 text-purple-400 font-bold text-xs uppercase">
            <Zap className="w-4 h-4" /> 60 FPS CAM DECODER
          </div>
          <p className="text-slate-400 text-xs font-sans leading-relaxed">
            Real-time web worker & canvas image matrix parser. Extracts base64 raw binary chunks, validates CRC16 integrity, and cascades linear solvers dynamically.
          </p>
        </div>
      </div>
    </div>
  );
};
