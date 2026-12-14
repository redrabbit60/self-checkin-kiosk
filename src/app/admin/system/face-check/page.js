'use client';

import { useEffect, useRef, useState } from 'react';
import { useAdminLang } from '@/components/admin/AdminLangContext';
import { ScanFace, Camera, RefreshCw, Upload, SwitchCamera, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';

const TEXT = {
  KR: {
    pageTitle: '얼굴 대조 시험',
    pageDesc: '키오스크의 본인 확인을 시험하는 화면입니다. 신분증(여권 등)의 사진과 카메라의 얼굴이 같은 사람인지 AWS 로 비교합니다. (관리자 권한 전용)',
    rules: [
      '사진은 비교에만 쓰고 저장하지 않습니다.',
      '비교 1번에 약 0.2엔이 듭니다.',
      '일치하지 않으면 키오스크에서는 멈추지 않고 직원을 부르게 할 예정입니다.'
    ],
    steps: { id: '1. 신분증 촬영', face: '2. 얼굴 촬영', result: '3. 결과' },
    idHint: '신분증이나 여권의 사진이 있는 면을 화면에 크게 비춰 주세요.',
    faceHint: '얼굴을 화면 가운데에 비춰 주세요. 모자·마스크는 벗어 주세요.',
    shoot: '찍기',
    retake: '다시 찍기',
    next: '다음',
    compare: '비교하기',
    fromFile: '파일에서 고르기',
    switchCamera: '카메라 전환',
    cameraError: '카메라를 열지 못했습니다. 브라우저의 카메라 권한을 확인하거나, 파일에서 골라 주세요.',
    comparing: '비교하는 중…',
    similarity: (value, threshold) => `닮은 정도 ${value}% (기준 ${threshold}%)`,
    outcomes: {
      match: '본인 확인 완료',
      no_match: '얼굴이 일치하지 않습니다. 직원을 불러 주세요.',
      no_face: '얼굴을 찾지 못했습니다. 신분증과 얼굴을 다시 찍어 주세요.',
      bad_image: '사진을 읽지 못했습니다. 다시 찍어 주세요.'
    },
    error: '비교 중 오류가 발생했습니다.',
    restart: '처음부터',
    forbidden: '이 화면은 관리자 권한 계정만 쓸 수 있습니다.'
  },
  JP: {
    pageTitle: '顔照合の試作',
    pageDesc: 'キオスクの本人確認を試す画面です。身分証（パスポートなど）の写真とカメラの顔が同じ人かを AWS で比べます。（管理者権限のみ）',
    rules: [
      '写真は比べるのに使うだけで、保存しません。',
      '1 回比べると約 0.2 円かかります。',
      '合わないとき、キオスクでは止めずにスタッフを呼ぶ形にする予定です。'
    ],
    steps: { id: '1. 身分証を撮る', face: '2. 顔を撮る', result: '3. 結果' },
    idHint: '身分証かパスポートの写真のある面を、画面に大きく映してください。',
    faceHint: '顔を画面の真ん中に映してください。帽子・マスクは外してください。',
    shoot: '撮る',
    retake: '撮り直す',
    next: '次へ',
    compare: '比べる',
    fromFile: 'ファイルから選ぶ',
    switchCamera: 'カメラの切り替え',
    cameraError: 'カメラを開けませんでした。ブラウザのカメラの許可を確かめるか、ファイルから選んでください。',
    comparing: '比べています…',
    similarity: (value, threshold) => `似ている度合い ${value}%（基準 ${threshold}%）`,
    outcomes: {
      match: '本人確認 OK',
      no_match: '顔が合いません。スタッフを呼んでください。',
      no_face: '顔が見つかりませんでした。身分証と顔を撮り直してください。',
      bad_image: '写真を読めませんでした。撮り直してください。'
    },
    error: '比べている途中でエラーが起きました。',
    restart: '最初から',
    forbidden: 'この画面は管理者権限のアカウントだけが使えます。'
  }
};

// 큰 사진은 긴 변 1600px 의 JPEG 로 줄여서 보냄 (Rekognition 은 1장 5MB 까지, 얼굴 비교에는 이 정도면 충분)
const MAX_SIDE = 1600;

function toJpeg(source, width, height) {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.9);
}

function fileToJpeg(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve(toJpeg(img, img.naturalWidth, img.naturalHeight));
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('image'));
    };
    img.src = url;
  });
}

