'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { captureFrame } from './captureFrame';
import { Alert, Heading, Sheet, primaryButton, secondaryButton } from './ui';

// 휴대전화로 시험할 때는 뒤쪽 카메라를 고름. 키오스크처럼 카메라가 하나면 그 카메라가 열림
const CAMERA = { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false };

const stopCamera = (stream) => stream.getTracks().forEach((track) => track.stop());

const CORNERS = ['left-0 top-0 border-l-4 border-t-4', 'right-0 top-0 border-r-4 border-t-4', 'bottom-0 left-0 border-b-4 border-l-4', 'bottom-0 right-0 border-b-4 border-r-4'];

/** 서류를 맞춰 넣을 자리의 네 모서리 */
function FrameGuide({ ratio }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <div className="relative w-[78%]" style={{ aspectRatio: ratio }}>
        {CORNERS.map((corner) => <span key={corner} className={`absolute size-14 border-white drop-shadow-[0_0_3px_rgb(0_0_0/0.7)] ${corner}`} />)}
      </div>
    </div>
  );
}

/**
 * 서류 1장을 카메라로 찍는 창. 찍은 사진을 보고 고른 뒤에 올림. 닫으면 카메라를 끔
 * @param {number} props.ratio 안내선의 가로세로 비
 */
export default function CameraSheet({ title, ratio, t, onCapture, onClose }) {
  const videoRef = useRef(null);
  const [status, setStatus] = useState('opening'); // opening | ready | capturing | failed
  const [shot, setShot] = useState(null); // 찍은 뒤 고르기 전의 사진 { blob, url }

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

  // 다시 찍거나 창을 닫으면, 고르지 않은 사진의 주소를 해제함
  useEffect(() => () => {
    if (shot) URL.revokeObjectURL(shot.url);
  }, [shot]);

  const shoot = async () => {
    setStatus('capturing');
    try {
      const blob = await captureFrame(videoRef.current);
      setShot({ blob, url: URL.createObjectURL(blob) });
      setStatus('ready');
    } catch {
      setStatus('failed');
    }
  };

  const failed = status === 'failed';
  const footer = shot ? (
    <>
      <button type="button" className={secondaryButton} onClick={() => setShot(null)}>{t.retakePhoto}</button>
      <button type="button" className={primaryButton} onClick={() => onCapture(shot.blob)}>{t.usePhoto}</button>
    </>
  ) : (
    <>
      <button type="button" className={`${secondaryButton} ${failed ? '' : '!w-1/3'}`} onClick={onClose}>{t.close}</button>
      {!failed && (
        <button type="button" className={primaryButton} disabled={status !== 'ready'} onClick={shoot}>
          <Camera aria-hidden className="size-8" />
          {status === 'opening' ? t.cameraOpening : t.takePhoto}
        </button>
      )}
    </>
  );

  return (
    <Sheet label={title} footer={footer}>
      <Heading title={title} hint={failed ? undefined : shot ? t.cameraCheckHint : t.cameraHint} />
      {failed ? (
        <Alert tone="error" role="alert">{t.cameraFailed}</Alert>
      ) : (
        <div className="relative my-auto aspect-[4/3] w-full bg-title">
          <video ref={videoRef} autoPlay playsInline muted onLoadedData={() => setStatus('ready')} className="h-full w-full object-contain" />
          {shot ? (
            // 이 기기 안에서 만든 미리보기 주소라 이미지 최적화 대상이 아님
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shot.url} alt="" className="absolute inset-0 h-full w-full bg-title object-contain" />
          ) : (
            <FrameGuide ratio={ratio} />
          )}
        </div>
      )}
    </Sheet>
  );
}
