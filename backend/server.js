const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const { SerialPort, ReadlineParser } = require('serialport');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const PDFDocument = require('pdfkit');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "DELETE", "PUT"]
  }
});

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/muscle_monitor';

mongoose.connect(MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// Sensor Data Schema
const sensorDataSchema = new mongoose.Schema({
  muscleGroup: { type: String, required: true },
  strain: { type: Number, required: true },
  pressure: { type: Number, required: true },
  resistance: { type: Number, required: true },
  resistanceChange: { type: Number, required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Session' },
  timestamp: { type: Date, default: Date.now }
});

const SensorData = mongoose.model('SensorData', sensorDataSchema);

// User Schema
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

// Hash password before saving
userSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model('User', userSchema);

// Session Schema
const sessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  muscleGroup: { type: String, required: true },
  name: { type: String },
  startTime: { type: Date, default: Date.now },
  endTime: { type: Date },
  isActive: { type: Boolean, default: true },
  readings: [{
    strain: Number,
    pressure: Number,
    resistance: Number,
    resistanceChange: Number,
    timestamp: { type: Date, default: Date.now }
  }],
  stats: {
    minStrain: Number,
    maxStrain: Number,
    avgStrain: Number,
    minPressure: Number,
    maxPressure: Number,
    avgPressure: Number,
    totalReadings: { type: Number, default: 0 },
    duration: Number
  }
});

// Generate session name
sessionSchema.pre('save', function() {
  if (!this.name && this.isNew) {
    const date = new Date(this.startTime || Date.now());
    const options = { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true };
    this.name = `Session on ${date.toLocaleDateString('en-US', options)}`;
  }
});

const Session = mongoose.model('Session', sessionSchema);

// JWT Authentication Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }
  
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Serial Port Configuration
let serialPort = null;
const SERIAL_PORT = 'COM7';
const BAUD_RATE = parseInt(process.env.BAUD_RATE) || 115200;

// User-selected muscle group (set via API, used for incoming sensor data)
let currentMuscleGroup = 'upper_lats';
// Track current active session for automatic reading storage
let currentActiveSessionId = null;

// Try to connect to serial port
function initSerialPort() {
  try {
    serialPort = new SerialPort({ 
      path: SERIAL_PORT, 
      baudRate: BAUD_RATE 
    });
    
    const parser = serialPort.pipe(new ReadlineParser({ delimiter: '\r\n' }));
    
    parser.on('data', async (data) => {
      try {
        // Trim any extra whitespace/carriage returns
        const cleanData = data.toString().trim();
        console.log('Received from ESP32:', cleanData);
        const sensorReading = JSON.parse(cleanData);
        
        // Only process and display data when there's an active session
        if (!currentActiveSessionId) {
          console.log('No active session - data not recorded or displayed');
          return;
        }
        
        // Use user-selected muscle group instead of ESP32 data
        const newData = new SensorData({
          muscleGroup: currentMuscleGroup,
          strain: sensorReading.strain,
          pressure: sensorReading.pressure,
          resistance: sensorReading.resistance,
          resistanceChange: sensorReading.resistanceChange,
          sessionId: currentActiveSessionId
        });
        
        await newData.save();
        io.emit('sensorData', newData);
        
        // Add reading to active session
        try {
          const session = await Session.findById(currentActiveSessionId);
          if (session && session.isActive) {
            session.readings.push({
              strain: sensorReading.strain,
              pressure: sensorReading.pressure,
              resistance: sensorReading.resistance,
              resistanceChange: sensorReading.resistanceChange,
              timestamp: new Date()
            });
            
            // Update stats
            const strains = session.readings.map(r => r.strain).filter(s => s !== undefined);
            const pressures = session.readings.map(r => r.pressure).filter(p => p !== undefined);
            
            if (strains.length > 0 && pressures.length > 0) {
              session.stats = {
                minStrain: Math.min(...strains),
                maxStrain: Math.max(...strains),
                avgStrain: strains.reduce((a, b) => a + b, 0) / strains.length,
                minPressure: Math.min(...pressures),
                maxPressure: Math.max(...pressures),
                avgPressure: pressures.reduce((a, b) => a + b, 0) / pressures.length,
                totalReadings: session.readings.length,
                duration: (new Date() - session.startTime) / 1000
              };
            }
            
            await session.save();
            console.log('Reading added to session:', currentActiveSessionId);
          }
        } catch (sessionErr) {
          console.log('Error adding reading to session:', sessionErr.message);
        }
      } catch (parseError) {
        console.log('Serial data parse error:', parseError.message);
      }
    });

    serialPort.on('error', (err) => {
      console.log('Serial port error:', err.message);
      serialPort = null;
    });

    console.log(`Serial port ${SERIAL_PORT} opened at ${BAUD_RATE} baud`);
  } catch (err) {
    console.log('Could not open serial port:', err.message);
    console.log('Running without serial port - use test data generation');
  }
}

