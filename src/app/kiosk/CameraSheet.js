'use client';

import { useEffect, useRef, useState } from 'react';
import { captureFrame } from './captureFrame';
import { Heading, Sheet, primaryButton, secondaryButton } from './ui';

// 휴대전화로 시험할 때는 뒤쪽 카메라를 고름. 키오스크처럼 카메라가 하나면 그 카메라가 열림
const CAMERA = { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false };

const stopCamera = (stream) => stream.getTracks().forEach((track) => track.stop());

/** 서류 1장을 카메라로 찍는 창. 닫으면 카메라를 끔 */
export default function CameraSheet({ title, t, onCapture, onClose }) {
  const videoRef = useRef(null);
  const [status, setStatus] = useState('opening'); // opening | ready | capturing | failed

  useEffect(() => {
    let stream = null;
    let closed = false;
    (async () => {
      try {
        const opened = await navigator.mediaDevices.getUserMedia(CAMERA);
        if (closed) return stopCamera(opened);
        stream = opened;
        videoRef.current.srcObject = opened;
      } catch {
        if (!closed) setStatus('failed');
      }
    })();
    return () => {
      closed = true;
      if (stream) stopCamera(stream);
    };
  }, []);

  const shoot = async () => {
    setStatus('capturing');
    try {
      onCapture(await captureFrame(videoRef.current));
    } catch {
      setStatus('failed');
    }
  };

  return (
    <Sheet label={title}>
      <Heading title={title} hint={status === 'failed' ? undefined : t.cameraHint} />
      {status === 'failed' ? (
        <p role="alert" className="rounded bg-error/[0.06] p-6 text-2xl font-medium leading-relaxed text-error">{t.cameraFailed}</p>
      ) : (
        <video ref={videoRef} autoPlay playsInline muted onLoadedData={() => setStatus('ready')} className="aspect-[4/3] w-full rounded-2xl bg-ink-black object-contain" />
      )}
      <div className="mt-auto flex gap-4 pt-10">
        <button type="button" className={secondaryButton} onClick={onClose}>{t.close}</button>
        {status !== 'failed' && (
          <button type="button" className={primaryButton} disabled={status !== 'ready'} onClick={shoot}>{status === 'opening' ? t.cameraOpening : t.takePhoto}</button>
        )}
      </div>
    </Sheet>
  );
}
