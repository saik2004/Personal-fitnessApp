import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import {
  X,
  Upload,
  Video,
  Ban,
  Clock,
  Loader2,
  Film,
  Dumbbell,
} from 'lucide-react';
import api from '../../api/axios';
import { MUSCLE_COLORS } from '../../config/muscleColors';

const MUSCLE_GROUPS = ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core'];

const VIDEO_SOURCES = [
  { id: 'none', label: 'None', icon: Ban },
  { id: 'cloudinary', label: 'Upload', icon: Upload },
  { id: 'youtube', label: 'YouTube', icon: Video },
];

const MAX_VIDEO_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB limit
const VIDEO_UPLOAD_TIMEOUT_MS = 300000; // 5 minutes for large video uploads

function formatSecondsPreview(val) {
  const secs = Number(val);
  if (!secs || secs <= 0 || Number.isNaN(secs)) return null;
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

export default function ExerciseModal({ isOpen, onClose, exercise, onSaved }) {
  const isEditing = Boolean(exercise?._id);

  const [name, setName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState('Chest');
  const [videoType, setVideoType] = useState('none');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoFile, setVideoFile] = useState(null);
  const [defaultRestSeconds, setDefaultRestSeconds] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');

  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    if (exercise) {
      setName(exercise.name || '');
      setMuscleGroup(exercise.muscleGroup || 'Chest');
      setVideoType(exercise.videoType || 'none');
      setVideoUrl(exercise.videoUrl || '');
      setVideoFile(null);
      setDefaultRestSeconds(
        exercise.defaultRestSeconds !== null &&
          exercise.defaultRestSeconds !== undefined
          ? String(exercise.defaultRestSeconds)
          : ''
      );
    } else {
      setName('');
      setMuscleGroup('Chest');
      setVideoType('none');
      setVideoUrl('');
      setVideoFile(null);
      setDefaultRestSeconds('');
    }
    setUploadProgress(0);
    setError('');
  }, [isOpen, exercise]);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      setError('Please select a valid video file.');
      return;
    }
    if (file.size > MAX_VIDEO_SIZE_BYTES) {
      setError('Video file is too large. Maximum allowed size is 100MB.');
      return;
    }
    setError('');
    setVideoFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Exercise name is required.');
      return;
    }

    if (videoType === 'youtube' && !videoUrl.trim()) {
      setError('Please paste a YouTube URL or switch video source to None.');
      return;
    }

    if (videoType === 'cloudinary' && !videoFile && !exercise?.videoUrl) {
      setError('Please choose a video file to upload.');
      return;
    }

    const parsedRest =
      defaultRestSeconds.trim() === '' ? null : Number(defaultRestSeconds);
    if (parsedRest !== null && (Number.isNaN(parsedRest) || parsedRest < 0)) {
      setError('Default rest seconds must be a valid positive number.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    setUploadProgress(0);

    try {
      let finalVideoUrl = '';
      let finalVideoPublicId = null;

      if (videoType === 'cloudinary' && videoFile) {
        // 1. Request a short-lived signed upload payload from our backend
        const sigResponse = await api.get('/exercises/cloudinary-signature');
        const sigData = sigResponse.data?.data ?? sigResponse.data;
        const { signature, timestamp, folder, cloudName, apiKey } = sigData || {};

        if (!signature || !timestamp || !cloudName || !apiKey) {
          throw new Error('Could not initialize Cloudinary upload signature.');
        }

        // 2. Upload the video file directly from browser -> Cloudinary
        const cloudFormData = new FormData();
        cloudFormData.append('file', videoFile);
        cloudFormData.append('api_key', apiKey);
        cloudFormData.append('timestamp', String(timestamp));
        cloudFormData.append('signature', signature);
        cloudFormData.append('folder', folder);

        const cloudResponse = await axios.post(
          `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`,
          cloudFormData,
          {
            timeout: VIDEO_UPLOAD_TIMEOUT_MS,
            onUploadProgress: (progressEvent) => {
              if (progressEvent.total) {
                const pct = Math.round(
                  (progressEvent.loaded * 100) / progressEvent.total
                );
                setUploadProgress(pct);
              }
            },
          }
        );

        finalVideoUrl = cloudResponse.data?.secure_url || '';
        finalVideoPublicId = cloudResponse.data?.public_id || null;

        if (!finalVideoUrl) {
          throw new Error('Cloudinary did not return a video URL.');
        }
      } else if (videoType === 'youtube') {
        finalVideoUrl = videoUrl.trim();
        finalVideoPublicId = null;
      } else if (videoType === 'cloudinary') {
        finalVideoUrl = exercise?.videoUrl || '';
        finalVideoPublicId = exercise?.videoPublicId || null;
      } else {
        finalVideoUrl = '';
        finalVideoPublicId = null;
      }

      // 3. Send only lightweight JSON metadata to our backend API
      const payload = {
        name: trimmedName,
        muscleGroup,
        videoType,
        videoUrl: finalVideoUrl,
        videoPublicId: finalVideoPublicId,
        defaultRestSeconds: parsedRest,
      };

      const response = isEditing
        ? await api.put(`/exercises/${exercise._id}`, payload)
        : await api.post('/exercises', payload);

      const savedExercise = response.data?.data ?? response.data;
      onSaved(savedExercise, isEditing);
      onClose();
    } catch (err) {
      const msg =
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.data?.message ||
        err.data?.error ||
        err.message ||
        'Failed to save exercise. Please try again.';
      setError(msg);
    } finally {
      setIsSubmitting(false);
      setUploadProgress(0);
    }
  };

  const restPreview = formatSecondsPreview(defaultRestSeconds);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#060608]/80 backdrop-blur-md p-0 sm:p-4"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        className="relative flex w-full max-w-md max-h-[90vh] flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen shadow-[0_24px_64px_rgba(0,0,0,0.85)] pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent Telemetry Rail */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px]"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, var(--pxs-accent) 50%, transparent 100%)',
            boxShadow: '0 0 14px rgba(var(--pxs-accent-rgb), 0.6)',
          }}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(rgba(255,255,255,0.045)_1px,transparent_1px)] [background-size:14px_14px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div
          className="pointer-events-none absolute -top-12 -left-10 h-32 w-32 rounded-full opacity-[0.18] blur-3xl"
          style={{ backgroundColor: 'var(--pxs-accent)' }}
        />

        {/* Header */}
        <div className="relative z-[1] flex items-center justify-between gap-3 px-5 py-4 border-b border-[#252833] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pxs-accent/15 border border-pxs-accent/35 pxs-sheen text-pxs-accent">
              <Dumbbell className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-pxs-accent">
                {isEditing ? 'Update Entry' : 'New Entry'}
              </p>
              <h2 className="text-base font-bold tracking-tight text-white leading-tight">
                {isEditing ? 'Edit Exercise' : 'Add Exercise'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1E2028] hover:bg-[#242732] border border-[#2C303D] hover:border-[#3A3F50] pxs-sheen text-[#9CA3AF] hover:text-white active:scale-[0.98] transition disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="relative z-[1] flex-1 overflow-y-auto no-scrollbar p-5 space-y-5"
        >
          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-[#EF4444] text-xs">
              {error}
            </div>
          )}

          {/* Exercise Name */}
          <div>
            <label
              htmlFor="exercise-name"
              className="block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9CA3AF] mb-2"
            >
              Exercise Name
            </label>
            <input
              id="exercise-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Incline Dumbbell Press"
              disabled={isSubmitting}
              className="min-h-[44px] w-full px-3.5 py-2.5 rounded-xl bg-[#0F1015] border border-[#262934] text-sm text-white placeholder-[#6B7280] focus:outline-none focus:border-pxs-accent transition"
              autoFocus
            />
          </div>

          {/* Muscle Group Selector */}
          <div>
            <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9CA3AF] mb-2">
              Muscle Group
            </label>
            <div className="grid grid-cols-3 gap-2">
              {MUSCLE_GROUPS.map((group) => {
                const isSelected = muscleGroup === group;
                const color = MUSCLE_COLORS?.[group] || 'var(--pxs-accent)';
                return (
                  <button
                    key={group}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setMuscleGroup(group)}
                    className={`flex min-h-[44px] items-center justify-center gap-2 px-3 rounded-xl border text-xs font-semibold active:scale-[0.97] transition ${
                      isSelected
                        ? 'bg-pxs-accent/15 border-pxs-accent/50 text-white shadow-[0_0_14px_rgba(var(--pxs-accent-rgb),0.14)]'
                        : 'bg-[#1E2028] border-[#2C303D] text-[#9CA3AF] hover:border-[#3A3F50] hover:text-white'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: color }}
                    />
                    <span>{group}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Video Source Toggle */}
          <div>
            <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9CA3AF] mb-2">
              Form Video Source
            </label>
            <div className="grid grid-cols-3 gap-1.5 bg-[#0F1015] p-1 rounded-xl border border-[#252833]">
              {VIDEO_SOURCES.map(({ id, label, icon: Icon }) => {
                const active = videoType === id;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setVideoType(id);
                      setError('');
                    }}
                    className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold active:scale-[0.97] transition ${
                      active
                        ? 'bg-pxs-accent text-white shadow-[0_4px_12px_rgba(var(--pxs-accent-rgb),0.28)]'
                        : 'text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Cloudinary File Upload */}
            {videoType === 'cloudinary' && (
              <div className="mt-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/*"
                  onChange={handleFileChange}
                  disabled={isSubmitting}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full flex flex-col items-center justify-center gap-1.5 px-4 py-4 rounded-xl bg-[#0F1015] border border-dashed border-[#2E3240] hover:border-pxs-accent/55 hover:bg-pxs-accent/[0.05] active:scale-[0.99] transition text-center"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-pxs-accent/14 border border-pxs-accent/30 text-pxs-accent mb-0.5">
                    <Film className="w-5 h-5" />
                  </div>
                  <span className="max-w-full truncate text-xs font-semibold text-white">
                    {videoFile
                      ? videoFile.name
                      : isEditing &&
                        exercise?.videoType === 'cloudinary' &&
                        exercise?.videoUrl
                      ? 'Replace existing uploaded video'
                      : 'Tap to select video file'}
                  </span>
                  <span className="font-mono text-[10px] tabular-nums text-[#9CA3AF]">
                    {videoFile
                      ? `${(videoFile.size / (1024 * 1024)).toFixed(1)} MB`
                      : 'MP4, MOV, WebM — uploaded directly to Cloudinary'}
                  </span>
                </button>
              </div>
            )}

            {/* YouTube URL Input */}
            {videoType === 'youtube' && (
              <div className="mt-3">
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=... or youtu.be/..."
                  disabled={isSubmitting}
                  className="min-h-[44px] w-full px-3.5 py-2.5 rounded-xl bg-[#0F1015] border border-[#262934] text-sm text-white placeholder-[#6B7280] focus:outline-none focus:border-pxs-accent transition"
                />
              </div>
            )}
          </div>

          {/* Optional Default Rest Seconds */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="default-rest"
                className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9CA3AF]"
              >
                <Clock className="w-3.5 h-3.5 text-[#6B7280]" />
                <span>Default Rest (sec, optional)</span>
              </label>
              {restPreview && (
                <span className="rounded-md bg-pxs-accent/14 border border-pxs-accent/35 px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-pxs-accent">
                  {restPreview}
                </span>
              )}
            </div>
            <input
              id="default-rest"
              type="number"
              inputMode="numeric"
              min="0"
              step="5"
              value={defaultRestSeconds}
              onChange={(e) => setDefaultRestSeconds(e.target.value)}
              placeholder="e.g., 120"
              disabled={isSubmitting}
              className="min-h-[44px] w-full px-3.5 py-2.5 rounded-xl bg-[#0F1015] border border-[#262934] font-mono text-sm font-semibold tabular-nums text-white placeholder-[#6B7280] focus:outline-none focus:border-pxs-accent transition"
            />
          </div>

          {/* Upload Loading Indicator */}
          {isSubmitting && videoType === 'cloudinary' && videoFile && (
            <div className="p-3.5 rounded-xl bg-[#0F1015] border border-[#252833] space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 font-medium text-white">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-pxs-accent" />
                  {uploadProgress < 100
                    ? 'Uploading video...'
                    : 'Saving to library...'}
                </span>
                <span className="font-mono text-[11px] font-semibold tabular-nums text-pxs-accent">
                  {uploadProgress}%
                </span>
              </div>
              <div className="w-full h-1.5 bg-[#1E2028] rounded-full overflow-hidden">
                <div
                  className="h-full bg-pxs-accent rounded-full shadow-[0_0_10px_rgba(var(--pxs-accent-rgb),0.55)] transition-all duration-200"
                  style={{ width: `${Math.max(uploadProgress, 8)}%` }}
                />
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2.5 pt-1 pb-1 sm:pb-0">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="flex-1 min-h-[48px] rounded-xl bg-[#0F1015] hover:bg-[#1E2028] border border-[#282B36] hover:border-[#3A3F50] font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9CA3AF] hover:text-white active:scale-[0.98] transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 min-h-[48px] flex items-center justify-center gap-2 rounded-xl bg-pxs-accent hover:brightness-110 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(var(--pxs-accent-rgb),0.28),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{videoFile ? 'Uploading...' : 'Saving...'}</span>
                </>
              ) : (
                <span>{isEditing ? 'Save Changes' : 'Add Exercise'}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
