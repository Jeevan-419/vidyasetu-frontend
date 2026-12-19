const express = require('express');
const cors = require('cors');
const config = require('./config/env');
const { errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const studentRoutes = require('./routes/studentRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const feeRoutes = require('./routes/feeRoutes');
const teacherRoutes = require('./routes/teacherRoutes');
const weatherRoutes = require('./routes/weatherRoutes');
const ptmRoutes = require('./routes/ptmRoutes');

const app = express();

app.use(
  cors({
    origin: config.clientOrigin === '*' ? true : [config.clientOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true
  })
);
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ success: true, status: 'ok', service: 'vidyasetu-backend' });
});

app.use('/api', authRoutes);
app.use('/api/admins', adminRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/fees', feeRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/ptm', ptmRoutes);

app.use(errorHandler);

module.exports = app;
