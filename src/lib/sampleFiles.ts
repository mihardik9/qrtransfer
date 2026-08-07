// Utility to generate sample test payloads for DECIMEN Fountain transfer testing

export function generateSampleTextFile(sizeKb: number = 20): { name: string; type: string; data: Uint8Array } {
  const line = 'DECIMEN Fountain QR Transfer System - Air-Gapped Optical Data Pipe [0123456789ABCDEF]\n';
  const targetBytes = sizeKb * 1024;
  let text = `DECIMEN TEST FILE (${sizeKb} KB)\nGenerated: ${new Date().toISOString()}\n----------------------------------------\n`;
  while (text.length < targetBytes) {
    text += line;
  }
  const encoder = new TextEncoder();
  return {
    name: `decimen_test_${sizeKb}kb.txt`,
    type: 'text/plain',
    data: encoder.encode(text),
  };
}

export function generateSampleImageData(): { name: string; type: string; data: Uint8Array } {
  // Create a canvas with geometric test pattern & text
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 400;
  const ctx = canvas.getContext('2d')!;

  // Dark futuristic backdrop
  ctx.fillStyle = '#0a0d14';
  ctx.fillRect(0, 0, 400, 400);

  // Gradient grid
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1;
  for (let i = 0; i < 400; i += 20) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 400);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(400, i);
    ctx.stroke();
  }

  // Neon glowing circles
  const grad = ctx.createRadialGradient(200, 200, 10, 200, 200, 180);
  grad.addColorStop(0, '#38bdf8');
  grad.addColorStop(0.5, '#818cf8');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(200, 200, 180, 0, Math.PI * 2);
  ctx.fill();

  // Branding text
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('DECIMEN', 200, 180);
  ctx.font = '14px sans-serif';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('Fountain QR Air-Gapped Test Image', 200, 210);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px monospace';
  ctx.fillText('Payload: ~45 KB PNG', 200, 240);

  const dataUrl = canvas.toDataURL('image/png');
  const base64 = dataUrl.split(',')[1];
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  return {
    name: 'decimen_sample_image.png',
    type: 'image/png',
    data: bytes,
  };
}
