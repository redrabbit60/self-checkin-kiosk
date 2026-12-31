'use client';

import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Signature } from 'lucide-react';
import { isSignatureDrawn } from '@/lib/kiosk/signature';
import { smallButton } from './ui';

/**
 * 손가락으로 쓰는 서명 칸. 톡 친 것은 서명으로 치지 않음 (판정은 lib/kiosk/signature.js)
 * padRef.current.toDataUrl() 로 흰 바탕의 PNG 를 꺼냄. onValidChange(true|false) 로 서명이 충분한지 알림
 */
export default function SignaturePad({ padRef, onValidChange, label, clearLabel }) {
  const canvasRef = useRef(null);
  const strokesRef = useRef([]);
  const drawingRef = useRef(false);
  const [empty, setEmpty] = useState(true);

  const paintBackground = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const clear = () => {
    strokesRef.current = [];
    paintBackground();
    setEmpty(true);
    onValidChange(false);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ratio = window.devicePixelRatio || 1;
    const { width, height } = canvas.getBoundingClientRect();
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const ctx = canvas.getContext('2d');
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#121619';
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, width, height);
  }, []);

  useImperativeHandle(padRef, () => ({ toDataUrl: () => canvasRef.current.toDataURL('image/png') }));

  const pointOf = (event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const onPointerDown = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drawingRef.current = true;
    setEmpty(false);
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
    <div>
      <div className="mb-2 flex items-center justify-between gap-4">
        <p className="text-h5 text-body">{label}</p>
        <button type="button" onClick={clear} disabled={empty} className={`${smallButton} !h-12 disabled:invisible`}>{clearLabel}</button>
      </div>
      <div className="relative">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={label}
          className="h-56 w-full touch-none rounded-control border-2 border-line-strong bg-white"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endStroke}
          onPointerCancel={endStroke}
        />
        {/* 쓰는 자리의 안내선. 화면에만 있고 서명 그림에는 들어가지 않음 */}
        <div aria-hidden className="pointer-events-none absolute inset-x-8 bottom-12 flex items-end gap-4 border-b-2 border-line pb-2 text-line">
          {empty && <Signature className="size-14" strokeWidth={1.5} />}
        </div>
      </div>
    </div>
  );
}