function CameraCapture({ initialFacing, hint, t, onCapture }) {
  const videoRef = useRef(null);
  const [facing, setFacing] = useState(initialFacing);
  const [cameraFailed, setCameraFailed] = useState(false);

  useEffect(() => {
    let stream;
    let cancelled = false;
    const opening = navigator.mediaDevices
      ? navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
      : Promise.reject(new Error('no camera'));
    opening
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = s;
        setCameraFailed(false);
        if (videoRef.current) videoRef.current.srcObject = s;
      })
      .catch(() => { if (!cancelled) setCameraFailed(true); });
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [facing]);

  const shoot = () => {
    const video = videoRef.current;
    if (!video?.videoWidth) return;
    onCapture(toJpeg(video, video.videoWidth, video.videoHeight));
  };

  const pickFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) onCapture(await fileToJpeg(file));
  };

  return (
    <div className="space-y-3">
      <p className="text-sm font-bold text-slate-600">{hint}</p>
      {cameraFailed ? (
        <p className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm font-bold text-amber-800">{t.cameraError}</p>
      ) : (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full max-h-[60vh] rounded-2xl bg-slate-900 object-contain ${facing === 'user' ? '-scale-x-100' : ''}`}
        />
      )}
      <div className="flex flex-wrap gap-2">
        {!cameraFailed && (
          <button type="button" onClick={shoot} className="flex items-center gap-1.5 px-5 py-3 rounded-xl bg-indigo-600 text-white text-sm font-black cursor-pointer hover:bg-indigo-700">
            <Camera className="w-4 h-4" />{t.shoot}
          </button>
        )}
        {!cameraFailed && (
          <button type="button" onClick={() => setFacing(facing === 'user' ? 'environment' : 'user')} className="flex items-center gap-1.5 px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-600 text-sm font-bold cursor-pointer hover:bg-slate-50">
            <SwitchCamera className="w-4 h-4" />{t.switchCamera}
          </button>
        )}
        <label className="flex items-center gap-1.5 px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-600 text-sm font-bold cursor-pointer hover:bg-slate-50">
          <Upload className="w-4 h-4" />{t.fromFile}
          <input type="file" accept="image/*" className="hidden" onChange={pickFile} />
        </label>
      </div>
    </div>
  );
}

function Preview({ src, t, onRetake, onNext, nextLabel }) {
  return (
    <div className="space-y-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="w-full max-h-[60vh] rounded-2xl bg-slate-900 object-contain" />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onNext} className="px-5 py-3 rounded-xl bg-indigo-600 text-white text-sm font-black cursor-pointer hover:bg-indigo-700">{nextLabel}</button>
        <button type="button" onClick={onRetake} className="flex items-center gap-1.5 px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-600 text-sm font-bold cursor-pointer hover:bg-slate-50">
          <RefreshCw className="w-4 h-4" />{t.retake}
        </button>
      </div>
    </div>
  );
}

const INITIAL = { step: 'id', idImage: null, faceImage: null, result: null };

export default function FaceCheckPage() {
  const { lang } = useAdminLang();
  const t = TEXT[lang] || TEXT.KR;
  const [state, setState] = useState(INITIAL);
  const [shot, setShot] = useState(null);

  const restart = () => {
    setState(INITIAL);
    setShot(null);
  };

  const compare = async (idImage, faceImage) => {
    setState({ step: 'result', idImage, faceImage, result: { status: 'loading' } });
    setShot(null);
    try {
      const res = await fetch('/api/admin/face-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idImage, faceImage })
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 403) return setState((s) => ({ ...s, result: { status: 'error', message: t.forbidden } }));
      if (!res.ok || !data.outcome) return setState((s) => ({ ...s, result: { status: 'error', message: data.error || t.error } }));
      setState((s) => ({ ...s, result: { status: 'done', ...data } }));
    } catch {
      setState((s) => ({ ...s, result: { status: 'error', message: t.error } }));
    }
  };

  const { step, idImage, faceImage, result } = state;

  return (
    <div className="p-4 sm:p-8 space-y-5 max-w-3xl mx-auto">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight flex items-center space-x-2.5">
          <ScanFace className="w-7 h-7 text-indigo-600" />
          <span>{t.pageTitle}</span>
        </h1>
        <p className="text-xs sm:text-sm font-semibold text-slate-500 mt-1">{t.pageDesc}</p>
        <ul className="mt-2 space-y-0.5 text-[11px] font-semibold text-slate-400 list-disc pl-4">
          {t.rules.map((rule) => <li key={rule}>{rule}</li>)}
        </ul>
      </div>

      <ol className="flex gap-2 text-xs font-black">
        {Object.entries(t.steps).map(([id, label]) => (
          <li key={id} className={`px-3 py-1.5 rounded-lg border ${step === id ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-400'}`}>{label}</li>
        ))}
      </ol>

      {step === 'id' && (shot
        ? <Preview src={shot} t={t} nextLabel={t.next} onRetake={() => setShot(null)} onNext={() => { setState({ ...state, step: 'face', idImage: shot }); setShot(null); }} />
        : <CameraCapture key="id" initialFacing="environment" hint={t.idHint} t={t} onCapture={setShot} />)}

      {step === 'face' && (shot
        ? <Preview src={shot} t={t} nextLabel={t.compare} onRetake={() => setShot(null)} onNext={() => compare(idImage, shot)} />
        : <CameraCapture key="face" initialFacing="user" hint={t.faceHint} t={t} onCapture={setShot} />)}

      {step === 'result' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={idImage} alt="" className="w-full h-48 rounded-2xl bg-slate-900 object-contain" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={faceImage} alt="" className="w-full h-48 rounded-2xl bg-slate-900 object-contain" />
          </div>
          {result.status === 'loading' && (
            <p className="flex items-center gap-2 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-600">
              <Loader2 className="w-4 h-4 animate-spin" />{t.comparing}
            </p>
          )}
          {result.status === 'error' && (
            <p className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm font-bold text-amber-800">{result.message}</p>
          )}
          {result.status === 'done' && (
            <div className={`p-5 rounded-2xl border ${result.outcome === 'match' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
              <p className="flex items-center gap-2 text-lg font-black">
                {result.outcome === 'match' ? <CheckCircle2 className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
                {t.outcomes[result.outcome]}
              </p>
              {result.similarity !== null && <p className="mt-1 text-sm font-bold">{t.similarity(result.similarity, result.threshold)}</p>}
            </div>
          )}
          <button type="button" onClick={restart} className="flex items-center gap-1.5 px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-600 text-sm font-bold cursor-pointer hover:bg-slate-50">
            <RefreshCw className="w-4 h-4" />{t.restart}
          </button>
        </div>
      )}
    </div>
  );
}
