import React, { useState, useEffect, useRef } from 'react';
import jsQR from 'jsqr';
import { FountainDecoder } from '../lib/fountain';
import { TransferStats } from '../types';
import { TelemetryHUD } from './TelemetryHUD';
import { Camera, CameraOff, Download, CheckCircle2, RefreshCw, Eye, Sparkles } from 'lucide-react';

interface ReceiverProps {
  // Option to directly inject raw strings from Dual/Loopback mode
  directStringInput?: string | null;
  onStatsUpdate?: (stats: TransferStats) => void;
}

export const Receiver: React.FC<ReceiverProps> = ({ directStringInput, onStatsUpdate }) => {
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [decoder] = useState<FountainDecoder>(() => new FountainDecoder());
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Completed File state
  const [completedFile, setCompletedFile] = useState<{
    url: string;
    fileName: string;
    fileType: string;
    size: number;
    textPreview?: string;
  } | null>(null);

  const [completionBanner, setCompletionBanner] = useState<string | null>(null);

  // Telemetry stats matching screenshot
  const [stats, setStats] = useState<TransferStats>({
    captureFps: 60,
    decodeFps: 0,
    isLocked: false,
    droppedFrames: 0,
    goodputKbps: 0,
    elapsedSeconds: 0,
    framesNew: 0,
    framesDup: 0,
    framesRedundant: 0,
    sessionId: '----',
    blockLen: 0,
    payloadSize: 0,
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef<number | null>(null);

  // Time & speed tracking
  const startTimeRef = useRef<number | null>(null);
  const decodeFrameCountRef = useRef<number>(0);
  const lastFpsCalcTimeRef = useRef<number>(performance.now());
  const lastSuccessfulScanTimeRef = useRef<number>(0);
  const totalReceivedBytesRef = useRef<number>(0);

  // Handle direct string input from loopback or parent simulation
  useEffect(() => {
    if (directStringInput) {
      processIncomingFrame(directStringInput);
    }
  }, [directStringInput]);

  // Process a QR frame decoded string
  const processIncomingFrame = (rawStr: string) => {
    const now = performance.now();
    if (!startTimeRef.current) {
      startTimeRef.current = now;
    }

    const elapsedSec = Math.max(0.1, (now - startTimeRef.current) / 1000);
    decodeFrameCountRef.current++;
    lastSuccessfulScanTimeRef.current = now;

    const res = decoder.parsePacket(rawStr);
    const dStats = decoder.getStats();

    if (res.success && res.isNew) {
      totalReceivedBytesRef.current += dStats.blockLen;
    }

    const goodput = (totalReceivedBytesRef.current / 1024) / elapsedSec;
    const progress = decoder.getProgress();

    const isLocked = now - lastSuccessfulScanTimeRef.current < 800;

    const newStats: TransferStats = {
      captureFps: Math.min(60, Math.round(1000 / (now - (lastSuccessfulScanTimeRef.current || now - 16)))),
      decodeFps: Number((decodeFrameCountRef.current / elapsedSec).toFixed(1)),
      isLocked,
      droppedFrames: dStats.framesDup,
      goodputKbps: Number(goodput.toFixed(1)),
      elapsedSeconds: Math.round(elapsedSec),
      framesNew: dStats.framesNew,
      framesDup: dStats.framesDup,
      framesRedundant: dStats.framesRedundant,
      sessionId: dStats.sessionId,
      blockLen: dStats.blockLen,
      payloadSize: dStats.payloadSize,
    };

    setStats(newStats);
    if (onStatsUpdate) onStatsUpdate(newStats);

    // Check completion
    if (progress.isComplete && !completedFile) {
      const result = decoder.assembleFile();
      if (result) {
        const fileUrl = URL.createObjectURL(result.blob);
        const kbSize = (result.blob.size / 1024).toFixed(1);
        const finalSec = elapsedSec.toFixed(1);
        const avgSpeed = ((result.blob.size / 1024) / elapsedSec).toFixed(2);

        // Screenshot exact message format: "✓ Transfer Complete! - 365 KB in 2.6s (140.42 KB/s)"
        const bannerStr = `✓ Transfer Complete! - ${kbSize} KB in ${finalSec}s (${avgSpeed} KB/s)`;
        setCompletionBanner(bannerStr);

        let previewText: string | undefined;
        if (result.fileType.startsWith('text/')) {
          result.blob.text().then((txt) => {
            setCompletedFile({
              url: fileUrl,
              fileName: result.fileName,
              fileType: result.fileType,
              size: result.blob.size,
              textPreview: txt.slice(0, 500) + (txt.length > 500 ? '...' : ''),
            });
          });
        } else {
          setCompletedFile({
            url: fileUrl,
            fileName: result.fileName,
            fileType: result.fileType,
            size: result.blob.size,
          });
        }
      }
    }
  };

  // Start Camera
  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setIsCameraActive(true);
        startScanLoop();
      }
    } catch (err: any) {
      console.error('Camera access failed:', err);
      setCameraError('Camera access denied or unavailable. Grant camera permission in your browser.');
    }
  };

  // Stop Camera
  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
    if (animRef.current) cancelAnimationFrame(animRef.current);
  };

  // High FPS scanner loop using jsQR
  const startScanLoop = () => {
    const scan = () => {
      if (videoRef.current && canvasRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');

        if (ctx) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert',
          });

          if (code && code.data) {
            processIncomingFrame(code.data);

            // Draw bounding box on scan canvas
            ctx.strokeStyle = '#10b981';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(code.location.topLeftCorner.x, code.location.topLeftCorner.y);
            ctx.lineTo(code.location.topRightCorner.x, code.location.topRightCorner.y);
            ctx.lineTo(code.location.bottomRightCorner.x, code.location.bottomRightCorner.y);
            ctx.lineTo(code.location.bottomLeftCorner.x, code.location.bottomLeftCorner.y);
            ctx.closePath();
            ctx.stroke();
          }
        }
      }

      // Update lock indicator timeout
      const now = performance.now();
      if (now - lastSuccessfulScanTimeRef.current > 1200 && stats.isLocked) {
        setStats((prev) => ({ ...prev, isLocked: false }));
      }

      animRef.current = requestAnimationFrame(scan);
    };

    animRef.current = requestAnimationFrame(scan);
  };

  const resetReceiver = () => {
    decoder.reset();
    setCompletedFile(null);
    setCompletionBanner(null);
    startTimeRef.current = null;
    totalReceivedBytesRef.current = 0;
    decodeFrameCountRef.current = 0;
    setStats({
      captureFps: 60,
      decodeFps: 0,
      isLocked: false,
      droppedFrames: 0,
      goodputKbps: 0,
      elapsedSeconds: 0,
      framesNew: 0,
      framesDup: 0,
      framesRedundant: 0,
      sessionId: '----',
      blockLen: 0,
      payloadSize: 0,
    });
  };

  const progress = decoder.getProgress();
  const solvedMap = decoder.getSolvedBlocksMap();

  return (
    <div className="w-full max-w-2xl mx-auto space-y-4 font-mono">
      {/* Telemetry HUD matching the screenshot */}
      <TelemetryHUD
        stats={stats}
        transferCompleteMessage={completionBanner}
        progressPercentage={progress.percentage}
      />

      {/* Camera Scanning Viewport */}
      <div className="relative bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl p-4 flex flex-col items-center">
        <div className="w-full flex items-center justify-between mb-3 text-xs text-slate-300 border-b border-slate-800/80 pb-2">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-cyan-400" />
            <span className="font-bold uppercase tracking-wider">OPTICAL RECEIVER SCANNER</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={resetReceiver}
              className="px-2.5 py-1 bg-slate-900 border border-slate-800 text-slate-300 rounded-lg hover:bg-slate-800 transition flex items-center gap-1 text-[11px]"
            >
              <RefreshCw className="w-3 h-3" /> Reset Session
            </button>
            <button
              onClick={isCameraActive ? stopCamera : startCamera}
              className={`px-3 py-1 rounded-lg font-bold text-xs flex items-center gap-1.5 transition ${
                isCameraActive
                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              }`}
            >
              {isCameraActive ? (
                <>
                  <CameraOff className="w-3.5 h-3.5" /> STOP CAMERA
                </>
              ) : (
                <>
                  <Camera className="w-3.5 h-3.5" /> START CAMERA
                </>
              )}
            </button>
          </div>
        </div>

        {cameraError && (
          <div className="w-full p-3 mb-3 bg-rose-950/60 border border-rose-800/80 rounded-lg text-rose-300 text-xs">
            {cameraError}
          </div>
        )}

        {/* Video / Camera Feed Canvas */}
        <div className="relative w-full max-w-md aspect-video bg-slate-900 rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center">
          <video ref={videoRef} className="hidden" playsInline muted />
          <canvas ref={canvasRef} className="w-full h-full object-cover" />

          {!isCameraActive && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-slate-950/90 text-slate-400">
              <Camera className="w-10 h-10 text-slate-600 mb-2 animate-bounce" />
              <p className="text-xs font-semibold text-slate-300 mb-1">Camera Scanner Offline</p>
              <p className="text-[11px] text-slate-500 max-w-xs">
                Click "Start Camera" to scan QR code stream from another screen, or test using the Dual Loopback Simulator below.
              </p>
            </div>
          )}

          {/* Optical Target Reticle Overlay */}
          {isCameraActive && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="w-48 h-48 border-2 border-dashed border-cyan-400/60 rounded-xl relative animate-pulse">
                <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-cyan-400" />
                <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-cyan-400" />
                <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-cyan-400" />
                <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-cyan-400" />
              </div>
            </div>
          )}
        </div>

        {/* Matrix Block Reconstruction Map */}
        {solvedMap.length > 0 && (
          <div className="w-full mt-4 pt-3 border-t border-slate-800">
            <div className="flex justify-between items-center text-[11px] text-slate-400 mb-2">
              <span className="font-bold text-slate-300">BLOCK MATRIX MAP ({solvedMap.length} Total Blocks)</span>
              <span className="text-emerald-400 font-semibold">
                {progress.solvedCount} / {progress.totalK} SOLVED ({progress.percentage}%)
              </span>
            </div>
            <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto p-2 bg-slate-900/90 rounded-lg border border-slate-800">
              {solvedMap.map((isSolved, idx) => (
                <span
                  key={idx}
                  className={`w-2.5 h-2.5 rounded-sm transition-all duration-300 ${
                    isSolved ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]' : 'bg-slate-800'
                  }`}
                  title={`Block ${idx}: ${isSolved ? 'Solved' : 'Pending'}`}
                />
              ))}
            </div>
          </div>
        )}

        {/* Completed File Download Card */}
        {completedFile && (
          <div className="w-full mt-4 p-4 rounded-xl bg-gradient-to-r from-emerald-950 to-slate-950 border border-emerald-500/50 shadow-xl flex flex-col space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <div>
                  <div className="font-bold text-sm text-slate-100">{completedFile.fileName}</div>
                  <div className="text-[11px] text-slate-400">
                    {(completedFile.size / 1024).toFixed(1)} KB • {completedFile.fileType}
                  </div>
                </div>
              </div>
              <a
                href={completedFile.url}
                download={completedFile.fileName}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-2 transition shadow-lg"
              >
                <Download className="w-4 h-4" /> SAVE FILE
              </a>
            </div>

            {/* Preview image if image file */}
            {completedFile.fileType.startsWith('image/') && (
              <div className="mt-2 rounded-lg overflow-hidden border border-slate-800 bg-slate-900 flex justify-center max-h-48">
                <img src={completedFile.url} alt="Transferred" className="object-contain h-48" />
              </div>
            )}

            {/* Preview text if text file */}
            {completedFile.textPreview && (
              <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-300 font-mono overflow-x-auto max-h-32">
                <pre>{completedFile.textPreview}</pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
