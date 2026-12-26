require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const exerciseRoutes = require('./routes/exerciseRoutes');
const splitRoutes = require('./routes/splitRoutes');
const workoutRoutes = require('./routes/workoutRoutes');
const weightRoutes = require('./routes/weightRoutes');
const cardioRoutes = require('./routes/cardioRoutes');
const journeyRoutes = require('./routes/journeyRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

connectDB();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Personal Fitness PWA API is running',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/exercises', exerciseRoutes);
app.use('/api/splits', splitRoutes);
app.use('/api/workouts', workoutRoutes);
app.use('/api/weight', weightRoutes);
app.use('/api/cardio', cardioRoutes);
app.use('/api/journey', journeyRoutes);

app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
