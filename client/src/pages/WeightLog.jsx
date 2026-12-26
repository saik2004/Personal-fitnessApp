import { useState, useEffect, useRef, useCallback } from 'react';
import { Scale, BarChart2 } from 'lucide-react';
import api from '../api/axios';
import AppLoader from '../components/AppLoader';
import WeightLogView from '../components/weight/WeightLogView';
import WeightStatsView from '../components/weight/WeightStatsView';

const extractGoal = (resData) => {
  if (!resData || typeof resData !== 'object') return null;
  if ('goal' in resData) return resData.goal ?? null;
  if ('data' in resData) return resData.data ?? null;
  return resData.targetWeightKg != null ? resData : null;
};

export default function WeightLog() {
  const [activeTab, setActiveTab] = useState('log');
  const [logs, setLogs] = useState([]);
  const [goal, setGoal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const touchStartRef = useRef({ x: 0, y: 0, active: false });

  const fetchWeightData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/weight');
      const payload = res.data;

      if (Array.isArray(payload)) {
        setLogs(payload);
        try {
          const goalRes = await api.get('/weight/goal');
          setGoal(extractGoal(goalRes.data));
        } catch {
          setGoal(null);
        }
      } else {
        setLogs(payload?.logs || payload?.data || []);
        if (payload?.goal !== undefined) {
          setGoal(payload.goal);
        } else {
          try {
            const goalRes = await api.get('/weight/goal');
            setGoal(extractGoal(goalRes.data));
          } catch {
            setGoal(null);
          }
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load weight logs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWeightData();
  }, [fetchWeightData]);

  const handleSaveWeight = async (body) => {
    setSaving(true);
    setError('');
    try {
      const res = await api.post('/weight', body);
      const created = res.data?.log || res.data?.data || res.data;
      setLogs((prev) => {
        const filtered = prev.filter(
          (l) => l._id !== created._id && l.date !== created.date
        );
        return [created, ...filtered];
      });
      if (res.data && 'goal' in res.data && res.data.goal) {
        setGoal(res.data.goal);
      }
      return true;
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save weight.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateWeight = async (id, body) => {
    setSaving(true);
    setError('');
    try {
      const res = await api.put(`/weight/${id}`, body);
      const updated = res.data?.log || res.data?.data || res.data;
      setLogs((prev) => prev.map((l) => (l._id === id ? updated : l)));
      if (res.data && 'goal' in res.data && res.data.goal) {
        setGoal(res.data.goal);
      }
      return true;
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update weight.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteWeight = async (id) => {
    setSaving(true);
    setError('');
    try {
      await api.delete(`/weight/${id}`);
      setLogs((prev) => prev.filter((l) => l._id !== id));
      return true;
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete weight.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveGoal = async (body) => {
    setSaving(true);
    setError('');
    try {
      let res;
      try {
        res = await api.put('/weight/goal', body);
      } catch (putErr) {
        if (putErr.response?.status === 404 || putErr.response?.status === 405) {
          res = await api.post('/weight/goal', body);
        } else {
          throw putErr;
        }
      }
      const savedGoal = extractGoal(res.data);
      setGoal(savedGoal);
      return true;
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save weight goal.');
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
          <h1 className="text-xl font-bold tracking-tight">Weight Log</h1>
          <p className="text-xs text-[#9CA3AF]">Daily weigh-ins &amp; trends</p>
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
            <Scale className="w-3.5 h-3.5" />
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
        <WeightLogView
          logs={logs}
          goal={goal}
          onSaveWeight={handleSaveWeight}
          onUpdateWeight={handleUpdateWeight}
          onDeleteWeight={handleDeleteWeight}
          saving={saving}
        />
      ) : (
        <WeightStatsView
          logs={logs}
          goal={goal}
          onSaveGoal={handleSaveGoal}
          saving={saving}
        />
      )}
    </div>
  );
}
