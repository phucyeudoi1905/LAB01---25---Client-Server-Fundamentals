const http = require('http');
const https = require('https');
const url = require('url');
const fs = require('fs');
const path = require('path');

/**
 * Network Monitoring Script
 * Theo dõi hiệu suất mạng và phân tích các loại requests
 */
class NetworkMonitor {
    constructor(options = {}) {
        this.config = {
            interval: options.interval || 5000, // 5 seconds
            logFile: options.logFile || 'network-monitor.log',
            maxLogs: options.maxLogs || 1000,
            endpoints: options.endpoints || [
                'http://localhost:3000/api/health',
                'https://api.github.com/users/octocat',
                'https://jsonplaceholder.typicode.com/posts/1'
            ],
            ...options
        };
        
        this.stats = {
            totalRequests: 0,
            successfulRequests: 0,
            failedRequests: 0,
            averageResponseTime: 0,
            responseTimes: [],
            statusCodes: {},
            errors: [],
            startTime: new Date(),
            lastCheck: null
        };
        
        this.isMonitoring = false;
        this.monitorInterval = null;
    }

    /**
     * Bắt đầu monitoring
     */
    start() {
        if (this.isMonitoring) {
            console.log('⚠️  Monitoring đã đang chạy');
            return;
        }

        this.isMonitoring = true;
        console.log('🚀 Bắt đầu Network Monitoring...');
        console.log(`⏰ Interval: ${this.config.interval}ms`);
        console.log(`📊 Endpoints: ${this.config.endpoints.length}`);
        console.log(`📝 Log file: ${this.config.logFile}`);
        
        this.monitorInterval = setInterval(() => {
            this.performHealthChecks();
        }, this.config.interval);
        
        this.logEvent('MONITORING_STARTED', 'Network monitoring started');
    }

    /**
     * Dừng monitoring
     */
    stop() {
        if (!this.isMonitoring) {
            console.log('⚠️  Monitoring chưa chạy');
            return;
        }

        this.isMonitoring = false;
        if (this.monitorInterval) {
            clearInterval(this.monitorInterval);
            this.monitorInterval = null;
        }
        
        console.log('🛑 Dừng Network Monitoring');
        this.logEvent('MONITORING_STOPPED', 'Network monitoring stopped');
        this.generateReport();
    }

    /**
     * Thực hiện health checks
     */
    async performHealthChecks() {
        const promises = this.config.endpoints.map(endpoint => 
            this.checkEndpoint(endpoint)
        );
        
        try {
            await Promise.allSettled(promises);
            this.stats.lastCheck = new Date();
            this.updateStats();
            this.displayStats();
        } catch (error) {
            console.error('❌ Health check error:', error);
        }
    }

    /**
     * Kiểm tra một endpoint cụ thể
     * @param {string} endpoint - URL endpoint
     * @returns {Promise<Object>} Check result
     */
    async checkEndpoint(endpoint) {
        return new Promise((resolve) => {
            const startTime = Date.now();
            const parsedUrl = url.parse(endpoint);
            const client = parsedUrl.protocol === 'https:' ? https : http;
            
            const requestOptions = {
                hostname: parsedUrl.hostname,
                port: parsedUrl.port || (parsedUrl.protocol === 'https:' ? 443 : 80),
                path: parsedUrl.path,
                method: 'GET',
                timeout: 10000,
                headers: {
                    'User-Agent': 'PTW-Network-Monitor/1.0',
                    'X-Monitor-Timestamp': new Date().toISOString()
                }
            };

            const req = client.request(requestOptions, (res) => {
                const responseTime = Date.now() - startTime;
                const result = {
                    endpoint,
                    statusCode: res.statusCode,
                    responseTime,
                    timestamp: new Date().toISOString(),
                    headers: res.headers,
                    success: res.statusCode >= 200 && res.statusCode < 300
                };
                
                this.recordResult(result);
                resolve(result);
            });

            req.on('error', (error) => {
                const responseTime = Date.now() - startTime;
                const result = {
                    endpoint,
                    statusCode: 0,
                    responseTime,
                    timestamp: new Date().toISOString(),
                    error: error.message,
                    success: false
                };
                
                this.recordResult(result);
                resolve(result);
            });

            req.on('timeout', () => {
                req.destroy();
                const responseTime = Date.now() - startTime;
                const result = {
                    endpoint,
                    statusCode: 0,
                    responseTime,
                    timestamp: new Date().toISOString(),
                    error: 'Request timeout',
                    success: false
                };
                
                this.recordResult(result);
                resolve(result);
            });

            req.end();
        });
    }

