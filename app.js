const express = require('express');
const dotenv = require('dotenv');
const path = require('path');
const { errorHandler } = require('./utils/errorHandler');
const { corsOptions, apiLimiter, helmet } = require('./middleware/security');

// Load env vars
dotenv.config();

// Initialize app
const app = express();

// Security middleware
app.use(helmet);
app.use(require('cors')(corsOptions));

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting
app.use('/api/', apiLimiter);

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/flipbook', require('./routes/flipbookRoutes'));
app.use('/api/photos', require('./routes/photoRoutes'));
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
  });
});

// Root route
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Squarespace Backend API',
    version: '1.0.0',
  });
});

// Error handler (must be last)
app.use(errorHandler);

module.exports = app;
