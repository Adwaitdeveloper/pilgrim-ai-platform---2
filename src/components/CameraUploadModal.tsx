import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  RefreshCw,
  ScanFace,
  Upload,
  Video,
  X,
} from 'lucide-react';

export interface CapturedImagePayload {
  base64: string;
  mimeType: string;
  previewUrl: string;
  captureSource: 'live_camera' | 'file_upload';
}

interface CameraUploadModalProps {
  isOpen: boolean;
  initialTab?: 'camera' | 'upload';
  onClose: () => void;
  onImageReady: (payload: CapturedImagePayload) => void;
}

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 4_000_000;

export function CameraUploadModal({
  isOpen,
  initialTab = 'camera',
  onClose,
  onImageReady,
}: CameraUploadModalProps) {
  const [activeTab, setActiveTab] = useState<'camera' | 'upload'>(initialTab);
  const [cameraState, setCameraState] = useState<'idle' | 'starting' | 'active' | 'error'>('idle');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [pendingCapture, setPendingCapture] = useState<CapturedImagePayload | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCameraTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopCameraTracks();
    setCameraError(null);
    setCameraState('starting');

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setCameraState('error');
      setCameraError(
        'Camera API (getUserMedia) is not supported in this browser context. Use the Photo Upload tab instead.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {
          // Autoplay attribute handles playback once metadata loads
        });
      }
      setCameraState('active');
    } catch (err) {
      stopCameraTracks();
      setCameraState('error');
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraError(
          'Camera permission was denied by the browser. Allow camera access or switch to the Photo Upload tab.'
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setCameraError(
          'No webcam detected on this device. Switch to the Photo Upload tab to scan a skin or scalp photo.'
        );
      } else {
        setCameraError(
          'Could not initialize live camera stream. Please retry or use Drag-and-Drop Photo Upload.'
        );
      }
    }
  }, [stopCameraTracks]);

  // Reset tab when modal opens
  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setPendingCapture(null);
      setCameraError(null);
      setUploadError(null);
    } else {
      stopCameraTracks();
      setCameraState('idle');
    }
  }, [isOpen, initialTab, stopCameraTracks]);

  // Start/stop camera automatically based on active tab & capture state
  useEffect(() => {
    if (!isOpen) return;
    if (activeTab === 'camera' && !pendingCapture) {
      void startCamera();
    } else {
      stopCameraTracks();
      setCameraState('idle');
    }

    return () => {
      stopCameraTracks();
    };
  }, [isOpen, activeTab, pendingCapture, startCamera, stopCameraTracks]);

  function handleCaptureFrame() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    const base64 = dataUrl.split(',')[1];
    if (!base64) {
      setCameraError('Could not encode captured frame. Please try again.');
      return;
    }

    stopCameraTracks();
    setCameraState('idle');
    setPendingCapture({
      base64,
      mimeType: 'image/jpeg',
      previewUrl: dataUrl,
      captureSource: 'live_camera',
    });
  }

  function processUploadedFile(file: File) {
    setUploadError(null);
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setUploadError('Please choose a JPEG, PNG, or WebP photo.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setUploadError('Image exceeds 4 MB limit. Please upload a smaller photo.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const base64 = dataUrl.split(',')[1];
      if (!base64) {
        setUploadError('Unable to read image bytes. Try another photo.');
        return;
      }
      setPendingCapture({
        base64,
        mimeType: file.type,
        previewUrl: dataUrl,
        captureSource: 'file_upload',
      });
    };
    reader.onerror = () => {
      setUploadError('File read error. Please try uploading again.');
    };
    reader.readAsDataURL(file);
  }

  function handleConfirmScan() {
    if (!pendingCapture) return;
    stopCameraTracks();
    onImageReady(pendingCapture);
    onClose();
  }

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2426]/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="camera-upload-modal-title"
    >
      <div className="flex w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#E2D9CE] bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E2D9CE] bg-[#0A5462] px-5 py-4 text-white">
          <div className="flex items-center gap-2">
            <ScanFace className="h-5 w-5 text-[#E6F0F2]" />
            <div>
              <h2 id="camera-upload-modal-title" className="text-sm font-semibold">
                Live Skin &amp; Scalp Vision Capture
              </h2>
              <p className="text-[11px] text-[#CDE0E4]">
                Captures real image bytes for Gemini 2.5 Flash 5-Biomarker Tensor extraction
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCameraTracks();
              onClose();
            }}
            aria-label="Close camera modal"
            className="rounded-lg p-1.5 text-[#E6F0F2] transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="flex border-b border-[#E2D9CE] bg-[#F7F3EE] p-2">
          <button
            type="button"
            onClick={() => {
              setPendingCapture(null);
              setActiveTab('camera');
            }}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
              activeTab === 'camera'
                ? 'bg-[#0A5462] text-white'
                : 'text-[#5B6466] hover:text-[#1B2426]'
            }`}
          >
            <Video className="h-3.5 w-3.5" />
            Live Camera (getUserMedia)
          </button>
          <button
            type="button"
            onClick={() => {
              setPendingCapture(null);
              setActiveTab('upload');
            }}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
              activeTab === 'upload'
                ? 'bg-[#0A5462] text-white'
                : 'text-[#5B6466] hover:text-[#1B2426]'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            Upload Photo (Drag &amp; Drop)
          </button>
        </div>

        {/* Body */}
        <div className="p-5">
          {pendingCapture ? (
            <div className="space-y-4">
              <div className="relative overflow-hidden rounded-xl border border-[#E2D9CE] bg-[#1B2426]">
                <img
                  src={pendingCapture.previewUrl}
                  alt="Captured skin or scalp preview"
                  className="mx-auto max-h-72 w-full object-contain"
                />
                <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-md bg-[#0A5462]/90 px-2.5 py-1 text-[11px] font-semibold text-white">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {pendingCapture.captureSource === 'live_camera'
                    ? 'Camera Frame Captured'
                    : 'Photo Loaded'}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setPendingCapture(null)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2D9CE] bg-[#F7F3EE] px-3.5 py-2 text-xs font-semibold text-[#1B2426] hover:bg-[#EFE8DF]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retake / Choose Another
                </button>
                <button
                  type="button"
                  onClick={handleConfirmScan}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A5462] px-4 py-2 text-xs font-semibold text-white hover:bg-[#073F4A]"
                >
                  <ScanFace className="h-3.5 w-3.5" />
                  Run Live Vision Diagnostic
                </button>
              </div>
            </div>
          ) : activeTab === 'camera' ? (
            <div className="space-y-4">
              <div className="relative flex aspect-4/3 w-full items-center justify-center overflow-hidden rounded-xl border border-[#E2D9CE] bg-[#1B2426]">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`h-full w-full object-cover ${
                    cameraState === 'active' ? 'opacity-100' : 'opacity-0'
                  }`}
                />
                <canvas ref={canvasRef} className="hidden" />

                {cameraState === 'active' && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="h-44 w-44 rounded-full border-2 border-dashed border-[#E6F0F2]/80" />
                  </div>
                )}

                {cameraState === 'starting' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-xs text-[#E6F0F2]">
                    <Camera className="h-6 w-6 animate-pulse" />
                    <span>Requesting live camera access...</span>
                  </div>
                )}

                {cameraState === 'error' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
                    <AlertCircle className="h-7 w-7 text-[#F5C19B]" />
                    <p className="text-xs leading-relaxed text-[#F7F3EE]">{cameraError}</p>
                    <div className="flex flex-wrap justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => void startCamera()}
                        className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
                      >
                        Retry Camera
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('upload')}
                        className="rounded-lg bg-[#0A5462] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#073F4A]"
                      >
                        Switch to Photo Upload
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] text-[#5B6466]">
                  Position your cheek, T-zone, or scalp parting in bright natural light.
                </p>
                <button
                  type="button"
                  disabled={cameraState !== 'active'}
                  onClick={handleCaptureFrame}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#0A5462] px-4 py-2 text-xs font-semibold text-white hover:bg-[#073F4A] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Camera className="h-3.5 w-3.5" />
                  Capture Photo
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) processUploadedFile(file);
                }}
                className="hidden"
              />
              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) processUploadedFile(file);
                }}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors ${
                  isDragging
                    ? 'border-[#0A5462] bg-[#E6F0F2]/60'
                    : 'border-[#CBBFB0] bg-[#F7F3EE] hover:border-[#0A5462] hover:bg-[#EFE8DF]/70'
                }`}
              >
                <Upload className="h-8 w-8 text-[#0A5462]" />
                <p className="mt-3 text-sm font-semibold text-[#1B2426]">
                  Drop a skin or scalp photo here, or click to browse
                </p>
                <p className="mt-1 text-xs text-[#5B6466]">
                  Supports JPEG, PNG, WebP up to 4 MB · Processed in memory only
                </p>
              </div>

              {uploadError && (
                <div className="flex items-center gap-2 rounded-lg border border-[#e4bfa3] bg-[#FDF0E6] px-3.5 py-2.5 text-xs text-[#7D263E]">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