    /**
     * Ghi lại kết quả kiểm tra
     * @param {Object} result - Kết quả kiểm tra
     */
    recordResult(result) {
        this.stats.totalRequests++;
        
        if (result.success) {
            this.stats.successfulRequests++;
        } else {
            this.stats.failedRequests++;
            this.stats.errors.push(result);
        }
        
        // Cập nhật response times
        this.stats.responseTimes.push(result.responseTime);
        if (this.stats.responseTimes.length > 100) {
            this.stats.responseTimes.shift();
        }
        
        // Cập nhật status codes
        const statusCode = result.statusCode || 'error';
        this.stats.statusCodes[statusCode] = (this.stats.statusCodes[statusCode] || 0) + 1;
        
        // Log kết quả
        this.logResult(result);
    }

    /**
     * Cập nhật thống kê
     */
    updateStats() {
        if (this.stats.responseTimes.length > 0) {
            this.stats.averageResponseTime = 
                this.stats.responseTimes.reduce((a, b) => a + b, 0) / this.stats.responseTimes.length;
        }
    }

    /**
     * Hiển thị thống kê
     */
    displayStats() {
        const uptime = Date.now() - this.stats.startTime.getTime();
        const uptimeMinutes = Math.floor(uptime / 60000);
        
        console.clear();
        console.log('='.repeat(80));
        console.log('📊 PTW NETWORK MONITORING DASHBOARD');
        console.log('='.repeat(80));
        console.log(`⏰ Uptime: ${uptimeMinutes} minutes`);
        console.log(`🔄 Last Check: ${this.stats.lastCheck ? this.stats.lastCheck.toLocaleTimeString() : 'N/A'}`);
        console.log(`📈 Total Requests: ${this.stats.totalRequests}`);
        console.log(`✅ Successful: ${this.stats.successfulRequests}`);
        console.log(`❌ Failed: ${this.stats.failedRequests}`);
        console.log(`📊 Success Rate: ${this.calculateSuccessRate()}%`);
        console.log(`⚡ Avg Response Time: ${Math.round(this.stats.averageResponseTime)}ms`);
        console.log('='.repeat(80));
        
        // Status codes breakdown
        console.log('📋 Status Code Breakdown:');
        Object.entries(this.stats.statusCodes)
            .sort(([,a], [,b]) => b - a)
            .forEach(([code, count]) => {
                const percentage = ((count / this.stats.totalRequests) * 100).toFixed(1);
                console.log(`   ${code}: ${count} (${percentage}%)`);
            });
        
        console.log('='.repeat(80));
        
        // Recent errors
        if (this.stats.errors.length > 0) {
            console.log('❌ Recent Errors:');
            this.stats.errors.slice(-5).forEach(error => {
                console.log(`   ${error.timestamp} - ${error.endpoint}: ${error.error || error.statusCode}`);
            });
        }
        
        console.log('='.repeat(80));
        console.log('Press Ctrl+C to stop monitoring');
    }

    /**
     * Tính tỷ lệ thành công
     * @returns {number} Success rate percentage
     */
    calculateSuccessRate() {
        if (this.stats.totalRequests === 0) return 0;
        return ((this.stats.successfulRequests / this.stats.totalRequests) * 100).toFixed(1);
    }

    /**
     * Log kết quả
     * @param {Object} result - Kết quả để log
     */
    logResult(result) {
        const logEntry = {
            timestamp: result.timestamp,
            endpoint: result.endpoint,
            statusCode: result.statusCode,
            responseTime: result.responseTime,
            success: result.success,
            error: result.error || null
        };
        
        const logLine = JSON.stringify(logEntry) + '\n';
        
        try {
            fs.appendFileSync(this.config.logFile, logLine);
        } catch (error) {
            console.error('❌ Failed to write to log file:', error.message);
        }
    }

    /**
     * Log event
     * @param {string} event - Event type
     * @param {string} message - Event message
     */
    logEvent(event, message) {
        const logEntry = {
            timestamp: new Date().toISOString(),
            event,
            message
        };
        
        const logLine = JSON.stringify(logEntry) + '\n';
        
        try {
            fs.appendFileSync(this.config.logFile, logLine);
        } catch (error) {
            console.error('❌ Failed to write to log file:', error.message);
        }
    }