// Initialize serial port (won't crash if unavailable)
initSerialPort();

// ============================================
// AUTHENTICATION ROUTES
// ============================================

// Signup
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }
    
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }
    
    const user = new User({ name, email, password });
    await user.save();
    
    const token = jwt.sign(
      { userId: user._id, email: user.email, name: user.name },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    
    res.status(201).json({
      message: 'Account created successfully',
      token,
      user: { id: user._id, name: user.name, email: user.email }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    const token = jwt.sign(
      { userId: user._id, email: user.email, name: user.name },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    
    res.json({
      message: 'Login successful',
      token,
      user: { id: user._id, name: user.name, email: user.email }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Verify token and get user
app.get('/api/auth/verify', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ user: { id: user._id, name: user.name, email: user.email } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// SESSION MANAGEMENT ROUTES
// ============================================

// Create new session
app.post('/api/sessions', authenticateToken, async (req, res) => {
  try {
    const { muscleGroup } = req.body;
    
    // Close any active sessions for this user
    await Session.updateMany(
      { userId: req.user.userId, isActive: true },
      { $set: { isActive: false, endTime: new Date() } }
    );
    
    const session = new Session({
      userId: req.user.userId,
      muscleGroup: muscleGroup || 'general'
    });
    
    await session.save();
    
    // Set this as the current active session for ESP32 data
    currentActiveSessionId = session._id;
    console.log('Active session set:', currentActiveSessionId);
    
    res.status(201).json({ message: 'Session started', session });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all sessions for user
app.get('/api/sessions', authenticateToken, async (req, res) => {
  try {
    const sessions = await Session.find({ userId: req.user.userId })
      .sort({ startTime: -1 });
    res.json(sessions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get active session
app.get('/api/sessions/active', authenticateToken, async (req, res) => {
  try {
    const session = await Session.findOne({ userId: req.user.userId, isActive: true });
    res.json(session);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single session
app.get('/api/sessions/:id', authenticateToken, async (req, res) => {
  try {
    const session = await Session.findOne({ _id: req.params.id, userId: req.user.userId });
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    res.json(session);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add reading to active session
app.post('/api/sessions/reading', authenticateToken, async (req, res) => {
  try {
    const { strain, pressure, resistance, resistanceChange } = req.body;
    
    const session = await Session.findOne({ userId: req.user.userId, isActive: true });
    if (!session) {
      return res.status(404).json({ error: 'No active session found' });
    }
    
    session.readings.push({ strain, pressure, resistance, resistanceChange });
    
    // Update stats
    const strains = session.readings.map(r => r.strain);
    const pressures = session.readings.map(r => r.pressure);
    
    session.stats = {
      minStrain: Math.min(...strains),
      maxStrain: Math.max(...strains),
      avgStrain: strains.reduce((a, b) => a + b, 0) / strains.length,
      minPressure: Math.min(...pressures),
      maxPressure: Math.max(...pressures),
      avgPressure: pressures.reduce((a, b) => a + b, 0) / pressures.length,
      totalReadings: session.readings.length,
      duration: (new Date() - session.startTime) / 1000 // seconds
    };
    
    await session.save();
    res.json({ message: 'Reading added', stats: session.stats });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// End session
app.put('/api/sessions/:id/end', authenticateToken, async (req, res) => {
  try {
    const session = await Session.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      { $set: { isActive: false, endTime: new Date() } },
      { new: true }
    );
    
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    
    // Clear active session if this was the active one
    if (currentActiveSessionId && currentActiveSessionId.toString() === req.params.id) {
      currentActiveSessionId = null;
      console.log('Active session cleared');
    }
    
    res.json({ message: 'Session ended', session });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Download session as PDF
app.get('/api/sessions/:id/download', authenticateToken, async (req, res) => {
  try {
    const session = await Session.findOne({ _id: req.params.id, userId: req.user.userId });
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    
    const user = await User.findById(req.user.userId).select('-password');
    
    // Generate meaningful filename with date/time
    const sessionDate = new Date(session.startTime);
    const filename = `Session_${sessionDate.getFullYear()}-${String(sessionDate.getMonth()+1).padStart(2,'0')}-${String(sessionDate.getDate()).padStart(2,'0')}_${String(sessionDate.getHours()).padStart(2,'0')}-${String(sessionDate.getMinutes()).padStart(2,'0')}.pdf`;
    
    // Create PDF
    const doc = new PDFDocument({ margin: 50 });
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    
    doc.pipe(res);
    
    // Header
    doc.fontSize(20).fillColor('#4A90D9').text('Piezoresistive Pressure Measurement', { align: 'center' });
    doc.fontSize(12).fillColor('#666').text('Just the 6 of Us - SIH 2025', { align: 'center' });
    doc.moveDown(2);
    
    // Session Info
    doc.fontSize(16).fillColor('#333').text('Session Report', { underline: true });
    doc.moveDown();
    
    doc.fontSize(11).fillColor('#333');
    doc.text(`Session Name: ${session.name}`);
    doc.text(`Muscle Group: ${session.muscleGroup}`);
    doc.text(`Date: ${new Date(session.startTime).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`);
    doc.text(`Start Time: ${new Date(session.startTime).toLocaleTimeString('en-US')}`);
    if (session.endTime) {
      doc.text(`End Time: ${new Date(session.endTime).toLocaleTimeString('en-US')}`);
    }
    doc.text(`Duration: ${session.stats?.duration ? (session.stats.duration / 60).toFixed(2) + ' minutes' : 'N/A'}`);
    doc.moveDown();
    
    // User Info
    doc.fontSize(14).text('User Information', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(11);
    doc.text(`Name: ${user.name}`);
    doc.text(`Email: ${user.email}`);
    doc.moveDown();
    
    // Statistics
    doc.fontSize(14).text('Session Statistics', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(11);
    doc.text(`Total Readings: ${session.stats?.totalReadings || 0}`);
    doc.text(`Min Strain: ${session.stats?.minStrain?.toFixed(2) || 'N/A'}%`);
    doc.text(`Max Strain: ${session.stats?.maxStrain?.toFixed(2) || 'N/A'}%`);
    doc.text(`Avg Strain: ${session.stats?.avgStrain?.toFixed(2) || 'N/A'}%`);
    doc.text(`Min Pressure: ${session.stats?.minPressure?.toFixed(2) || 'N/A'}%`);
    doc.text(`Max Pressure: ${session.stats?.maxPressure?.toFixed(2) || 'N/A'}%`);
    doc.text(`Avg Pressure: ${session.stats?.avgPressure?.toFixed(2) || 'N/A'}%`);
    doc.moveDown();
    
    // Readings Table
    if (session.readings.length > 0) {
      doc.fontSize(14).text('Recorded Readings', { underline: true });
      doc.moveDown(0.5);
      
      // Table header
      doc.fontSize(9);
      const tableTop = doc.y;
      doc.text('#', 50, tableTop);
      doc.text('Time', 80, tableTop);
      doc.text('Strain (%)', 170, tableTop);
      doc.text('Pressure (%)', 250, tableTop);
      doc.text('Resistance (Ohm)', 340, tableTop);
      doc.text('dR (Ohm)', 460, tableTop);
      doc.moveDown();
      
      // Draw line
      doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
      doc.moveDown(0.3);
      
      // Table rows (limit to first 50 for PDF size)
      const displayReadings = session.readings.slice(0, 50);
      displayReadings.forEach((reading, index) => {
        if (doc.y > 700) {
          doc.addPage();
        }
        const y = doc.y;
        doc.text(index + 1, 50, y);
        doc.text(new Date(reading.timestamp).toLocaleTimeString('en-US'), 80, y);
        doc.text(reading.strain?.toFixed(2) || '-', 170, y);
        doc.text(reading.pressure?.toFixed(2) || '-', 250, y);
        doc.text(reading.resistance?.toFixed(2) || '-', 340, y);
        doc.text(reading.resistanceChange?.toFixed(2) || '-', 460, y);
        doc.moveDown(0.5);
      });
      
      if (session.readings.length > 50) {
        doc.moveDown();
        doc.text(`... and ${session.readings.length - 50} more readings`, { align: 'center' });
      }
    }
    
    // Footer
    doc.moveDown(2);
    doc.fontSize(9).fillColor('#888').text('Generated by Piezoresistive Pressure Measurement System', { align: 'center' });
    doc.text('Powered by Just the 6 of Us - SIH 2025', { align: 'center' });
    
    doc.end();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// SENSOR DATA ROUTES (Updated for auth)
// ============================================

// Set current muscle group (called from frontend when user selects a muscle)
app.post('/api/muscle-group', (req, res) => {
  const { muscleGroup } = req.body;
  if (!muscleGroup) {
    return res.status(400).json({ error: 'Muscle group is required' });
  }
  currentMuscleGroup = muscleGroup;
  console.log('Muscle group set to:', currentMuscleGroup);
  res.json({ message: 'Muscle group updated', muscleGroup: currentMuscleGroup });
});

// Get current muscle group
app.get('/api/muscle-group', (req, res) => {
  res.json({ muscleGroup: currentMuscleGroup });
});

// Get all sensor data for a specific muscle group
app.get('/api/sensor-data/:muscleGroup', async (req, res) => {
  try {
    const data = await SensorData.find({ muscleGroup: req.params.muscleGroup })
      .sort({ timestamp: -1 })
      .limit(100);
    res.json(data.reverse());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get latest sensor data
app.get('/api/sensor-data/latest/:muscleGroup', async (req, res) => {
  try {
    const data = await SensorData.findOne({ muscleGroup: req.params.muscleGroup })
      .sort({ timestamp: -1 });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Post test data (for development without ESP32)
// COMMENTED OUT: Application now relies solely on actual ESP32 sensor data
// app.post('/api/test-data', async (req, res) => {
//   try {
//     const { muscleGroup, strain, pressure, resistance, resistanceChange } = req.body;
//     
//     const newData = new SensorData({
//       muscleGroup,
//       strain,
//       pressure,
//       resistance,
//       resistanceChange
//     });
//     
//     await newData.save();
//     io.emit('sensorData', newData);
//     res.json(newData);
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }
// });

// Get statistics for a muscle group
app.get('/api/stats/:muscleGroup', async (req, res) => {
  try {
    const stats = await SensorData.aggregate([
      { $match: { muscleGroup: req.params.muscleGroup } },
      {
        $group: {
          _id: null,
          minStrain: { $min: '$strain' },
          maxStrain: { $max: '$strain' },
          avgStrain: { $avg: '$strain' },
          minResistanceChange: { $min: '$resistanceChange' },
          maxResistanceChange: { $max: '$resistanceChange' },
          avgResistanceChange: { $avg: '$resistanceChange' }
        }
      }
    ]);
    res.json(stats[0] || { minStrain: 0, maxStrain: 0, avgStrain: 0 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Clear data for a muscle group
app.delete('/api/sensor-data/:muscleGroup', async (req, res) => {
  try {
    await SensorData.deleteMany({ muscleGroup: req.params.muscleGroup });
    res.json({ message: 'Data cleared successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Socket.io connection
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
