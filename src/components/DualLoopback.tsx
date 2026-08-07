import React, { useState } from 'react';
import { Sender } from './Sender';
import { Receiver } from './Receiver';
import { TransferStats } from '../types';
import { Monitor, Smartphone, ArrowRight, ShieldCheck, Cpu } from 'lucide-react';

export const DualLoopback: React.FC = () => {
  const [latestFrame, setLatestFrame] = useState<string | null>(null);
  const [stats, setStats] = useState<TransferStats | null>(null);

  const handlePacketEmitted = (
    rawString: string,
    _seq: number,
    _fps: number,
    _blockLen: number,
    _payloadSize: number,
    _sessionId: string
  ) => {
    setLatestFrame(rawString);
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6 font-mono">
      {/* Explanation Banner for Dual Loopback */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-300">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 rounded-xl">
            <Cpu className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="font-bold text-sm text-slate-100 flex items-center gap-2">
              AIR-GAPPED DUAL DEVICE SIMULATOR
              <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 text-[10px] border border-purple-500/30">
                LOOPBACK ACTIVE
              </span>
            </div>
            <p className="text-slate-400 text-[11px] mt-0.5">
              Simulate optical QR transmission between Sender screen and Receiver camera pipeline on a single device!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] bg-slate-900 px-3 py-2 rounded-xl border border-slate-800">
          <Monitor className="w-4 h-4 text-cyan-400" />
          <span>SENDER SCREEN</span>
          <ArrowRight className="w-4 h-4 text-emerald-400" />
          <Smartphone className="w-4 h-4 text-purple-400" />
          <span>RECEIVER PIPELINE</span>
        </div>
      </div>

      {/* Side-by-Side Dual Viewport */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left Side: Sender */}
        <div className="space-y-3">
          <div className="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400" /> 1. SENDER TRANSMITTER
          </div>
          <Sender onPacketEmitted={handlePacketEmitted} />
        </div>

        {/* Right Side: Receiver */}
        <div className="space-y-3">
          <div className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" /> 2. RECEIVER DECODER
          </div>
          <Receiver directStringInput={latestFrame} onStatsUpdate={setStats} />
        </div>
      </div>
    </div>
  );
};
