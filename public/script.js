

class PTWClient {
    constructor() {
        this.baseUrl = window.location.origin;
        this.monitoring = false;
        this.networkLogs = [];
        this.stats = {
            totalRequests: 0,
            successRequests: 0,
            errorRequests: 0,
            totalResponseTime: 0,
            avgResponseTime: 0
        };
        
        // Traffic analysis data
        this.trafficAnalysis = {
            static: {
                assets: 0,      // HTML, CSS, JS
                images: 0,      // Images, icons
                fonts: 0        // Font files
            },
            dynamic: {
                api: 0,         // API calls
                data: 0,        // Data fetching
                external: 0     // External resources
            },
            methods: {
                GET: 0,
                POST: 0,
                other: 0
            },
            performance: {
                fast: 0,        // < 100ms
                medium: 0,      // 100-500ms
                slow: 0         // > 500ms
            }
        };
        
        // Track logged resources to avoid duplicates
        this.loggedResources = new Set();
        
        this.init();
    }

    init() {
        // Initialize event listeners
        this.setupEventListeners();
        
        // Load initial server info
        this.getServerInfo();
        
        // Log initial static resources
        this.logInitialStaticResources();
        
        // Start observing network performance
        this.observeNetworkPerformance();
        
        // Update stats display
        this.updateStatsDisplay();
        
        console.log('PTW Client initialized');
    }

