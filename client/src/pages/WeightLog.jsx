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
      className="min-h-dvh bg-[#060608] text-white pb-[calc(7.5rem+env(safe-area-inset-bottom,0px))]"
    >
      {/* Sticky Header + Segmented Toggle */}
      <header className="sticky top-0 z-20 border-b border-[#22252F] bg-[#060608]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3 px-4 py-3.5">
          <div className="min-w-0">
            <h1 className="truncate text-xl font-extrabold tracking-tight text-white leading-tight">
              Weight Log
            </h1>
            <p className="mt-0.5 text-xs text-[#9CA3AF]">
              Daily weigh-ins &amp; trends
            </p>
          </div>

          <div className="inline-flex shrink-0 rounded-xl border border-[#252833] bg-[#0F1015] p-1">
            <button
              type="button"
              onClick={() => setActiveTab('log')}
              className={`flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-xs font-bold tracking-tight transition-all active:scale-95 ${
                activeTab === 'log'
                  ? 'bg-pxs-accent text-white shadow-[0_4px_12px_rgba(var(--pxs-accent-rgb),0.32),inset_0_1px_0_rgba(255,255,255,0.2)]'
                  : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              <Scale className="h-3.5 w-3.5" />
              Log
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('stats')}
              className={`flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-xs font-bold tracking-tight transition-all active:scale-95 ${
                activeTab === 'stats'
                  ? 'bg-pxs-accent text-white shadow-[0_4px_12px_rgba(var(--pxs-accent-rgb),0.32),inset_0_1px_0_rgba(255,255,255,0.2)]'
                  : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              <BarChart2 className="h-3.5 w-3.5" />
              Stats
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="mx-auto max-w-xl px-4 pt-4">
        {error && (
          <div className="mb-4 rounded-2xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-4 py-3 text-xs text-[#FCA5A5]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#262934] bg-[#13141A] py-14">
            <AppLoader />
            <p className="mt-3 font-mono text-[11px] text-[#9CA3AF]">
              Loading weight logs...
            </p>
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
    </div>
  );
}
