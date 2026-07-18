const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();




















const app = express();
const port = process.env.PORT || 5000;

// Enable CORS with support for credentials/headers
app.use(cors({
  origin: '*', // In production, replace with specific domain
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/evaluations', require('./routes/evaluations'));
app.use('/api/faculties', require('./routes/faculties'));
app.use('/api/departments', require('./routes/departments'));
// IMPORTANT: /api/admin/import MUST be registered BEFORE /api/admin
// because Express 5 matches routes top-down and /api/admin would swallow it
app.use('/api/admin/import', require('./routes/import'));
app.use('/api/admin', require('./routes/admin'));

// Fallback test endpoint
app.get('/api', (req, res) => {
    res.json({ message: 'Zamzam University Student Evaluation API is active.' });
});

// Serve frontend built assets in production
app.use(express.static(path.join(__dirname, '../frontend/dist')));

// SPA Catch-all route — Express 5 requires /{*splat} not bare '*'
app.get('/{*splat}', (req, res) => {
  if (req.originalUrl.startsWith('/api')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }
  res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
});

// Start Server
app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});

// Global safety nets to prevent crashes from unhandled async errors
process.on('unhandledRejection', (reason, promise) => {
  console.error('⚠️  Unhandled Promise Rejection:', reason?.message || reason);
});

process.on('uncaughtException', (err) => {
  console.error('⚠️  Uncaught Exception:', err.message);
  // Don't exit — keep the server alive
});

