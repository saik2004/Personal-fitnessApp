import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import  {useAppStore}  from '../store/useAppStore';

function extractYouTubeId(url) {
  if (!url || typeof url !== 'string') return null;

  const patterns = [
    /(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match?.[1]) return match[1];
  }
  return null;
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export default function VideoPopup() {
  const { videoPopup, closeVideoPopup } = useAppStore();
  const { isOpen, videoType, videoUrl, title } = videoPopup;

  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [aspectMode, setAspectMode] = useState('9:16');
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showCenterFeedback, setShowCenterFeedback] = useState(false);

  const youtubeId = useMemo(
    () => (videoType === 'youtube' ? extractYouTubeId(videoUrl) : null),
    [videoType, videoUrl]
  );

  useEffect(() => {
    if (!isOpen) return undefined;

    setProgress(0);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(true);
    setAspectMode(videoType === 'youtube' ? '16:9' : '9:16');

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeVideoPopup();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, videoType, videoUrl, closeVideoPopup]);

  const flashFeedback = () => {
    setShowCenterFeedback(true);
    setTimeout(() => setShowCenterFeedback(false), 450);
  };

  const handleTogglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      video.play().catch(() => {});
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
    flashFeedback();
  };

  const handleSkip = (deltaSeconds) => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration)) return;

    const nextTime = Math.min(
      Math.max(0, video.currentTime + deltaSeconds),
      video.duration
    );
    video.currentTime = nextTime;
    setCurrentTime(nextTime);
    setProgress(video.duration > 0 ? (nextTime / video.duration) * 100 : 0);
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    setCurrentTime(video.currentTime);
    if (video.duration > 0) {
      setProgress((video.currentTime / video.duration) * 100);
    }
  };

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;
    setDuration(video.duration || 0);
  };

  const handleToggleAspect = () => {
    setAspectMode((prev) => (prev === '9:16' ? '16:9' : '9:16'));
  };

  if (!isOpen) return null;

  const isPortrait = aspectMode === '9:16';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Exercise Form Video'}
      className="fixed inset-0 z-50 flex flex-col bg-black/95 backdrop-blur-sm"
    >
      {/* Thin top red progress bar */}
      <div className="w-full h-1 bg-white/15 shrink-0">
        <div
          className="h-full bg-red-500 transition-[width] duration-150"
          style={{
            width: videoType === 'cloudinary' ? `${progress}%` : '100%',
          }}
        />
      </div>

      {/* Top minimal bar */}
      <div className="flex items-center justify-between px-4 py-3 shrink-0">
        <p className="text-sm font-medium text-white truncate pr-3">
          {title || 'Form Video'}
        </p>

        <button
          type="button"
          onClick={handleToggleAspect}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1E1E1E] border border-[#2A2A2A] text-xs font-medium text-gray-200 active:scale-95 transition"
          aria-label={`Switch to ${isPortrait ? '16:9' : '9:16'} aspect ratio`}
        >
          {isPortrait ? (
            <>
              <Maximize2 className="w-3.5 h-3.5 text-[#007BFF]" />
              <span>16:9</span>
            </>
          ) : (
            <>
              <Minimize2 className="w-3.5 h-3.5 text-[#007BFF]" />
              <span>9:16</span>
            </>
          )}
        </button>
      </div>

      {/* Center media viewport */}
      <div className="flex-1 flex items-center justify-center px-3 overflow-hidden">
        <div
          className={`relative w-full overflow-hidden rounded-2xl bg-[#121212] border border-[#2A2A2A] transition-all duration-200 ${
            isPortrait
              ? 'max-w-[360px] aspect-[9/16] max-h-[72vh]'
              : 'max-w-2xl aspect-video max-h-[70vh]'
          }`}
        >
          {videoType === 'youtube' ? (
            youtubeId ? (
              <iframe
                src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
                title={title || 'YouTube Exercise Video'}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-6 text-center text-sm text-[#9CA3AF]">
                Invalid YouTube video URL.
              </div>
            )
          ) : (
            <div
              onClick={handleTogglePlay}
              className="relative w-full h-full cursor-pointer select-none"
            >
              <video
                ref={videoRef}
                src={videoUrl}
                autoPlay
                playsInline
                loop
                onTimeUpdate={handleTimeUpdate}
                onLoadedMetadata={handleLoadedMetadata}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                className="w-full h-full object-contain bg-black"
              />

              {/* Tap Play/Pause visual pulse */}
              {showCenterFeedback || !isPlaying ? (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-14 h-14 rounded-full bg-black/65 border border-white/15 flex items-center justify-center">
                    {isPlaying ? (
                      <Pause className="w-6 h-6 text-white" />
                    ) : (
                      <Play className="w-6 h-6 text-white ml-0.5" />
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {/* Cloudinary playback controls (Skip back/fwd + Play/Pause + timestamp) */}
      {videoType === 'cloudinary' ? (
        <div className="px-4 pt-3 pb-1 flex flex-col items-center gap-2 shrink-0">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => handleSkip(-5)}
              className="flex flex-col items-center text-gray-300 hover:text-white active:scale-95 transition"
              aria-label="Skip back 5 seconds"
            >
              <RotateCcw className="w-5 h-5" />
              <span className="text-[10px] mt-0.5 text-[#9CA3AF]">-5s</span>
            </button>

            <button
              type="button"
              onClick={handleTogglePlay}
              className="w-11 h-11 rounded-full bg-[#1E1E1E] border border-[#2A2A2A] flex items-center justify-center text-white active:scale-95 transition"
              aria-label={isPlaying ? 'Pause video' : 'Play video'}
            >
              {isPlaying ? (
                <Pause className="w-5 h-5" />
              ) : (
                <Play className="w-5 h-5 ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleSkip(5)}
              className="flex flex-col items-center text-gray-300 hover:text-white active:scale-95 transition"
              aria-label="Skip forward 5 seconds"
            >
              <RotateCw className="w-5 h-5" />
              <span className="text-[10px] mt-0.5 text-[#9CA3AF]">+5s</span>
            </button>
          </div>

          <span className="text-xs font-mono text-[#9CA3AF]">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
        </div>
      ) : null}

      {/* Bottom Back button */}
      <div className="px-4 pt-3 pb-6 shrink-0">
        <button
          type="button"
          onClick={closeVideoPopup}
          className="w-full max-w-md mx-auto flex items-center justify-center gap-2 py-3 rounded-xl bg-[#1E1E1E] border border-[#2A2A2A] text-sm font-semibold text-white active:scale-[0.99] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
      </div>
    </div>
  );
}