    setupEventListeners() {
        // Server info buttons
        document.getElementById('getServerInfo').addEventListener('click', () => {
            this.getServerInfo();
        });

        document.getElementById('getTimestamp').addEventListener('click', () => {
            this.getTimestamp();
        });

        document.getElementById('testExternalAPI').addEventListener('click', () => {
            this.testGitHubAPI();
        });

        // API testing form
        document.getElementById('sendRequest').addEventListener('click', () => {
            this.sendCustomRequest();
        });

        document.getElementById('testLocalPOST').addEventListener('click', () => {
            this.testLocalPOST();
        });

        document.getElementById('testJSONPlaceholder').addEventListener('click', () => {
            this.testJSONPlaceholder();
        });

        // Network monitoring
        document.getElementById('startMonitoring').addEventListener('click', () => {
            this.startMonitoring();
        });

        document.getElementById('stopMonitoring').addEventListener('click', () => {
            this.stopMonitoring();
        });

        document.getElementById('clearLogs').addEventListener('click', () => {
            this.clearLogs();
        });

        document.getElementById('analyzeTraffic').addEventListener('click', () => {
            this.analyzeTraffic();
        });

        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.setActiveNav(e.target);
            });
        });

        // Smooth scroll for navigation
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function (e) {
                e.preventDefault();
                const target = document.querySelector(this.getAttribute('href'));
                if (target) {
                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            });
        });
    }

    // Log initial static resources that were loaded when page loaded
    logInitialStaticResources() {
        // Log the main HTML page load
        this.logNetworkActivity('GET', window.location.pathname || '/', 200, 'success', 'Page load');
        this.categorizeRequest('GET', window.location.pathname || '/', 200, 'success', 'Page load');
        
        // Log CSS file load
        this.logNetworkActivity('GET', '/style.css', 200, 'success', 'CSS load');
        this.categorizeRequest('GET', '/style.css', 200, 'success', 'CSS load');
        
        // Log JS file load
        this.logNetworkActivity('GET', '/script.js', 200, 'success', 'JS load');
        this.categorizeRequest('GET', '/script.js', 200, 'success', 'JS load');
        
        // Log Font Awesome CDN load (external resource)
        this.logNetworkActivity('GET', 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/5.15.4/css/all.min.css', 200, 'success', 'External CSS load');
        this.categorizeRequest('GET', 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/5.15.4/css/all.min.css', 200, 'success', 'External CSS load');
        
        // Update display immediately
        this.updateTrafficAnalysisDisplay();
        
        // Generate charts with initial data
        this.generateCharts();
    }

    // Custom HTTP Client implementation 
    async makeRequest(url, options = {}) {
        const startTime = Date.now();
        
        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            
            // Kiểm tra URL và xử lý CORS
            const isExternalUrl = !url.startsWith(this.baseUrl) && !url.startsWith('/');
            
            xhr.open(options.method || 'GET', url);
            
            // Set custom headers
            if (options.headers) {
                Object.keys(options.headers).forEach(key => {
                    xhr.setRequestHeader(key, options.headers[key]);
                });
            }
            
            // Set default headers chỉ cho internal requests
            if (!isExternalUrl) {
                xhr.setRequestHeader('Content-Type', 'application/json');
                xhr.setRequestHeader('X-PTW-Client', 'Custom-HTTP-Client');
                xhr.setRequestHeader('X-Request-Timestamp', new Date().toISOString());
            }
            
            xhr.onload = () => {
                const responseTime = Date.now() - startTime;
                
                if (xhr.status >= 200 && xhr.status < 300) {
                    try {
                        const response = {
                            status: xhr.status,
                            statusText: xhr.statusText,
                            headers: this.parseHeaders(xhr.getAllResponseHeaders()),
                            data: this.parseResponse(xhr.responseText),
                            url: url,
                            responseTime: responseTime
                        };
                        resolve(response);
                    } catch (error) {
                        reject(new Error(`Response parsing error: ${error.message}`));
                    }
                } else {
                    reject(new Error(`HTTP Error: ${xhr.status} ${xhr.statusText}`));
                }
            };
            
            xhr.onerror = (error) => {
                console.error('XHR Error:', error);
                if (isExternalUrl) {
                    reject(new Error('CORS error or external API unavailable'));
                } else {
                    reject(new Error('Network error occurred'));
                }
            };
            
            xhr.ontimeout = () => {
                reject(new Error('Request timeout'));
            };
            
            xhr.timeout = options.timeout || 10000;
            
            if (options.body) {
                xhr.send(JSON.stringify(options.body));
            } else {
                xhr.send();
            }
        });
    }

    parseHeaders(headerString) {
        const headers = {};
        if (headerString) {
            headerString.split('\r\n').forEach(line => {
                if (line) {
                    const [key, value] = line.split(': ');
                    if (key && value) {
                        headers[key.toLowerCase()] = value;
                    }
                }
            });
        }
        return headers;
    }

    parseResponse(responseText) {
        try {
            return JSON.parse(responseText);
        } catch {
            return responseText;
        }
    }

    // Server API calls
    async getServerInfo() {
        try {
            this.showLoading('getServerInfo');
            const response = await this.makeRequest(`${this.baseUrl}/api/server-info`);
            this.displayServerInfo(response.data);
            this.logNetworkActivity('GET', '/api/server-info', response.status, 'success', `Response time: ${response.responseTime}ms`);
            this.updateStats(response.status, response.responseTime);
        } catch (error) {
            this.showError('serverInfoDisplay', error.message);
            this.logNetworkActivity('GET', '/api/server-info', 0, 'error', error.message);
            this.updateStats(0, 0);
        } finally {
            this.hideLoading('getServerInfo');
        }
    }

    async getTimestamp() {
        try {
            this.showLoading('getTimestamp');
            const response = await this.makeRequest(`${this.baseUrl}/api/timestamp`);
            this.displayTimestamp(response.data);
            this.logNetworkActivity('GET', '/api/timestamp', response.status, 'success', `Response time: ${response.responseTime}ms`);
            this.updateStats(response.status, response.responseTime);
        } catch (error) {
            this.showError('serverInfoDisplay', error.message);
            this.logNetworkActivity('GET', '/api/timestamp', 0, 'error', error.message);
            this.updateStats(0, 0);
        } finally {
            this.hideLoading('getTimestamp');
        }
    }

    async testGitHubAPI() {
        try {
            this.showLoading('testExternalAPI');
            const response = await this.makeRequest('https://api.github.com/users/octocat');
            this.displayAPIResponse(response.data);
            this.logNetworkActivity('GET', 'https://api.github.com/users/octocat', response.status, 'success', `Response time: ${response.responseTime}ms`);
            this.updateStats(response.status, response.responseTime);
        } catch (error) {
            this.showError('apiResponse', error.message);
            this.logNetworkActivity('GET', 'https://api.github.com/users/octocat', 0, 'error', error.message);
            this.updateStats(0, 0);
        } finally {
            this.hideLoading('testExternalAPI');
        }
    }

    async sendCustomRequest() {
        const url = document.getElementById('apiUrl').value;
        const method = document.getElementById('requestMethod').value;
        
        if (!url) {
            this.showError('apiResponse', 'Vui lòng nhập URL');
            return;
        }

        try {
            this.showLoading('sendRequest');
            const options = { method };
            
            if (method === 'POST') {
                options.body = { test: 'data', timestamp: new Date().toISOString() };
            }
            
            const response = await this.makeRequest(url, options);
            this.displayAPIResponse(response.data);
            this.logNetworkActivity(method, url, response.status, 'success', `Response time: ${response.responseTime}ms`);
            this.updateStats(response.status, response.responseTime);
        } catch (error) {
            this.showError('apiResponse', error.message);
            this.logNetworkActivity(method, url, 0, 'error', error.message);
            this.updateStats(0, 0);
        } finally {
            this.hideLoading('sendRequest');
        }
    }

    // Test POST request to local server
    async testLocalPOST() {
        try {
            this.showLoading('sendRequest');
            const response = await this.makeRequest(`${this.baseUrl}/api/test`, {
                method: 'POST',
                body: { 
                    message: 'Test POST from client',
                    timestamp: new Date().toISOString(),
                    client: 'PTW-Website'
                }
            });
            this.displayAPIResponse(response.data);
            this.logNetworkActivity('POST', '/api/test', response.status, 'success', `Response time: ${response.responseTime}ms`);
            this.updateStats(response.status, response.responseTime);
        } catch (error) {
            this.showError('apiResponse', error.message);
            this.logNetworkActivity('POST', '/api/test', 0, 'error', error.message);
            this.updateStats(0, 0);
        } finally {
            this.hideLoading('sendRequest');
        }
    }

    // Test POST request to JSONPlaceholder
    async testJSONPlaceholder() {
        try {
            this.showLoading('testJSONPlaceholder');
            
            // Tạo dữ liệu test cho JSONPlaceholder
            const testData = {
                title: 'PTW Website Test Post',
                body: 'This is a test POST request from PTW Website to JSONPlaceholder API',
                userId: 1,
                timestamp: new Date().toISOString(),
                client: 'PTW-Website',
                features: [
                    'Custom HTTP Client',
                    'Express.js Server',
                    'Network Monitoring'
                ]
            };

            const response = await this.makeRequest('https://jsonplaceholder.typicode.com/posts', {
                method: 'POST',
                body: testData
            });

            // Hiển thị response với thông tin chi tiết
            this.displayJSONPlaceholderResponse(response.data, testData);
            this.logNetworkActivity('POST', 'https://jsonplaceholder.typicode.com/posts', response.status, 'success', `Response time: ${response.responseTime}ms`);
            this.updateStats(response.status, response.responseTime);
        } catch (error) {
            this.showError('apiResponse', error.message);
            this.logNetworkActivity('POST', 'https://jsonplaceholder.typicode.com/posts', 0, 'error', error.message);
            this.updateStats(0, 0);
        } finally {
            this.hideLoading('testJSONPlaceholder');
        }
    }

    // Display functions
    displayServerInfo(data) {
        const display = document.getElementById('serverInfoDisplay');
        display.innerHTML = `
            <div class="fade-in">
                <div class="info-grid">
                    <div class="info-item">
                        <i class="fas fa-check-circle"></i>
                        <div>
                            <strong>Status:</strong> 
                            <span class="status-badge success">${data.status}</span>
                        </div>
                    </div>
                    <div class="info-item">
                        <i class="fas fa-clock"></i>
                        <div>
                            <strong>Timestamp:</strong> 
                            <span>${new Date(data.timestamp).toLocaleString('vi-VN')}</span>
                        </div>
                    </div>
                    <div class="info-item">
                        <i class="fas fa-hourglass-half"></i>
                        <div>
                            <strong>Uptime:</strong> 
                            <span>${Math.round(data.uptime)}s</span>
                        </div>
                    </div>
                    <div class="info-item">
                        <i class="fas fa-desktop"></i>
                        <div>
                            <strong>Platform:</strong> 
                            <span>${data.platform}</span>
                        </div>
                    </div>
                    <div class="info-item">
                        <i class="fab fa-node-js"></i>
                        <div>
                            <strong>Node Version:</strong> 
                            <span>${data.nodeVersion}</span>
                        </div>
                    </div>
                    <div class="info-item">
                        <i class="fas fa-memory"></i>
                        <div>
                            <strong>Memory Usage:</strong> 
                            <span>${Math.round(data.memoryUsage.used / 1024 / 1024)}MB / ${Math.round(data.memoryUsage.total / 1024 / 1024)}MB</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    displayTimestamp(data) {
        const display = document.getElementById('serverInfoDisplay');
        display.innerHTML = `
            <div class="fade-in">
                <div class="info-grid">
                    <div class="info-item">
                        <i class="fas fa-clock"></i>
                        <div>
                            <strong>Current Time:</strong> 
                            <span>${data.timestamp}</span>
                        </div>
                    </div>
                    <div class="info-item">
                        <i class="fas fa-calendar-alt"></i>
                        <div>
                            <strong>ISO String:</strong> 
                            <span>${data.isoString}</span>
                        </div>
                    </div>
                    <div class="info-item">
                        <i class="fas fa-hashtag"></i>
                        <div>
                            <strong>Unix Timestamp:</strong> 
                            <span>${data.unix}</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    displayAPIResponse(data) {
        const display = document.getElementById('apiResponse');
        display.innerHTML = `
            <div class="fade-in">
                <h4><i class="fas fa-code"></i> API Response:</h4>
                <div class="response-content">
                    <pre><code>${JSON.stringify(data, null, 2)}</code></pre>
                </div>
            </div>
        `;
    }

    displayJSONPlaceholderResponse(responseData, sentData) {
        const display = document.getElementById('apiResponse');
        display.innerHTML = `
            <div class="fade-in">
                <h4><i class="fas fa-check-circle"></i> JSONPlaceholder POST Success!</h4>
                
                <div class="response-summary">
                    <div class="summary-item success">
                        <i class="fas fa-paper-plane"></i>
                        <div>
                            <strong>Request Sent Successfully</strong>
                            <span>POST to https://jsonplaceholder.typicode.com/posts</span>
                        </div>
                    </div>
                </div>

                <div class="response-details">
                    <div class="detail-section">
                        <h5><i class="fas fa-upload"></i> Data Sent:</h5>
                        <div class="code-block">
                            <pre><code>${JSON.stringify(sentData, null, 2)}</code></pre>
                        </div>
                    </div>
                    
                    <div class="detail-section">
                        <h5><i class="fas fa-download"></i> Response Received:</h5>
                        <div class="code-block">
                            <pre><code>${JSON.stringify(responseData, null, 2)}</code></pre>
                        </div>
                    </div>
                </div>

                <div class="response-info">
                    <div class="info-grid">
                        <div class="info-item">
                            <i class="fas fa-id-badge"></i>
                            <div>
                                <strong>Post ID:</strong>
                                <span>${responseData.id}</span>
                            </div>
                        </div>
                        <div class="info-item">
                            <i class="fas fa-user"></i>
                            <div>
                                <strong>User ID:</strong>
                                <span>${responseData.userId}</span>
                            </div>
                        </div>
                        <div class="info-item">
                            <i class="fas fa-clock"></i>
                            <div>
                                <strong>Timestamp:</strong>
                                <span>${new Date().toLocaleString('vi-VN')}</span>
                            </div>
                        </div>
                        <div class="info-item">
                            <i class="fas fa-check"></i>
                            <div>
                                <strong>Status:</strong>
                                <span class="status-badge success">Success</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    // Network monitoring
    startNetworkMonitoring() {
        this.monitoring = true;
        this.logNetworkActivity('SYSTEM', 'Monitoring', 0, 'info', 'Network monitoring started');
        this.updateMonitoringStatus();
    }

    stopMonitoring() {
        this.monitoring = false;
        this.logNetworkActivity('SYSTEM', 'Monitoring', 0, 'info', 'Network monitoring stopped');
        this.updateMonitoringStatus();
    }

    logNetworkActivity(method, url, status, type, message = '') {
        const log = {
            timestamp: new Date().toISOString(),
            method,
            url,
            status,
            type,
            message
        };
        
        this.networkLogs.push(log);
        this.updateNetworkLogs();
        
        // Analyze and categorize the request
        this.categorizeRequest(method, url, status, type, message);
        
        // Console logging
        console.log(`[${log.timestamp}] ${method} ${url} - ${status} (${type}) ${message}`);
    }

    updateNetworkLogs() {
        const logsDisplay = document.getElementById('networkLogs');
        if (this.networkLogs.length === 0) {
            logsDisplay.innerHTML = `
                <div class="logs-placeholder">
                    <i class="fas fa-list"></i>
                    <p>Network logs sẽ hiển thị ở đây</p>
                </div>
            `;
            return;
        }

        const logsHTML = this.networkLogs.slice(-10).map(log => `
            <div class="log-entry ${log.type}">
                <span class="log-timestamp">
                    <i class="fas fa-clock"></i>
                    ${new Date(log.timestamp).toLocaleTimeString()}
                </span>
                <span class="log-method">
                    <i class="fas fa-${this.getMethodIcon(log.method)}"></i>
                    ${log.method}
                </span>
                <span class="log-url">${log.url}</span>
                <span class="log-status ${log.type}">
                    <i class="fas fa-${this.getStatusIcon(log.status, log.type)}"></i>
                    ${log.status || 'N/A'}
                </span>
                <span class="log-type ${log.type}">${log.type}</span>
                ${log.message ? `<span class="log-message">${log.message}</span>` : ''}
            </div>
        `).join('');

        logsDisplay.innerHTML = `
            <div class="logs-header">
                <h4><i class="fas fa-list"></i> Network Logs (${this.networkLogs.length})</h4>
                <div class="log-filters">
                    <button onclick="ptwClient.filterLogs('all')" class="btn btn-sm btn-primary">
                        <i class="fas fa-list"></i> All
                    </button>
                    <button onclick="ptwClient.filterLogs('success')" class="btn btn-sm btn-success">
                        <i class="fas fa-check"></i> Success
                    </button>
                    <button onclick="ptwClient.filterLogs('error')" class="btn btn-sm btn-danger">
                        <i class="fas fa-times"></i> Error
                    </button>
                    <button onclick="ptwClient.filterLogs('info')" class="btn btn-sm btn-info">
                        <i class="fas fa-info"></i> Info
                    </button>
                </div>
            </div>
            <div class="logs-content">
                ${logsHTML}
            </div>
        `;
    }

    getMethodIcon(method) {
        const icons = {
            'GET': 'download',
            'POST': 'upload',
            'PUT': 'edit',
            'DELETE': 'trash',
            'SYSTEM': 'cog'
        };
        return icons[method] || 'question';
    }

    getStatusIcon(status, type) {
        if (type === 'success') return 'check-circle';
        if (type === 'error') return 'times-circle';
        if (type === 'info') return 'info-circle';
        return 'question-circle';
    }

    filterLogs(type) {
        const logsContent = document.querySelector('.logs-content');
        const logEntries = logsContent.querySelectorAll('.log-entry');
        
        logEntries.forEach(entry => {
            if (type === 'all' || entry.classList.contains(type)) {
                entry.style.display = 'block';
            } else {
                entry.style.display = 'none';
            }
        });
    }

    clearLogs() {
        this.networkLogs = [];
        this.updateNetworkLogs();
    }

    updateMonitoringStatus() {
        const startBtn = document.getElementById('startMonitoring');
        const stopBtn = document.getElementById('stopMonitoring');
        
        if (this.monitoring) {
            startBtn.disabled = true;
            stopBtn.disabled = false;
            startBtn.innerHTML = '<i class="fas fa-pause"></i> Monitoring...';
        } else {
            startBtn.disabled = false;
            stopBtn.disabled = true;
            startBtn.innerHTML = '<i class="fas fa-play"></i> Bắt đầu Monitoring';
        }
    }

    // Request categorization for traffic analysis
    categorizeRequest(method, url, status, type, message) {
        // Categorize by method
        if (method === 'GET') {
            this.trafficAnalysis.methods.GET++;
        } else if (method === 'POST') {
            this.trafficAnalysis.methods.POST++;
        } else {
            this.trafficAnalysis.methods.other++;
        }
        
        // Categorize by URL type (static vs dynamic)
        if (this.isStaticResource(url)) {
            if (url.match(/\.(css|js|html)$/i)) {
                this.trafficAnalysis.static.assets++;
            } else if (url.match(/\.(jpg|jpeg|png|gif|svg|ico|webp)$/i)) {
                this.trafficAnalysis.static.images++;
            } else if (url.match(/\.(woff|woff2|ttf|eot|otf)$/i)) {
                this.trafficAnalysis.static.fonts++;
            }
        } else {
            if (url.includes('/api/') || url.includes('api.') || url.includes('jsonplaceholder')) {
                this.trafficAnalysis.dynamic.api++;
            } else if (url.includes('github.com') || url.includes('external')) {
                this.trafficAnalysis.dynamic.external++;
            } else {
                this.trafficAnalysis.dynamic.data++;
            }
        }
        
        // Categorize by performance (if response time is available)
        if (message && message.includes('Response time:')) {
            const responseTime = parseInt(message.match(/Response time: (\d+)ms/)?.[1] || '0');
            if (responseTime < 100) {
                this.trafficAnalysis.performance.fast++;
            } else if (responseTime < 500) {
                this.trafficAnalysis.performance.medium++;
            } else {
                this.trafficAnalysis.performance.slow++;
            }
        }
        
        // Auto-generate charts when data changes
        this.generateCharts();
    }
    
    isStaticResource(url) {
        // Check if URL is a static resource
        const staticExtensions = ['.html', '.css', '.js', '.jpg', '.jpeg', '.png', '.gif', '.svg', '.ico', '.webp', '.woff', '.woff2', '.ttf', '.eot', '.otf'];
        return staticExtensions.some(ext => url.toLowerCase().includes(ext));
    }
    
    // Statistics tracking
    updateStats(status, responseTime) {
        this.stats.totalRequests++;
        
        if (status >= 200 && status < 300) {
            this.stats.successRequests++;
        } else {
            this.stats.errorRequests++;
        }
        
        if (responseTime > 0) {
            this.stats.totalResponseTime += responseTime;
            this.stats.avgResponseTime = Math.round(this.stats.totalResponseTime / this.stats.totalRequests);
        }
        
        this.updateStatsDisplay();
    }

    updateStatsDisplay() {
        document.getElementById('totalRequests').textContent = this.stats.totalRequests;
        document.getElementById('successRequests').textContent = this.stats.successRequests;
        document.getElementById('errorRequests').textContent = this.stats.errorRequests;
        document.getElementById('avgResponseTime').textContent = `${this.stats.avgResponseTime}ms`;
    }
    
    // Traffic analysis
    analyzeTraffic() {
        this.updateTrafficAnalysisDisplay();
        this.generateCharts();
        this.generateTrafficReport();
    }
    
    updateTrafficAnalysisDisplay() {
        // Update static requests
        document.getElementById('staticAssets').textContent = this.trafficAnalysis.static.assets;
        document.getElementById('staticImages').textContent = this.trafficAnalysis.static.images;
        document.getElementById('staticFonts').textContent = this.trafficAnalysis.static.fonts;
        document.getElementById('totalStatic').textContent = 
            this.trafficAnalysis.static.assets + 
            this.trafficAnalysis.static.images + 
            this.trafficAnalysis.static.fonts;
        
        // Update dynamic requests
        document.getElementById('dynamicAPI').textContent = this.trafficAnalysis.dynamic.api;
        document.getElementById('dynamicData').textContent = this.trafficAnalysis.dynamic.data;
        document.getElementById('dynamicExternal').textContent = this.trafficAnalysis.dynamic.external;
        document.getElementById('totalDynamic').textContent = 
            this.trafficAnalysis.dynamic.api + 
            this.trafficAnalysis.dynamic.data + 
            this.trafficAnalysis.dynamic.external;
        
        // Update request methods
        document.getElementById('requestGET').textContent = this.trafficAnalysis.methods.GET;
        document.getElementById('requestPOST').textContent = this.trafficAnalysis.methods.POST;
        document.getElementById('requestOther').textContent = this.trafficAnalysis.methods.other;
        document.getElementById('totalMethods').textContent = 
            this.trafficAnalysis.methods.GET + 
            this.trafficAnalysis.methods.POST + 
            this.trafficAnalysis.methods.other;
        
        // Update performance metrics
        document.getElementById('performanceFast').textContent = this.trafficAnalysis.performance.fast;
        document.getElementById('performanceMedium').textContent = this.trafficAnalysis.performance.medium;
        document.getElementById('performanceSlow').textContent = this.trafficAnalysis.performance.slow;
        document.getElementById('performanceAvg').textContent = `${this.stats.avgResponseTime}ms`;
    }
    
    generateCharts() {
        // Generate request type chart
        this.generateRequestTypeChart();
        this.generatePerformanceChart();
    }
    
    generateRequestTypeChart() {
        const chartContainer = document.getElementById('requestTypeChart');
        const total = this.trafficAnalysis.static.assets + this.trafficAnalysis.static.images + 
                     this.trafficAnalysis.static.fonts + this.trafficAnalysis.dynamic.api + 
                     this.trafficAnalysis.dynamic.data + this.trafficAnalysis.dynamic.external;
        
        if (total === 0) {
            chartContainer.innerHTML = `
                <div class="chart-placeholder">
                    <i class="fas fa-chart-pie"></i>
                    <p>Chưa có dữ liệu để phân tích</p>
                </div>
            `;
            return;
        }
        
        const staticTotal = this.trafficAnalysis.static.assets + this.trafficAnalysis.static.images + this.trafficAnalysis.static.fonts;
        const dynamicTotal = this.trafficAnalysis.dynamic.api + this.trafficAnalysis.dynamic.data + this.trafficAnalysis.dynamic.external;
        
        chartContainer.innerHTML = `
            <div class="chart-content">
                <div class="chart-summary">
                    <div class="chart-stat">
                        <span class="stat-label">Static:</span>
                        <span class="stat-value">${staticTotal} (${Math.round(staticTotal/total*100)}%)</span>
                    </div>
                    <div class="chart-stat">
                        <span class="stat-label">Dynamic:</span>
                        <span class="stat-value">${dynamicTotal} (${Math.round(dynamicTotal/total*100)}%)</span>
                    </div>
                </div>
                <div class="chart-breakdown">
                    <div class="breakdown-item">
                        <span class="breakdown-label">HTML/CSS/JS:</span>
                        <div class="breakdown-bar">
                            <div class="bar-fill" style="width: ${this.trafficAnalysis.static.assets/total*100}%"></div>
                        </div>
                        <span class="breakdown-value">${this.trafficAnalysis.static.assets}</span>
                    </div>
                    <div class="breakdown-item">
                        <span class="breakdown-label">Images:</span>
                        <div class="breakdown-bar">
                            <div class="bar-fill" style="width: ${this.trafficAnalysis.static.images/total*100}%"></div>
                        </div>
                        <span class="breakdown-value">${this.trafficAnalysis.static.images}</span>
                    </div>
                    <div class="breakdown-item">
                        <span class="breakdown-label">Fonts:</span>
                        <div class="breakdown-bar">
                            <div class="bar-fill" style="width: ${this.trafficAnalysis.static.fonts/total*100}%"></div>
                        </div>
                        <span class="breakdown-value">${this.trafficAnalysis.static.fonts}</span>
                    </div>
                    <div class="breakdown-item">
                        <span class="breakdown-label">API Calls:</span>
                        <div class="breakdown-bar">
                            <div class="bar-fill" style="width: ${this.trafficAnalysis.dynamic.api/total*100}%"></div>
                        </div>
                        <span class="breakdown-value">${this.trafficAnalysis.dynamic.api}</span>
                    </div>
                    <div class="breakdown-item">
                        <span class="breakdown-label">External:</span>
                        <div class="breakdown-bar">
                            <div class="bar-fill" style="width: ${this.trafficAnalysis.dynamic.external/total*100}%"></div>
                        </div>
                        <span class="breakdown-value">${this.trafficAnalysis.dynamic.external}</span>
                    </div>
                </div>
            </div>
        `;
    }
    
    generatePerformanceChart() {
        const chartContainer = document.getElementById('performanceChart');
        const total = this.trafficAnalysis.performance.fast + this.trafficAnalysis.performance.medium + this.trafficAnalysis.performance.slow;
        
        if (total === 0) {
            chartContainer.innerHTML = `
                <div class="chart-placeholder">
                    <i class="fas fa-chart-bar"></i>
                    <p>Chưa có dữ liệu performance</p>
                </div>
            `;
            return;
        }
        
        chartContainer.innerHTML = `
            <div class="chart-content">
                <div class="chart-summary">
                    <div class="chart-stat">
                        <span class="stat-label">Fast (&lt;100ms):</span>
                        <span class="stat-value">${this.trafficAnalysis.performance.fast} (${Math.round(this.trafficAnalysis.performance.fast/total*100)}%)</span>
                    </div>
                    <div class="chart-stat">
                        <span class="stat-label">Medium (100-500ms):</span>
                        <span class="stat-value">${this.trafficAnalysis.performance.medium} (${Math.round(this.trafficAnalysis.performance.medium/total*100)}%)</span>
                    </div>
                    <div class="chart-stat">
                        <span class="stat-label">Slow (&gt;500ms):</span>
                        <span class="stat-value">${this.trafficAnalysis.performance.slow} (${Math.round(this.trafficAnalysis.performance.slow/total*100)}%)</span>
                    </div>
                </div>
                <div class="performance-bars">
                    <div class="performance-bar">
                        <span class="bar-label">Fast</span>
                        <div class="bar-container">
                            <div class="bar-fill fast" style="width: ${this.trafficAnalysis.performance.fast/total*100}%"></div>
                        </div>
                        <span class="bar-value">${this.trafficAnalysis.performance.fast}</span>
                    </div>
                    <div class="performance-bar">
                        <span class="bar-label">Medium</span>
                        <div class="bar-container">
                            <div class="bar-fill medium" style="width: ${this.trafficAnalysis.performance.medium/total*100}%"></div>
                        </div>
                        <span class="bar-value">${this.trafficAnalysis.performance.medium}</span>
                    </div>
                    <div class="performance-bar">
                        <span class="bar-label">Slow</span>
                        <div class="bar-container">
                            <div class="bar-fill slow" style="width: ${this.trafficAnalysis.performance.slow/total*100}%"></div>
                        </div>
                        <span class="bar-value">${this.trafficAnalysis.performance.slow}</span>
                    </div>
                </div>
            </div>
        `;
    }
    
    generateTrafficReport() {
        console.log('=== TRAFFIC ANALYSIS REPORT ===');
        console.log('Static Requests:', this.trafficAnalysis.static);
        console.log('Dynamic Requests:', this.trafficAnalysis.dynamic);
        console.log('Request Methods:', this.trafficAnalysis.methods);
        console.log('Performance Metrics:', this.trafficAnalysis.performance);
        console.log('Total Requests:', this.stats.totalRequests);
        console.log('Average Response Time:', this.stats.avgResponseTime + 'ms');
        console.log('==============================');
    }

    // Utility functions
    showLoading(buttonId) {
        const button = document.getElementById(buttonId);
        button.classList.add('loading');
        button.disabled = true;
    }

    hideLoading(buttonId) {
        const button = document.getElementById(buttonId);
        button.classList.remove('loading');
        button.disabled = false;
    }

    showError(elementId, message) {
        const element = document.getElementById(elementId);
        element.innerHTML = `
            <div class="error-message fade-in">
                <i class="fas fa-exclamation-triangle"></i>
                <p><strong>Error:</strong> ${message}</p>
            </div>
        `;
    }

    setActiveNav(clickedLink) {
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        clickedLink.classList.add('active');
    }

    // Auto-load server info on page load
    async loadServerInfo() {
        try {
            const response = await this.makeRequest(`${this.baseUrl}/api/server-info`);
            this.displayServerInfo(response.data);
        } catch (error) {
            console.log('Server not ready yet:', error.message);
        }
    }

    // Observe network performance to track all resource loads
    observeNetworkPerformance() {
        if ('PerformanceObserver' in window) {
            try {
                const observer = new PerformanceObserver((list) => {
                    list.getEntries().forEach((entry) => {
                        if (entry.entryType === 'resource') {
                            this.logResourceLoad(entry);
                        }
                    });
                });
                
                observer.observe({ entryTypes: ['resource'] });
                console.log('Network performance observer started');
            } catch (error) {
                console.log('PerformanceObserver not supported, using fallback method');
                this.fallbackResourceTracking();
            }
        } else {
            console.log('PerformanceObserver not supported, using fallback method');
            this.fallbackResourceTracking();
        }
    }

    // Fallback method to track resources that are already loaded
    fallbackResourceTracking() {
        // Get all resources that were already loaded
        const resources = performance.getEntriesByType('resource');
        resources.forEach(entry => {
            this.logResourceLoad(entry);
        });
    }

    // Log a resource load entry
    logResourceLoad(entry) {
        const url = entry.name;
        const duration = Math.round(entry.duration);
        const status = entry.transferSize > 0 ? 200 : 0;
        
        // Only log if not already logged
        if (!this.loggedResources.has(url)) {
            this.loggedResources.add(url);
            
            this.logNetworkActivity('GET', url, status, 'success', `Resource load: ${duration}ms`);
            this.categorizeRequest('GET', url, status, 'success', `Resource load: ${duration}ms`);
            
            // Update display
            this.updateTrafficAnalysisDisplay();
            
            // Generate charts with updated data
            this.generateCharts();
        }
    }
}

// Initialize the client when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.ptwClient = new PTWClient();
});

// Add enhanced CSS for improved UI
const style = document.createElement('style');
style.textContent = `
    .info-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
        gap: 1.5rem;
    }
    
    .info-item {
        display: flex;
        align-items: center;
        gap: 1rem;
        padding: 1rem;
        background: white;
        border-radius: 8px;
        border: 1px solid var(--border-color);
        transition: var(--transition);
    }
    
    .info-item:hover {
        transform: translateY(-2px);
        box-shadow: var(--shadow);
    }
    
    .info-item i {
        font-size: 1.5rem;
        color: var(--primary-color);
        width: 2rem;
        text-align: center;
    }
    
    .info-item div {
        flex: 1;
    }
    
    .info-item strong {
        color: var(--text-color);
        display: block;
        margin-bottom: 0.25rem;
    }
    
    .info-item span {
        color: var(--text-light);
    }
    
    .status-badge {
        padding: 0.25rem 0.75rem;
        border-radius: 15px;
        font-size: 0.8rem;
        font-weight: 600;
        text-transform: uppercase;
    }
    
    .status-badge.success {
        background: var(--success-color);
        color: white;
    }
    
    .response-content {
        background: var(--dark-color);
        color: #e2e8f0;
        padding: 1.5rem;
        border-radius: 8px;
        overflow-x: auto;
        margin-top: 1rem;
    }
    
    .response-content pre {
        margin: 0;
        font-family: 'Fira Code', 'Monaco', 'Consolas', monospace;
        font-size: 0.9rem;
        line-height: 1.5;
    }
    
    .log-entry {
        padding: 1rem;
        margin: 0.5rem 0;
        border-radius: 8px;
        font-family: 'Inter', sans-serif;
        font-size: 0.9rem;
        display: grid;
        grid-template-columns: auto auto 1fr auto auto auto;
        gap: 1rem;
        align-items: center;
        transition: var(--transition);
        border: 1px solid var(--border-color);
    }
    
    .log-entry:hover {
        transform: translateX(5px);
        box-shadow: var(--shadow);
    }
    
    .log-entry.success { 
        background-color: #f0fff4; 
        border-left: 4px solid var(--success-color);
    }
    
    .log-entry.error { 
        background-color: #fff5f5; 
        border-left: 4px solid var(--danger-color);
    }
    
    .log-entry.info { 
        background-color: #f0f9ff; 
        border-left: 4px solid var(--info-color);
    }
    
    .log-entry i {
        margin-right: 0.5rem;
    }
    
    .log-timestamp {
        color: var(--text-light);
        font-size: 0.8rem;
    }
    
    .log-method {
        font-weight: 600;
        color: var(--primary-color);
    }
    
    .log-url {
        color: var(--text-color);
        font-family: monospace;
        word-break: break-all;
    }
    
    .log-status {
        font-weight: 600;
        text-align: center;
    }
    
    .log-status.success { color: var(--success-color); }
    .log-status.error { color: var(--danger-color); }
    .log-status.info { color: var(--info-color); }
    
    .log-type {
        font-weight: 600;
        text-transform: uppercase;
        font-size: 0.8rem;
        padding: 0.25rem 0.75rem;
        border-radius: 15px;
    }
    
    .log-type.success { 
        background: var(--success-color); 
        color: white;
    }
    
    .log-type.error { 
        background: var(--danger-color); 
        color: white;
    }
    
    .log-type.info { 
        background: var(--info-color); 
        color: white;
    }
    
    .log-message {
        color: var(--text-light);
        font-style: italic;
        font-size: 0.8rem;
    }
    
    .logs-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1.5rem;
        flex-wrap: wrap;
        gap: 1rem;
    }
    
    .log-filters {
        display: flex;
        gap: 0.5rem;
        flex-wrap: wrap;
    }
    
    .btn-sm {
        padding: 0.5rem 1rem;
        font-size: 0.8rem;
    }
    
    .error-message {
        color: var(--danger-color);
        padding: 1.5rem;
        background-color: #fff5f5;
        border-radius: 8px;
        border-left: 4px solid var(--danger-color);
        display: flex;
        align-items: center;
        gap: 1rem;
    }
    
    .error-message i {
        font-size: 1.5rem;
    }
    
    @media (max-width: 768px) {
        .info-grid {
            grid-template-columns: 1fr;
        }
        
        .log-entry {
            grid-template-columns: 1fr;
            gap: 0.5rem;
            text-align: center;
        }
        
        .logs-header {
            flex-direction: column;
            align-items: stretch;
        }
        
        .log-filters {
            justify-content: center;
        }
    }
`;
document.head.appendChild(style);