    /**
     * Tạo báo cáo
     */
    generateReport() {
        const report = {
            summary: {
                totalRequests: this.stats.totalRequests,
                successfulRequests: this.stats.successfulRequests,
                failedRequests: this.stats.failedRequests,
                successRate: this.calculateSuccessRate(),
                averageResponseTime: Math.round(this.stats.averageResponseTime),
                uptime: Date.now() - this.stats.startTime.getTime()
            },
            statusCodes: this.stats.statusCodes,
            errors: this.stats.errors.slice(-10), // Last 10 errors
            timestamp: new Date().toISOString()
        };
        
        const reportFile = `network-report-${Date.now()}.json`;
        
        try {
            fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));
            console.log(`📄 Báo cáo đã được tạo: ${reportFile}`);
        } catch (error) {
            console.error('❌ Failed to create report:', error.message);
        }
        
        return report;
    }

    /**
     * Phân tích traffic patterns
     */
    analyzeTrafficPatterns() {
        const analysis = {
            requestPatterns: {
                static: 0,
                dynamic: 0,
                api: 0
            },
            performanceMetrics: {
                fast: 0,      // < 100ms
                medium: 0,    // 100-500ms
                slow: 0       // > 500ms
            },
            recommendations: []
        };
        
        // Phân tích response times
        this.stats.responseTimes.forEach(time => {
            if (time < 100) analysis.performanceMetrics.fast++;
            else if (time < 500) analysis.performanceMetrics.medium++;
            else analysis.performanceMetrics.slow++;
        });
        
        // Phân tích endpoints
        this.config.endpoints.forEach(endpoint => {
            if (endpoint.includes('/api/')) analysis.requestPatterns.api++;
            else if (endpoint.includes('.html') || endpoint.includes('.css') || endpoint.includes('.js')) {
                analysis.requestPatterns.static++;
            } else {
                analysis.requestPatterns.dynamic++;
            }
        });
        
        // Đưa ra recommendations
        if (analysis.performanceMetrics.slow > analysis.performanceMetrics.fast) {
            analysis.recommendations.push('Có nhiều requests chậm, cần kiểm tra performance');
        }
        
        if (analysis.requestPatterns.static > 0) {
            analysis.recommendations.push('Static files được serve, có thể sử dụng CDN');
        }
        
        return analysis;
    }
}

// CLI interface
function main() {
    const monitor = new NetworkMonitor({
        interval: 5000,
        logFile: 'network-monitor.log',
        endpoints: [
            'http://localhost:3000/api/health',
            'http://localhost:3000/api/server-info',
            'https://api.github.com/users/octocat',
            'https://jsonplaceholder.typicode.com/posts/1'
        ]
    });
    
    console.log('🚀 PTW Network Monitor');
    console.log('📊 Monitoring network performance and analyzing traffic patterns');
    console.log('⏰ Press Ctrl+C to stop\n');
    
    // Handle graceful shutdown
    process.on('SIGINT', () => {
        console.log('\n🛑 Shutting down gracefully...');
        monitor.stop();
        process.exit(0);
    });
    
    process.on('SIGTERM', () => {
        console.log('\n🛑 Shutting down gracefully...');
        monitor.stop();
        process.exit(0);
    });
    
    // Start monitoring
    monitor.start();
    
    // Display analysis every 30 seconds
    setInterval(() => {
        const analysis = monitor.analyzeTrafficPatterns();
        console.log('\n🔍 Traffic Analysis:');
        console.log(`   Static: ${analysis.requestPatterns.static}, Dynamic: ${analysis.requestPatterns.dynamic}, API: ${analysis.requestPatterns.api}`);
        console.log(`   Performance: Fast(${analysis.performanceMetrics.fast}), Medium(${analysis.performanceMetrics.medium}), Slow(${analysis.performanceMetrics.slow})`);
        
        if (analysis.recommendations.length > 0) {
            console.log('💡 Recommendations:');
            analysis.recommendations.forEach(rec => console.log(`   - ${rec}`));
        }
    }, 30000);
}

// Export class và main function
module.exports = { NetworkMonitor, main };

// Run main nếu file được chạy trực tiếp
if (require.main === module) {
    main();
}
