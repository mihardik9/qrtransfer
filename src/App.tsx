import React, { useState } from 'react';
import { AppMode } from './types';
import { Sender } from './components/Sender';
import { Receiver } from './components/Receiver';
import { DualLoopback } from './components/DualLoopback';
import { TechnicalSpecs } from './components/TechnicalSpecs';
import { Radio, Camera, Cpu, BookOpen, ShieldAlert, Zap, Github, Layers } from 'lucide-react';

export default function App() {
  const [mode, setMode] = useState<AppMode>('dual');

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-cyan-500 selection:text-slate-950 flex flex-col">
      {/* Top Main Navigation Header */}
      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 px-4 py-3">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Logo & Title */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-emerald-400 p-0.5 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.4)]">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <Zap className="w-5 h-5 text-cyan-400 animate-pulse" />
              </div>
            </div>
            <div>
              <div className="font-mono font-black text-base tracking-wider text-white flex items-center gap-2">
                DECIMEN
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800/80">
                  FOUNTAIN QR
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono">Air-Gapped Optical File Transfer System</p>
            </div>
          </div>

          {/* Nav Mode Switcher Buttons */}
          <nav className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 font-mono text-xs">
            <button
              onClick={() => setMode('dual')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition ${
                mode === 'dual'
                  ? 'bg-cyan-500 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" /> DUAL SIMULATOR
            </button>
            <button
              onClick={() => setMode('sender')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition ${
                mode === 'sender'
                  ? 'bg-cyan-500 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Radio className="w-3.5 h-3.5" /> SENDER
            </button>
            <button
              onClick={() => setMode('receiver')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition ${
                mode === 'receiver'
                  ? 'bg-cyan-500 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Camera className="w-3.5 h-3.5" /> RECEIVER
            </button>
            <button
              onClick={() => setMode('about')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition ${
                mode === 'about'
                  ? 'bg-cyan-500 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" /> ABOUT & SPECS
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 my-auto flex flex-col justify-center">
        {mode === 'dual' && <DualLoopback />}
        {mode === 'sender' && <Sender />}
        {mode === 'receiver' && <Receiver />}
        {mode === 'about' && <TechnicalSpecs />}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 py-4 px-4 font-mono text-[11px] text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>DECIMEN Fountain QR Transceiver • 100% Client-Side Air-Gapped Transmission</span>
          </div>
          <div>
            <span>60 FPS QR Matrix Stream • Luby Transform Gaussian Solvers</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
