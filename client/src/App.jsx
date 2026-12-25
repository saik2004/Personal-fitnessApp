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
import WeightLog from './pages/WeightLog';
import Cardio from './pages/Cardio';
import History from './pages/History';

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
          <Route path="/weight" element={<WeightLog />} />
          <Route path="/cardio" element={<Cardio />} />
          <Route path="/history" element={<History />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        <BottomNav />
        <VideoPopup />
        <RestTimer />
      </div>
    </BrowserRouter>
  );
}
