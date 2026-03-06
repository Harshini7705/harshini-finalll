require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');
const connectDB = require('./config/database');
const routes = require('./routes');
const errorHandler = require('./middleware/errorHandler');
const { initSocket } = require('./socket');
const { setEmitter } = require('./utils/socketEmitter');
const { startSlaJob } = require('./jobs/slaEscalationJob');

// Connect to database
connectDB();

const app = express();
const httpServer = http.createServer(app);

// Security middleware
app.use(helmet());

// CORS - support single URL or comma-separated list of origins
// In development, also allow local network IPs (172.x, 10.x, 192.168.x)
const corsOrigins = process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(',').map((u) => u.trim())
    : ['http://localhost:5173', 'http://localhost:8080', 'http://localhost:8081'];
const corsOptions = {
    origin: (origin, callback) => {
        if (!origin) return callback(null, true); // Allow requests with no origin (e.g. Postman)
        if (corsOrigins.includes(origin)) return callback(null, true);
        if (process.env.NODE_ENV === 'development') {
            if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) return callback(null, true);
            if (/^https?:\/\/(172\.\d{1,3}\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3})(:\d+)?$/.test(origin)) return callback(null, true);
        }
        callback(null, false);
    },
    credentials: true,
};
app.use(cors(corsOptions));

// Rate limiting - higher limit for dev; 429 responses must be JSON so frontend can parse
const rateLimitMax = process.env.NODE_ENV === 'development' ? 1000 : 100;
const limiter = rateLimit({
    windowMs: 10 * 60 * 1000, // 10 minutes
    max: rateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        res.status(429).json({
            success: false,
            message: 'Too many requests from this IP, please try again later',
        });
    },
});
app.use('/api', limiter);

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging
if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
}

// Static files (for uploaded images)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// API routes
app.use('/api/v1', routes);

// Health check
app.get('/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Server is running',
        timestamp: new Date().toISOString(),
    });
});

// Error handler (must be last)
app.use(errorHandler);

// Handle 404
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found',
    });
});

const PORT = process.env.PORT || 5000;

const { emit } = initSocket(httpServer);
setEmitter(emit);

httpServer.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
    startSlaJob();
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
    console.log(`Error: ${err.message}`);
    httpServer.close(() => process.exit(1));
});

module.exports = app;
