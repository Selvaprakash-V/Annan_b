require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const socketio = require('socket.io');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const passport = require('passport');
const logger = require('./utils/logger');
const initJobs = require('./utils/jobs');
const { errorConverter, errorHandler } = require('./middleware/errorMiddleware');
const connectDB = require('./config/db');
require('./config/passport');
const authRoutes = require('./routes/authRoutes');
const donationRoutes = require('./routes/donationRoutes');
const adminRoutes = require('./routes/adminRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const listingRoutes = require('./routes/listingRoutes');
const joinRoutes = require('./routes/joinRoutes');
const recycleRoutes = require('./routes/recycleRoutes');
const userRoutes = require('./routes/userRoutes');
const organizationRoutes = require('./routes/organizationRoutes');

connectDB();

const app = express();

const defaultClientOrigins = ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002'];
const envClientOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map((origin) => origin.trim()).filter(Boolean)
  : [];
const allowedOrigins = [...new Set([...defaultClientOrigins, ...envClientOrigins])];

// Security Middleware
app.use(helmet({
  contentSecurityPolicy: false  // Disabled: API server, CSP is for browsers serving HTML
}));
app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again after 15 minutes'
});
if (process.env.NODE_ENV === 'production') {
  app.use('/api', limiter);
}

// Logging
app.use(morgan('combined', { stream: { write: (message) => logger.info(message.trim()) } }));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(passport.initialize());

const server = http.createServer(app);
const io = socketio(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST']
  }
});

// initialize background jobs with access to io for realtime emits
initJobs(io);

app.use((req, res, next) => {
  req.io = io;
  next();
});

// Mount routers
app.use('/api/auth', authRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/join', joinRoutes);
app.use('/api/recycle', recycleRoutes);
app.use('/api/users', userRoutes);
app.use('/api/organizations', organizationRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'Annam API is running' });
});

// Cleanup expired listings on startup
const cleanExpiredListings = async () => {
  try {
    const result = await require('./models/Listing').updateMany(
      {
        availableTill: { $lt: new Date() },
        status: 'verified'
      },
      { $set: { status: 'expired' } }
    );
    if (result.modifiedCount > 0) {
      logger.info(`Cleaned up ${result.modifiedCount} expired listings`);
    }
  } catch (error) {
    logger.error('Error cleaning up expired listings:', error);
  }
};

// Run cleanup on startup
cleanExpiredListings();

// Run cleanup every hour
setInterval(cleanExpiredListings, 60 * 60 * 1000);

// Real-time events
io.on('connection', (socket) => {
  logger.info(`New client connected: ${socket.id}`);

  socket.on('join', (userId) => {
    socket.join(userId);
    logger.info(`User ${userId} joined their room`);
  });

  socket.on('disconnect', () => {
    logger.info(`Client disconnected: ${socket.id}`);
  });
});

// Error Handling
app.use(errorConverter);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  logger.info(`Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
});

