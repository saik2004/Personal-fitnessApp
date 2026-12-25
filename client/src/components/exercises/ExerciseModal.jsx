import { useState, useEffect, useRef } from 'react';
import { X, Upload, Video, Ban, Clock, Loader2, Film } from 'lucide-react';
import api from '../../api/axios';
import { MUSCLE_COLORS } from '../../config/muscleColors';

const MUSCLE_GROUPS = ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core'];

const VIDEO_SOURCES = [
  { id: 'none', label: 'None', icon: Ban },
  { id: 'cloudinary', label: 'Upload', icon: Upload },
  { id: 'youtube', label: 'YouTube', icon: Video },
];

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
      let response;

      if (videoType === 'cloudinary' && videoFile) {
        const formData = new FormData();
        formData.append('name', trimmedName);
        formData.append('muscleGroup', muscleGroup);
        formData.append('videoType', 'cloudinary');
        formData.append('video', videoFile);
        if (parsedRest !== null) {
          formData.append('defaultRestSeconds', String(parsedRest));
        }

        const config = {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              const pct = Math.round(
                (progressEvent.loaded * 100) / progressEvent.total
              );
              setUploadProgress(pct);
            }
          },
        };

        response = isEditing
          ? await api.put(`/exercises/${exercise._id}`, formData, config)
          : await api.post('/exercises', formData, config);
      } else {
        const payload = {
          name: trimmedName,
          muscleGroup,
          videoType,
          videoUrl:
            videoType === 'youtube'
              ? videoUrl.trim()
              : videoType === 'cloudinary'
              ? exercise?.videoUrl || ''
              : '',
          defaultRestSeconds: parsedRest,
        };

        response = isEditing
          ? await api.put(`/exercises/${exercise._id}`, payload)
          : await api.post('/exercises', payload);
      }

      const savedExercise = response.data?.data ?? response.data;
      onSaved(savedExercise, isEditing);
      onClose();
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        className="w-full max-w-md bg-[#1E1E1E] border border-[#2A2A2A] rounded-t-2xl sm:rounded-2xl max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2A2A2A] sticky top-0 bg-[#1E1E1E] z-10">
          <h2 className="text-base font-semibold text-white">
            {isEditing ? 'Edit Exercise' : 'Add Exercise'}
          </h2>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-[#2A2A2A] transition-colors disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
              {error}
            </div>
          )}

          {/* Exercise Name */}
          <div>
            <label
              htmlFor="exercise-name"
              className="block text-xs font-medium text-[#9CA3AF] mb-1.5"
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
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#121212] border border-[#2A2A2A] text-sm text-white placeholder-[#9CA3AF]/60 focus:outline-none focus:border-[#007BFF] transition-colors"
              autoFocus
            />
          </div>

          {/* Muscle Group Selector */}
          <div>
            <label className="block text-xs font-medium text-[#9CA3AF] mb-2">
              Muscle Group
            </label>
            <div className="grid grid-cols-3 gap-2">
              {MUSCLE_GROUPS.map((group) => {
                const isSelected = muscleGroup === group;
                const color = MUSCLE_COLORS?.[group] || '#007BFF';
                return (
                  <button
                    key={group}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setMuscleGroup(group)}
                    className={`flex items-center justify-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium transition-all ${
                      isSelected
                        ? 'bg-[#007BFF]/15 border-[#007BFF] text-white'
                        : 'bg-[#121212] border-[#2A2A2A] text-[#9CA3AF] hover:text-white'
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
            <label className="block text-xs font-medium text-[#9CA3AF] mb-2">
              Form Video Source
            </label>
            <div className="grid grid-cols-3 gap-2 bg-[#121212] p-1 rounded-xl border border-[#2A2A2A]">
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
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#007BFF] text-white'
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
                  className="w-full flex flex-col items-center justify-center gap-1.5 px-4 py-4 rounded-xl bg-[#121212] border border-dashed border-[#2A2A2A] hover:border-[#007BFF] transition-colors text-center"
                >
                  <Film className="w-5 h-5 text-[#007BFF]" />
                  <span className="text-xs font-medium text-white">
                    {videoFile
                      ? videoFile.name
                      : isEditing &&
                        exercise?.videoType === 'cloudinary' &&
                        exercise?.videoUrl
                      ? 'Replace existing uploaded video'
                      : 'Tap to select video file'}
                  </span>
                  <span className="text-[11px] text-[#9CA3AF]">
                    {videoFile
                      ? `${(videoFile.size / (1024 * 1024)).toFixed(1)} MB`
                      : 'MP4, MOV, WebM — auto-compressed on Cloudinary'}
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
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#121212] border border-[#2A2A2A] text-sm text-white placeholder-[#9CA3AF]/60 focus:outline-none focus:border-[#007BFF] transition-colors"
                />
              </div>
            )}
          </div>

          {/* Optional Default Rest Seconds */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="default-rest"
                className="flex items-center gap-1.5 text-xs font-medium text-[#9CA3AF]"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Default Rest (seconds, optional)</span>
              </label>
              {restPreview && (
                <span className="text-[11px] font-medium text-[#007BFF]">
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
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#121212] border border-[#2A2A2A] text-sm text-white placeholder-[#9CA3AF]/60 focus:outline-none focus:border-[#007BFF] transition-colors"
            />
          </div>

          {/* Upload Loading Indicator */}
          {isSubmitting && videoType === 'cloudinary' && videoFile && (
            <div className="p-3 rounded-xl bg-[#121212] border border-[#2A2A2A] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-white">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#007BFF]" />
                  {uploadProgress < 100
                    ? 'Uploading video...'
                    : 'Processing on Cloudinary...'}
                </span>
                <span className="text-[#9CA3AF]">{uploadProgress}%</span>
              </div>
              <div className="w-full h-1.5 bg-[#2A2A2A] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#007BFF] transition-all duration-200"
                  style={{ width: `${Math.max(uploadProgress, 8)}%` }}
                />
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl bg-[#121212] border border-[#2A2A2A] text-sm font-medium text-[#9CA3AF] hover:text-white transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#007BFF] hover:bg-[#0069D9] text-sm font-semibold text-white transition-colors disabled:opacity-60"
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
