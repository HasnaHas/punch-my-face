import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Camera,
  Upload,
  X,
  Trash2,
  BookmarkPlus,
  Image as ImageIcon,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import type { ActiveFaceImage, SavedPhoto } from '../types';
import {
  validateImageDimensions,
  formatFileSize,
} from '../utils/validators';
import { savePhotoForUser } from '../services/photoService';
import { isFirebaseConfigured } from '../services/firebase';

interface ImageUploaderProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectFace: (face: ActiveFaceImage) => void;
  savedPhotos: SavedPhoto[];
  uid: string | null;
  isGuest: boolean;
  onRequestUpgrade: () => void;
  onPhotoSaved: (photo: SavedPhoto) => void;
}

type Mode = 'upload' | 'camera' | 'saved';

export function ImageUploader({
  isOpen,
  onClose,
  onSelectFace,
  savedPhotos,
  uid,
  isGuest,
  onRequestUpgrade,
  onPhotoSaved,
}: ImageUploaderProps) {
  const [mode, setMode] = useState<Mode>('upload');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [label, setLabel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setError(null);
      setCameraError(null);
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, stopCamera]);

  const clearPreview = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setSelectedFile(null);
    setDimensions(null);
    setLabel('');
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const check = await validateImageDimensions(file);
    if (!check.valid) {
      setError(check.error || 'Invalid image file.');
      return;
    }

    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }

    const url = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(url);
    setDimensions({ width: check.width!, height: check.height! });
    setLabel(file.name.replace(/\.[^.]+$/, '').slice(0, 40));
  };

  const startCamera = async () => {
    setCameraError(null);
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not supported in this browser. Please upload a photo instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 720 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);

      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {
            // Autoplay might wait on gesture
          });
        }
      });
    } catch (err) {
      const name = (err as { name?: string })?.name;
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraError(
          'Camera permission was denied. Allow camera access in your browser settings or upload from your gallery.'
        );
      } else if (name === 'NotFoundError') {
        setCameraError('No camera device found on this device. Please upload an image from your gallery.');
      } else {
        setCameraError('Could not access camera. Please upload a photo instead.');
      }
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      setCameraError('Camera feed is not ready yet. Please try again in a second.');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Mirror horizontally to match natural selfie preview
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setCameraError('Failed to capture snapshot. Please try again.');
          return;
        }
        const file = new File([blob], `camera-snap-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        const url = URL.createObjectURL(file);
        stopCamera();
        setSelectedFile(file);
        setPreviewUrl(url);
        setDimensions({ width: canvas.width, height: canvas.height });
        setLabel('Camera Snapshot');
        setMode('upload');
      },
      'image/jpeg',
      0.92
    );
  };

  const handleUseNow = () => {
    if (!previewUrl || !selectedFile) return;
    onSelectFace({
      id: null,
      url: previewUrl,
      label: label.trim() || 'Uploaded Face',
      isSaved: false,
      isLocalPreview: true,
      file: selectedFile,
      width: dimensions?.width,
      height: dimensions?.height,
    });
    onClose();
  };

  const handleSavePermanently = async () => {
    if (!selectedFile) return;
    if (isGuest) {
      onRequestUpgrade();
      return;
    }
    if (!uid || !isFirebaseConfigured) {
      setError('Firebase Storage is not configured yet. You can still use this photo for this session.');
      return;
    }

    setSaving(true);
    setError(null);
    setUploadProgress(0);
    try {
      const saved = await savePhotoForUser(uid, selectedFile, label, setUploadProgress);
      onPhotoSaved(saved);
      onSelectFace({
        id: saved.id,
        url: saved.downloadURL,
        label: saved.label,
        isSaved: true,
        isLocalPreview: false,
        width: saved.width,
        height: saved.height,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save photo.');
    } finally {
      setSaving(false);
    }
  };

  const handlePickSaved = (photo: SavedPhoto) => {
    onSelectFace({
      id: photo.id,
      url: photo.downloadURL,
      label: photo.label,
      isSaved: true,
      isLocalPreview: false,
      width: photo.width,
      height: photo.height,
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="uploader-title"
    >
      <div className="card-arcade w-full max-w-2xl max-h-[92vh] overflow-y-auto p-5 sm:p-7 space-y-5 relative">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="uploader-title"
              className="font-display text-3xl sm:text-4xl tracking-wide text-arcade-yellow comic-text-shadow leading-none"
            >
              CHOOSE YOUR FACE
            </h2>
            <p className="text-sm text-arcade-cream/75 mt-1 font-semibold">
              Private & safe — JPEG, JPG, PNG, or WEBP up to 8 MB.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost p-2 rounded-xl"
            aria-label="Close upload dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setMode('upload');
            }}
            className={`btn-arcade py-2.5 text-xs sm:text-sm rounded-xl ${
              mode === 'upload'
                ? 'bg-arcade-yellow text-arcade-ink'
                : 'bg-arcade-purple text-arcade-cream border-white/15'
            }`}
          >
            <Upload className="w-4 h-4" />
            Gallery
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('camera');
              void startCamera();
            }}
            className={`btn-arcade py-2.5 text-xs sm:text-sm rounded-xl ${
              mode === 'camera'
                ? 'bg-arcade-yellow text-arcade-ink'
                : 'bg-arcade-purple text-arcade-cream border-white/15'
            }`}
          >
            <Camera className="w-4 h-4" />
            Camera
          </button>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setMode('saved');
            }}
            className={`btn-arcade py-2.5 text-xs sm:text-sm rounded-xl ${
              mode === 'saved'
                ? 'bg-arcade-yellow text-arcade-ink'
                : 'bg-arcade-purple text-arcade-cream border-white/15'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            Saved ({savedPhotos.length})
          </button>
        </div>

        {/* Errors */}
        {error && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-arcade-coral/20 border-2 border-arcade-coral text-sm font-semibold text-arcade-cream">
            <AlertTriangle className="w-5 h-5 text-arcade-coral shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* TAB 1: UPLOAD & PREVIEW */}
        {mode === 'upload' && (
          <div className="space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
              id="face-file-input"
            />

            {!previewUrl ? (
              <label
                htmlFor="face-file-input"
                className="flex flex-col items-center justify-center gap-3 p-8 sm:p-12 rounded-3xl border-[3px] border-dashed border-arcade-yellow/70 bg-arcade-purple/60 hover:bg-arcade-purple/90 cursor-pointer transition text-center group"
              >
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-arcade-orange to-arcade-pink border-[3px] border-arcade-ink flex items-center justify-center shadow-arcade-sm group-hover:scale-105 transition-transform">
                  <Upload className="w-8 h-8 text-arcade-cream" />
                </div>
                <div>
                  <p className="font-heading font-bold text-lg text-arcade-cream">
                    Tap to upload from device
                  </p>
                  <p className="text-xs sm:text-sm text-arcade-cream/65 mt-1">
                    JPEG, JPG, PNG, WEBP • Min 120×120px • Max 8 MB
                  </p>
                </div>
              </label>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-4 items-center">
                  <div className="w-40 h-48 sm:w-44 sm:h-52 rounded-3xl overflow-hidden border-[4px] border-arcade-ink shadow-arcade bg-arcade-purple shrink-0">
                    <img
                      src={previewUrl}
                      alt="Upload preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 w-full space-y-3">
                    <label className="block space-y-1">
                      <span className="text-xs font-black uppercase tracking-wider text-arcade-cream/75">
                        Face Label
                      </span>
                      <input
                        type="text"
                        value={label}
                        onChange={(e) => setLabel(e.target.value)}
                        maxLength={40}
                        placeholder="e.g., Monday Mood"
                        className="w-full px-4 py-2.5 rounded-xl bg-arcade-purple border-2 border-arcade-ink text-arcade-cream font-semibold focus:outline-none focus:border-arcade-yellow"
                      />
                    </label>

                    {selectedFile && dimensions && (
                      <p className="text-xs font-semibold text-arcade-cream/70">
                        {dimensions.width}×{dimensions.height}px •{' '}
                        {formatFileSize(selectedFile.size)}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <label
                        htmlFor="face-file-input"
                        className="btn-ghost px-3 py-2 text-xs rounded-xl cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Change
                      </label>
                      <button
                        type="button"
                        onClick={clearPreview}
                        className="btn-ghost px-3 py-2 text-xs rounded-xl text-arcade-coral"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>

                {saving && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-bold">
                      <span>Uploading privately…</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-arcade-purple border-2 border-arcade-ink overflow-hidden">
                      <div
                        className="h-full bg-arcade-yellow transition-all"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={handleUseNow}
                    disabled={saving}
                    className="btn-primary flex-1 py-3 text-sm sm:text-base"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    Punch This Face!
                  </button>
                  <button
                    type="button"
                    onClick={handleSavePermanently}
                    disabled={saving}
                    className="btn-yellow flex-1 py-3 text-sm sm:text-base"
                  >
                    <BookmarkPlus className="w-5 h-5" />
                    {isGuest ? 'Sign Up to Save' : 'Save & Play'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CAMERA CAPTURE */}
        {mode === 'camera' && (
          <div className="space-y-4">
            {cameraError ? (
              <div className="p-6 rounded-3xl bg-arcade-purple/70 border-2 border-arcade-coral text-center space-y-3">
                <AlertTriangle className="w-10 h-10 text-arcade-coral mx-auto" />
                <p className="text-sm font-semibold text-arcade-cream/90">{cameraError}</p>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => void startCamera()}
                    className="btn-yellow px-4 py-2 text-xs rounded-xl"
                  >
                    Retry Camera
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('upload')}
                    className="btn-ghost px-4 py-2 text-xs rounded-xl"
                  >
                    Upload Instead
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative w-full aspect-square max-h-[340px] mx-auto rounded-3xl overflow-hidden border-[4px] border-arcade-ink bg-black shadow-arcade">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    autoPlay
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                  {!cameraActive && (
                    <div className="absolute inset-0 flex items-center justify-center bg-arcade-purple/80 text-sm font-bold">
                      Starting camera…
                    </div>
                  )}
                </div>

                <div className="flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={capturePhoto}
                    disabled={!cameraActive}
                    className="btn-primary px-6 py-3 text-base"
                  >
                    <Camera className="w-5 h-5" />
                    Snap Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stopCamera();
                      setMode('upload');
                    }}
                    className="btn-ghost px-4 py-3 text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: SAVED PHOTOS */}
        {mode === 'saved' && (
          <div className="space-y-3">
            {isGuest ? (
              <div className="p-6 rounded-3xl bg-arcade-purple/70 border-2 border-arcade-yellow/50 text-center space-y-3">
                <ImageIcon className="w-10 h-10 text-arcade-yellow mx-auto" />
                <p className="font-heading font-bold text-lg">
                  Save your favorite faces forever!
                </p>
                <p className="text-sm text-arcade-cream/75">
                  Guest sessions use temporary uploads only. Link your Google account to save private photos across devices.
                </p>
                <button
                  type="button"
                  onClick={onRequestUpgrade}
                  className="btn-yellow px-5 py-2.5 text-sm mx-auto"
                >
                  Continue with Google
                </button>
              </div>
            ) : savedPhotos.length === 0 ? (
              <div className="p-8 rounded-3xl bg-arcade-purple/60 border-2 border-white/10 text-center space-y-2">
                <p className="font-heading font-bold text-base text-arcade-cream/90">
                  No saved photos yet
                </p>
                <p className="text-xs text-arcade-cream/65">
                  Upload a photo in the Gallery tab and hit “Save & Play” to keep it in your private vault.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {savedPhotos.map((photo) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => handlePickSaved(photo)}
                    className="group relative rounded-2xl overflow-hidden border-[3px] border-arcade-ink bg-arcade-purple shadow-arcade-sm hover:scale-[1.03] transition text-left"
                  >
                    <img
                      src={photo.downloadURL}
                      alt={photo.label}
                      className="w-full h-32 object-cover"
                    />
                    <div className="p-2 bg-arcade-violet/95">
                      <p className="text-xs font-heading font-bold truncate text-arcade-cream">
                        {photo.label}
                      </p>
                      <p className="text-[10px] text-arcade-yellow font-semibold">
                        {photo.punchCount ?? 0} punches
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
