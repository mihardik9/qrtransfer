import React from 'react';
import { TransferStats } from '../types';
import { ShieldCheck, Zap, Activity } from 'lucide-react';

interface TelemetryHUDProps {
  stats: TransferStats;
  transferCompleteMessage?: string | null;
  progressPercentage?: number;
}

export const TelemetryHUD: React.FC<TelemetryHUDProps> = ({
  stats,
  transferCompleteMessage,
  progressPercentage,
}) => {
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="w-full max-w-2xl mx-auto bg-slate-950/90 border border-slate-800 rounded-xl p-4 font-mono text-xs shadow-2xl backdrop-blur-md">
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
        <div className="flex items-center gap-2 text-slate-200">
          <Zap className="w-4 h-4 text-emerald-400 animate-pulse" />
          <span className="font-bold tracking-wider uppercase text-sm">DECIMEN</span>
          <span className="text-slate-500">•</span>
          <span className="text-slate-400">Fountain QR File Transfer</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] bg-emerald-950/80 text-emerald-400 border border-emerald-800/60 font-semibold">
            <ShieldCheck className="w-3 h-3" /> AIR-GAPPED
          </span>
        </div>
      </div>

      {/* Main Grid Metrics matching SS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {/* CAPTURE FPS */}
        <div className="bg-slate-900/80 border border-slate-800/80 p-2.5 rounded-lg">
          <div className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">CAPTURE FPS</div>
          <div className="text-lg font-bold text-slate-100 mt-0.5">{stats.captureFps}</div>
        </div>

        {/* DECODE FPS */}
        <div className="bg-slate-900/80 border border-slate-800/80 p-2.5 rounded-lg">
          <div className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">DECODE FPS</div>
          <div className="text-lg font-bold text-slate-100 mt-0.5">{stats.decodeFps.toFixed(1)}</div>
        </div>

        {/* LOCK STATUS */}
        <div className="bg-slate-900/80 border border-slate-800/80 p-2.5 rounded-lg">
          <div className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">LOCK</div>
          <div className="mt-1">
            {stats.isLocked ? (
              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                LOCK
              </span>
            ) : (
              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                SEARCHING
              </span>
            )}
          </div>
        </div>

        {/* DROPPED */}
        <div className="bg-slate-900/80 border border-slate-800/80 p-2.5 rounded-lg">
          <div className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">DROPPED</div>
          <div className={`text-lg font-bold mt-0.5 ${stats.droppedFrames > 0 ? 'text-amber-400' : 'text-slate-100'}`}>
            {stats.droppedFrames}
          </div>
        </div>

        {/* GOODPUT */}
        <div className="bg-slate-900/80 border border-slate-800/80 p-2.5 rounded-lg">
          <div className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">GOODPUT</div>
          <div className="text-lg font-bold text-cyan-400 mt-0.5">
            {stats.goodputKbps.toFixed(1)} KB/s
          </div>
        </div>

        {/* ELAPSED */}
        <div className="bg-slate-900/80 border border-slate-800/80 p-2.5 rounded-lg">
          <div className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">ELAPSED</div>
          <div className="text-lg font-bold text-slate-100 mt-0.5">{stats.elapsedSeconds} s</div>
        </div>

        {/* FRAMES NEW/DUP/RED */}
        <div className="bg-slate-900/80 border border-slate-800/80 p-2.5 rounded-lg col-span-2 md:col-span-1">
          <div className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">FRAMES NEW/DUP/RED</div>
          <div className="text-base font-bold text-slate-100 mt-0.5">
            <span className="text-emerald-400">{stats.framesNew}</span> /{' '}
            <span className="text-amber-400">{stats.framesDup}</span> /{' '}
            <span className="text-slate-400">{stats.framesRedundant}</span>
          </div>
        </div>

        {/* SESSION ID */}
        <div className="bg-slate-900/80 border border-slate-800/80 p-2.5 rounded-lg">
          <div className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">SESSION</div>
          <div className="text-lg font-bold text-purple-400 mt-0.5">{stats.sessionId || '----'}</div>
        </div>

        {/* BLOCK LEN */}
        <div className="bg-slate-900/80 border border-slate-800/80 p-2.5 rounded-lg">
          <div className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">BLOCK LEN</div>
          <div className="text-lg font-bold text-slate-100 mt-0.5">{stats.blockLen ? `${stats.blockLen} B` : '--'}</div>
        </div>

        {/* PAYLOAD SIZE */}
        <div className="bg-slate-900/80 border border-slate-800/80 p-2.5 rounded-lg col-span-2 md:col-span-3">
          <div className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">PAYLOAD</div>
          <div className="text-lg font-bold text-slate-100 mt-0.5">{formatBytes(stats.payloadSize)}</div>
        </div>
      </div>

      {/* Progress Bar if active transfer */}
      {typeof progressPercentage === 'number' && progressPercentage < 100 && (
        <div className="mt-3 pt-3 border-t border-slate-800">
          <div className="flex justify-between text-[11px] text-slate-400 mb-1">
            <span className="flex items-center gap-1 text-cyan-400 font-medium">
              <Activity className="w-3.5 h-3.5 animate-spin" /> Transferring via Optical Fountain...
            </span>
            <span className="font-bold text-slate-200">{progressPercentage}%</span>
          </div>
          <div className="w-full bg-slate-900 rounded-full h-2.5 overflow-hidden border border-slate-800">
            <div
              className="bg-gradient-to-r from-cyan-500 to-emerald-400 h-2.5 rounded-full transition-all duration-150"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>
      )}

      {/* Transfer Complete Banner (Matching Screenshot Exact Banner!) */}
      {transferCompleteMessage && (
        <div className="mt-3 p-3 rounded-lg bg-emerald-950/90 border border-emerald-600/80 text-emerald-300 font-bold text-center text-sm shadow-lg animate-fade-in flex items-center justify-center gap-2">
          <span>{transferCompleteMessage}</span>
        </div>
      )}
    </div>
  );
};
