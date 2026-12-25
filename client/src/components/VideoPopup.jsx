import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import { useAppStore } from "../store/useAppStore";

let ytApiPromise = null;

function loadYouTubeIframeAPI() {
  if (window.YT && window.YT.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousReady === "function") previousReady();
      resolve(window.YT);
    };

    if (
      !document.querySelector(
        'script[src="https://www.youtube.com/iframe_api"]',
      )
    ) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

function extractYouTubeId(url) {
  if (!url || typeof url !== "string") return null;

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
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export default function VideoPopup() {
  const { videoPopup, closeVideoPopup } = useAppStore();
  const { isOpen, videoType, videoUrl, title } = videoPopup;

  const videoRef = useRef(null);
  const ytContainerRef = useRef(null);
  const ytPlayerRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [aspectMode, setAspectMode] = useState("9:16");
  const [remainingPercent, setRemainingPercent] = useState(100);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showCenterFeedback, setShowCenterFeedback] = useState(false);

  const youtubeId = useMemo(
    () => (videoType === "youtube" ? extractYouTubeId(videoUrl) : null),
    [videoType, videoUrl],
  );

  // Reset modal state & handle Escape key / body scroll lock
  useEffect(() => {
    if (!isOpen) return undefined;

    setRemainingPercent(100);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(videoType === "cloudinary");
    setAspectMode(videoType === "youtube" ? "16:9" : "9:16");

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        closeVideoPopup();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, videoType, videoUrl, closeVideoPopup]);

  // Mount YouTube IFrame Player API & poll duration/currentTime for backward red bar
  useEffect(() => {
    if (!isOpen || videoType !== "youtube" || !youtubeId) return undefined;

    let cancelled = false;
    let pollInterval = null;

    loadYouTubeIframeAPI().then((YT) => {
      if (cancelled || !ytContainerRef.current) return;

      ytContainerRef.current.innerHTML = "";
      const mountNode = document.createElement("div");
      mountNode.style.width = "100%";
      mountNode.style.height = "100%";
      ytContainerRef.current.appendChild(mountNode);

      ytPlayerRef.current = new YT.Player(mountNode, {
        videoId: youtubeId,
        width: "100%",
        height: "100%",
        playerVars: {
          autoplay: 0,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          fs: 0, // Disables YouTube's native fullscreen button
          cc_load_policy: 0, // Prevents oversized captions by default
          iv_load_policy: 3,
          origin: window.location.origin,
        },
        events: {
          onReady: (event) => {
            if (cancelled) return;
            const iframe = event.target.getIframe?.();
            if (iframe) {
              iframe.setAttribute(
                "referrerpolicy",
                "strict-origin-when-cross-origin",
              );
              iframe.removeAttribute("allowfullscreen");
              iframe.style.width = "100%";
              iframe.style.height = "100%";
              iframe.style.display = "block";
              iframe.style.border = "0";
            }

            const dur = event.target.getDuration?.() || 0;
            if (dur > 0) {
              setDuration(dur);
              setRemainingPercent(100);
            }
          },
          onStateChange: (event) => {
            if (cancelled) return;
            const state = event.data;
            if (state === YT.PlayerState.PLAYING) {
              setIsPlaying(true);
            } else if (
              state === YT.PlayerState.PAUSED ||
              state === YT.PlayerState.ENDED
            ) {
              setIsPlaying(false);
              if (state === YT.PlayerState.ENDED) {
                setRemainingPercent(0);
              }
            }
          },
        },
      });

      pollInterval = setInterval(() => {
        const player = ytPlayerRef.current;
        if (
          !player ||
          typeof player.getCurrentTime !== "function" ||
          typeof player.getDuration !== "function"
        ) {
          return;
        }

        const cur = player.getCurrentTime() || 0;
        const dur = player.getDuration() || 0;

        setCurrentTime(cur);
        if (dur > 0) {
          setDuration(dur);
          const remaining = Math.max(
            0,
            Math.min(100, ((dur - cur) / dur) * 100),
          );
          setRemainingPercent(remaining);
        }
      }, 200);
    });

    return () => {
      cancelled = true;
      if (pollInterval) clearInterval(pollInterval);
      if (ytPlayerRef.current?.destroy) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // Ignore cleanup errors if iframe already unmounted
        }
      }
      ytPlayerRef.current = null;
      if (ytContainerRef.current) {
        ytContainerRef.current.innerHTML = "";
      }
    };
  }, [isOpen, videoType, youtubeId]);

  const flashFeedback = () => {
    setShowCenterFeedback(true);
    setTimeout(() => setShowCenterFeedback(false), 450);
  };

  const handleTogglePlay = () => {
    if (videoType === "youtube") {
      const player = ytPlayerRef.current;
      if (!player) return;
      if (isPlaying) {
        player.pauseVideo?.();
        setIsPlaying(false);
      } else {
        player.playVideo?.();
        setIsPlaying(true);
      }
      return;
    }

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
    if (videoType === "youtube") {
      const player = ytPlayerRef.current;
      if (!player || typeof player.getCurrentTime !== "function") return;
      const dur = player.getDuration?.() || duration;
      if (!dur) return;

      const cur = player.getCurrentTime() || 0;
      const nextTime = Math.min(Math.max(0, cur + deltaSeconds), dur);
      player.seekTo?.(nextTime, true);
      setCurrentTime(nextTime);
      setRemainingPercent(
        Math.max(0, Math.min(100, ((dur - nextTime) / dur) * 100)),
      );
      return;
    }

    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration)) return;

    const nextTime = Math.min(
      Math.max(0, video.currentTime + deltaSeconds),
      video.duration,
    );
    video.currentTime = nextTime;
    setCurrentTime(nextTime);
    setRemainingPercent(
      video.duration > 0
        ? Math.max(
            0,
            Math.min(100, ((video.duration - nextTime) / video.duration) * 100),
          )
        : 100,
    );
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    setCurrentTime(video.currentTime);
    if (video.duration > 0) {
      const remaining = Math.max(
        0,
        Math.min(
          100,
          ((video.duration - video.currentTime) / video.duration) * 100,
        ),
      );
      setRemainingPercent(remaining);
    }
  };

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;
    setDuration(video.duration || 0);
    setRemainingPercent(100);
  };

  const handleToggleAspect = () => {
    setAspectMode((prev) => (prev === "9:16" ? "16:9" : "9:16"));
  };

  if (!isOpen) return null;

  const isPortrait = aspectMode === "9:16";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || "Exercise Form Video"}
      className="fixed inset-0 z-50 flex flex-col bg-black"
    >
      {/* Thin top red progress bar — shrinks backward from 100% to 0% */}
      <div className="w-full h-1 bg-white/15 shrink-0">
        <div
          className="h-full bg-red-500 transition-[width] duration-200 ease-linear"
          style={{ width: `${remainingPercent}%` }}
        />
      </div>

     
      {/* Top minimal bar */}
      <div className="flex items-center justify-between px-3 py-2 shrink-0">
        <p className="text-sm font-medium text-white truncate pr-3">
          {title || "Form Video"}
        </p>

        <button
          type="button"
          onClick={handleToggleAspect}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1E1E1E] border border-[#2A2A2A] text-xs font-medium text-gray-200 active:scale-95 transition"
          aria-label={`Switch to ${isPortrait ? "16:9" : "9:16"} aspect ratio`}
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

      {/* Center media viewport — edge-to-edge on mobile */}
      <div
        className={`flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden ${
          isPortrait ? "px-1.5 py-1" : "px-0 py-1"
        }`}
      >
        <div
          className={`relative overflow-hidden bg-[#121212] ${
            isPortrait
              ? "w-full h-full sm:w-auto sm:aspect-[9/16] rounded-xl border border-[#2A2A2A]"
              : "w-full max-w-4xl aspect-video max-h-full rounded-none sm:rounded-xl border-y sm:border border-[#2A2A2A]"
          }`}
        >
          {videoType === "youtube" ? (
            youtubeId ? (
              <div
                ref={ytContainerRef}
                className="absolute inset-0 w-full h-full"
              />
            ) : (
              <div className="absolute inset-0 w-full h-full flex items-center justify-center p-6 text-center text-sm text-[#9CA3AF]">
                Invalid YouTube video URL.
              </div>
            )
          ) : (
            <div
              onClick={handleTogglePlay}
              className="absolute inset-0 w-full h-full cursor-pointer select-none"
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

      {/* Compact playback controls */}
      <div className="px-3 pt-2 pb-1 flex flex-col items-center gap-1 shrink-0">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => handleSkip(-5)}
            className="flex flex-col items-center text-gray-300 hover:text-white active:scale-95 transition"
            aria-label="Skip back 5 seconds"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="text-[10px] text-[#9CA3AF]">-5s</span>
          </button>

          <button
            type="button"
            onClick={handleTogglePlay}
            className="w-10 h-10 rounded-full bg-[#1E1E1E] border border-[#2A2A2A] flex items-center justify-center text-white active:scale-95 transition"
            aria-label={isPlaying ? "Pause video" : "Play video"}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4 ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => handleSkip(5)}
            className="flex flex-col items-center text-gray-300 hover:text-white active:scale-95 transition"
            aria-label="Skip forward 5 seconds"
          >
            <RotateCw className="w-4 h-4" />
            <span className="text-[10px] text-[#9CA3AF]">+5s</span>
          </button>
        </div>

        <span className="text-[11px] font-mono text-[#9CA3AF]">
          {formatTime(Math.max(0, duration - currentTime))} left /{" "}
          {formatTime(duration)}
        </span>
      </div>

      {/* Compact bottom Back button */}
      <div className="px-3 pt-1.5 pb-3 shrink-0">
        <button
          type="button"
          onClick={closeVideoPopup}
          className="w-full max-w-md mx-auto flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#1E1E1E] border border-[#2A2A2A] text-sm font-semibold text-white active:scale-[0.99] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
      </div>
    </div>
  );
}
