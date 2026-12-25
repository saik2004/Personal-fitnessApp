import { useState, useEffect, useRef, useCallback } from 'react';
import { Activity, BarChart2 } from 'lucide-react';
import api from '../api/axios';
import AppLoader from '../components/AppLoader';
import CardioLogView from '../components/cardio/CardioLogView';
import CardioStatsView from '../components/cardio/CardioStatsView';

export default function Cardio() {
  const [activeTab, setActiveTab] = useState('log');
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const touchStartRef = useRef({ x: 0, y: 0, active: false });

  const fetchCardioLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/cardio');
      const payload = res.data;
      const list = Array.isArray(payload)
        ? payload
        : payload?.logs || payload?.data || [];
      setLogs(list);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load cardio sessions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCardioLogs();
  }, [fetchCardioLogs]);

  const handleSaveCardio = async (body) => {
    setSaving(true);
    setError('');
    try {
      const res = await api.post('/cardio', body);
      const created = res.data?.log || res.data?.data || res.data;
      setLogs((prev) => [created, ...prev]);
      return true;
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to log cardio.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateCardio = async (id, body) => {
    setSaving(true);
    setError('');
    try {
      const res = await api.put(`/cardio/${id}`, body);
      const updated = res.data?.log || res.data?.data || res.data;
      setLogs((prev) => prev.map((l) => (l._id === id ? updated : l)));
      return true;
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update cardio.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCardio = async (id) => {
    setSaving(true);
    setError('');
    try {
      await api.delete(`/cardio/${id}`);
      setLogs((prev) => prev.filter((l) => l._id !== id));
      return true;
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete cardio.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleTouchStart = (e) => {
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, active: true };
  };

  const handleTouchEnd = (e) => {
    if (!touchStartRef.current.active) return;
    touchStartRef.current.active = false;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;

    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      if (dx < 0) setActiveTab('stats');
      if (dx > 0) setActiveTab('log');
    }
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="min-h-screen bg-[#121212] text-white px-4 pt-5 pb-28 max-w-lg mx-auto"
    >
      {/* Header + Segmented Toggle */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Cardio</h1>
          <p className="text-xs text-[#9CA3AF]">Manual sessions &amp; analytics</p>
        </div>

        <div className="inline-flex rounded-xl bg-[#1E1E1E] border border-[#2A2A2A] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('log')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'log'
                ? 'bg-[#007BFF] text-white'
                : 'text-[#9CA3AF] hover:text-white'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            Log
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('stats')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'stats'
                ? 'bg-[#007BFF] text-white'
                : 'text-[#9CA3AF] hover:text-white'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" />
            Stats
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 flex justify-center">
          <AppLoader />
        </div>
      ) : activeTab === 'log' ? (
        <CardioLogView
          logs={logs}
          onSaveCardio={handleSaveCardio}
          onUpdateCardio={handleUpdateCardio}
          onDeleteCardio={handleDeleteCardio}
          saving={saving}
        />
      ) : (
        <CardioStatsView logs={logs} />
      )}
    </div>
  );
}
