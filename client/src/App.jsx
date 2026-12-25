import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import SplashLoader from './components/SplashLoader';
import BottomNav from './components/BottomNav';
import VideoPopup from './components/VideoPopup';
import RestTimer from './components/RestTimer';
import Home from './pages/Home';
import ExerciseLibrary from './pages/ExerciseLibrary';
import SplitTemplates from './pages/SplitTemplates';
import ActiveWorkout from './pages/ActiveWorkout';

function ComingSoon({ title, phase }) {
  return (
    <div className="min-h-screen bg-[#121212] text-white flex flex-col items-center justify-center px-6 pb-24 text-center">
      <div className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-6 max-w-sm w-full">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-[#007BFF]">
          {phase}
        </span>
        <h1 className="text-xl font-bold mt-1">{title}</h1>
        <p className="text-sm text-[#9CA3AF] mt-2">
          This screen is scheduled in an upcoming build phase.
        </p>
      </div>
    </div>
  );
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 900);
    return () => clearTimeout(timer);
  }, []);

  if (showSplash) {
    return <SplashLoader />;
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#121212] text-white">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/exercises" element={<ExerciseLibrary />} />
          <Route path="/splits" element={<SplitTemplates />} />
          <Route path="/workout" element={<Navigate to="/workout/today" replace />} />
          <Route path="/workout/today" element={<ActiveWorkout />} />
          <Route path="/workout/:dayId" element={<ActiveWorkout />} />
          <Route
            path="/weight"
            element={<ComingSoon title="Weight Log" phase="Phase 5" />}
          />
          <Route
            path="/cardio"
            element={<ComingSoon title="Cardio Log" phase="Phase 5" />}
          />
          <Route
            path="/history"
            element={<ComingSoon title="Workouts History" phase="Phase 6" />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        <BottomNav />
        <VideoPopup />
        <RestTimer />
      </div>
    </BrowserRouter>
  );
}
