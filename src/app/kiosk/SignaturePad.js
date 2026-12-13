'use client';

import { useEffect, useImperativeHandle, useRef } from 'react';
import { isSignatureDrawn } from '@/lib/kiosk/signature';

const HEIGHT = 280;

/**
 * 손가락으로 쓰는 서명 칸. 톡 친 것은 서명으로 치지 않음 (판정은 lib/kiosk/signature.js)
 * padRef.current.toDataUrl() 로 흰 바탕의 PNG 를 꺼냄. onValidChange(true|false) 로 서명이 충분한지 알림
 */
export default function SignaturePad({ padRef, onValidChange, label, clearLabel }) {
  const canvasRef = useRef(null);
  const strokesRef = useRef([]);
  const drawingRef = useRef(false);

  const paintBackground = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const clear = () => {
    strokesRef.current = [];
    paintBackground();
    onValidChange(false);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ratio = window.devicePixelRatio || 1;
    const { width } = canvas.getBoundingClientRect();
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(HEIGHT * ratio);
    const ctx = canvas.getContext('2d');
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#111';
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, width, HEIGHT);
  }, []);

  useImperativeHandle(padRef, () => ({ toDataUrl: () => canvasRef.current.toDataURL('image/png') }));

  const pointOf = (event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const onPointerDown = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drawingRef.current = true;
    strokesRef.current.push([pointOf(event)]);
  };

  const onPointerMove = (event) => {
    if (!drawingRef.current) return;
    const stroke = strokesRef.current.at(-1);
    const from = stroke.at(-1);
    const to = pointOf(event);
    stroke.push(to);
    const ctx = canvasRef.current.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  };

  const endStroke = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    onValidChange(isSignatureDrawn(strokesRef.current));
  };

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={label}
        style={{ height: HEIGHT, touchAction: 'none' }}
        className="w-full rounded border-2 border-ink-black bg-white"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endStroke}
        onPointerCancel={endStroke}
      />
      <p className="pointer-events-none absolute left-6 top-4 text-xl font-semibold text-black/30">{label}</p>
      <button type="button" onClick={clear} className="absolute right-4 top-4 h-14 rounded border-2 border-ink-black bg-white px-6 text-xl font-semibold active:bg-mist-gray">
        {clearLabel}
      </button>
    </div>
  );
}
