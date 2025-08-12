const express = require('express');
const path = require('path');
const os = require('os');

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Custom middleware để thêm headers
app.use((req, res, next) => {
    // Custom headers
    res.setHeader('X-PTW-Server', 'Express-NodeJS');
    res.setHeader('X-Server-Timestamp', new Date().toISOString());
    res.setHeader('X-Request-ID', generateRequestId());
    res.setHeader('X-Powered-By', 'PTW Team');
    
    // Log request
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url} - ${req.ip}`);
    
    next();
});

// Utility function để tạo request ID
function generateRequestId() {
    return Math.random().toString(36).substr(2, 9);
}

// API Routes
app.get('/api/server-info', (req, res) => {
    try {
        const serverInfo = {
            status: 'running',
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
            platform: os.platform(),
            nodeVersion: process.version,
            memoryUsage: process.memoryUsage(),
            cpuUsage: process.cpuUsage(),
            hostname: os.hostname(),
            totalMemory: os.totalmem(),
            freeMemory: os.freemem(),
            loadAverage: os.loadavg()
        };
        
        res.json(serverInfo);
    } catch (error) {
        console.error('Error getting server info:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.get('/api/timestamp', (req, res) => {
    try {
        const now = new Date();
        const timestamp = {
            timestamp: now.toLocaleString('vi-VN'),
            isoString: now.toISOString(),
            unix: Math.floor(now.getTime() / 1000),
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
        };
        
        res.json(timestamp);
    } catch (error) {
        console.error('Error getting timestamp:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Test endpoint cho POST requests
app.post('/api/test', (req, res) => {
    try {
        const { body } = req;
        res.json({
            message: 'POST request received successfully',
            receivedData: body,
            timestamp: new Date().toISOString(),
            method: 'POST'
        });
    } catch (error) {
        console.error('Error processing POST request:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        memory: {
            used: Math.round(process.memoryUsage().used / 1024 / 1024),
            total: Math.round(process.memoryUsage().total / 1024 / 1024)
        }
    });
});

// Root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        error: 'Not Found',
        message: `Route ${req.method} ${req.url} not found`,
        timestamp: new Date().toISOString(),
        availableRoutes: [
            'GET /',
            'GET /api/server-info',
            'GET /api/timestamp',
            'GET /api/health',
            'POST /api/test'
        ]
    });
});

// Global error handler
app.use((error, req, res, next) => {
    console.error('Global error handler:', error);
    
    res.status(500).json({
        error: 'Internal Server Error',
        message: error.message || 'Something went wrong',
        timestamp: new Date().toISOString(),
        path: req.url,
        method: req.method
    });
});

// Start server
const server = app.listen(PORT, () => {
    const startTime = new Date();
    console.log('='.repeat(60));
    console.log('🚀 PTW Website Server Started Successfully!');
    console.log('='.repeat(60));
    console.log(`📍 Server URL: http://localhost:${PORT}`);
    console.log(`⏰ Start Time: ${startTime.toLocaleString('vi-VN')}`);
    console.log(`🖥️  Platform: ${os.platform()} ${os.arch()}`);
    console.log(`💾 Node.js Version: ${process.version}`);
    console.log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`📁 Working Directory: ${process.cwd()}`);
    console.log('='.repeat(60));
    console.log('📋 Available Endpoints:');
    console.log(`   • GET  / - Homepage`);
    console.log(`   • GET  /api/server-info - Server information`);
    console.log(`   • GET  /api/timestamp - Current timestamp`);
    console.log(`   • GET  /api/health - Health check`);
    console.log(`   • POST /api/test - Test POST endpoint`);
    console.log('='.repeat(60));
    console.log('🌐 Static files served from: public/');
    console.log('📊 Server monitoring active');
    console.log('='.repeat(60));
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully');
    server.close(() => {
        console.log('Process terminated');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('SIGINT received, shutting down gracefully');
    server.close(() => {
        console.log('Process terminated');
        process.exit(0);
    });
});

// Export for testing
module.exports = app;
