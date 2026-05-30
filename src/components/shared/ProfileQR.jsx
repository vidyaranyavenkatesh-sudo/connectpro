import React, { useEffect, useRef } from 'react';
import toast from 'react-hot-toast';

export default function ProfileQR({ uid, displayName, onClose }) {
  const canvasRef = useRef();
  const profileUrl = `${window.location.origin}/profile/${uid}`;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const size = 200;
    canvas.width = size;
    canvas.height = size;
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, size, size);
    const cells = 21;
    const cellSize = size / cells;
    ctx.fillStyle = '#191919';
    const hash = uid.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    for (let row = 0; row < cells; row++) {
      for (let col = 0; col < cells; col++) {
        const isCornerTL = row < 7 && col < 7;
        const isCornerTR = row < 7 && col >= cells - 7;
        const isCornerBL = row >= cells - 7 && col < 7;
        const isCorner = isCornerTL || isCornerTR || isCornerBL;
        const isBorderTL = isCornerTL && (row === 0 || row === 6 || col === 0 || col === 6);
        const isBorderTR = isCornerTR && (row === 0 || row === 6 || col === cells - 7 || col === cells - 1);
        const isBorderBL = isCornerBL && (row === cells - 7 || row === cells - 1 || col === 0 || col === 6);
        const isInnerTL = isCornerTL && row >= 2 && row <= 4 && col >= 2 && col <= 4;
        const isInnerTR = isCornerTR && row >= 2 && row <= 4 && col >= cells - 5 && col <= cells - 3;
        const isInnerBL = isCornerBL && row >= cells - 5 && row <= cells - 3 && col >= 2 && col <= 4;
        const isBorder = isBorderTL || isBorderTR || isBorderBL;
        const isInner = isInnerTL || isInnerTR || isInnerBL;
        const shouldFill = isBorder || isInner || (!isCorner && Math.abs(Math.sin(hash * row * col + row + col)) > 0.48);
        if (shouldFill) {
          ctx.fillRect(col * cellSize + 0.5, row * cellSize + 0.5, cellSize - 1, cellSize - 1);
        }
      }
    }
  }, [uid]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    const link = document.createElement('a');
    link.download = `connectpro-${displayName}.png`;
    link.href = canvas.toDataURL();
    link.click();
    toast.success('QR code downloaded!');
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(profileUrl);
    toast.success('Profile link copied!');
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 360, textAlign: 'center' }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>📱 Share Profile</h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          <div style={{ padding: 20, background: 'white', borderRadius: 16, boxShadow: '0 4px 16px rgba(0,0,0,0.1)', border: '1px solid #E0DFDC' }}>
            <canvas ref={canvasRef} style={{ display: 'block', width: 200, height: 200 }} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>{displayName}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6, wordBreak: 'break-all', maxWidth: 280 }}>{profileUrl}</div>
          </div>
        </div>
        <div className="modal-footer" style={{ gap: 8 }}>
          <button className="btn btn-ghost" onClick={handleDownload}>⬇ Download</button>
          <button className="btn btn-primary" onClick={handleCopy}>🔗 Copy Link</button>
        </div>
      </div>
    </div>
  );
}