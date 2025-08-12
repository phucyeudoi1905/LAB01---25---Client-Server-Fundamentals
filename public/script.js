// PTW Website - Client-side JavaScript
// Sử dụng AJAX calls thay vì fetch/axios

class PTWClient {
    constructor() {
        this.baseUrl = window.location.origin;
        this.monitoring = false;
        this.networkLogs = [];
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadServerInfo();
        this.startNetworkMonitoring();
    }

    bindEvents() {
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

        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.setActiveNav(e.target);
            });
        });
    }

    // Custom HTTP Client implementation (không sử dụng fetch/axios)
    async makeRequest(url, options = {}) {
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
                if (xhr.status >= 200 && xhr.status < 300) {
                    try {
                        const response = {
                            status: xhr.status,
                            statusText: xhr.statusText,
                            headers: this.parseHeaders(xhr.getAllResponseHeaders()),
                            data: this.parseResponse(xhr.responseText),
                            url: url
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
            this.logNetworkActivity('GET', '/api/server-info', response.status, 'success');
        } catch (error) {
            this.showError('serverInfoDisplay', error.message);
            this.logNetworkActivity('GET', '/api/server-info', 0, 'error', error.message);
        } finally {
            this.hideLoading('getServerInfo');
        }
    }

    async getTimestamp() {
        try {
            this.showLoading('getTimestamp');
            const response = await this.makeRequest(`${this.baseUrl}/api/timestamp`);
            this.displayTimestamp(response.data);
            this.logNetworkActivity('GET', '/api/timestamp', response.status, 'success');
        } catch (error) {
            this.showError('serverInfoDisplay', error.message);
            this.logNetworkActivity('GET', '/api/timestamp', 0, 'error', error.message);
        } finally {
            this.hideLoading('getTimestamp');
        }
    }

    async testGitHubAPI() {
        try {
            this.showLoading('testExternalAPI');
            const response = await this.makeRequest('https://api.github.com/users/octocat');
            this.displayAPIResponse(response.data);
            this.logNetworkActivity('GET', 'https://api.github.com/users/octocat', response.status, 'success');
        } catch (error) {
            this.showError('apiResponse', error.message);
            this.logNetworkActivity('GET', 'https://api.github.com/users/octocat', 0, 'error', error.message);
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
            this.logNetworkActivity(method, url, response.status, 'success');
        } catch (error) {
            this.showError('apiResponse', error.message);
            this.logNetworkActivity(method, url, 0, 'error', error.message);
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
            this.logNetworkActivity('POST', '/api/test', response.status, 'success');
        } catch (error) {
            this.showError('apiResponse', error.message);
            this.logNetworkActivity('POST', '/api/test', 0, 'error', error.message);
        } finally {
            this.hideLoading('sendRequest');
        }
    }

    // Display functions
    displayServerInfo(data) {
        const display = document.getElementById('serverInfoDisplay');
        display.innerHTML = `
            <div class="fade-in">
                <h4>Thông tin Server:</h4>
                <p><strong>Status:</strong> ${data.status}</p>
                <p><strong>Timestamp:</strong> ${data.timestamp}</p>
                <p><strong>Uptime:</strong> ${data.uptime}</p>
                <p><strong>Platform:</strong> ${data.platform}</p>
                <p><strong>Node Version:</strong> ${data.nodeVersion}</p>
                <p><strong>Memory Usage:</strong> ${Math.round(data.memoryUsage.used / 1024 / 1024)}MB / ${Math.round(data.memoryUsage.total / 1024 / 1024)}MB</p>
            </div>
        `;
    }

    displayTimestamp(data) {
        const display = document.getElementById('serverInfoDisplay');
        display.innerHTML = `
            <div class="fade-in">
                <h4>Server Timestamp:</h4>
                <p><strong>Current Time:</strong> ${data.timestamp}</p>
                <p><strong>ISO String:</strong> ${data.isoString}</p>
                <p><strong>Unix Timestamp:</strong> ${data.unix}</p>
            </div>
        `;
    }

    displayAPIResponse(data) {
        const display = document.getElementById('apiResponse');
        display.innerHTML = `
            <div class="fade-in">
                <h4>API Response:</h4>
                <pre><code>${JSON.stringify(data, null, 2)}</code></pre>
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
        
        // Console logging
        console.log(`[${log.timestamp}] ${method} ${url} - ${status} (${type}) ${message}`);
    }

    updateNetworkLogs() {
        const logsDisplay = document.getElementById('networkLogs');
        if (this.networkLogs.length === 0) {
            logsDisplay.innerHTML = '<p>Chưa có network logs</p>';
            return;
        }

        const logsHTML = this.networkLogs.map(log => `
            <div class="log-entry ${log.type}">
                <span class="log-timestamp">${new Date(log.timestamp).toLocaleTimeString()}</span>
                <span class="log-method">${log.method}</span>
                <span class="log-url">${log.url}</span>
                <span class="log-status">${log.status}</span>
                <span class="log-type">${log.type}</span>
                ${log.message ? `<span class="log-message">${log.message}</span>` : ''}
            </div>
        `).join('');

        logsDisplay.innerHTML = `
            <div class="logs-header">
                <h4>Network Logs (${this.networkLogs.length})</h4>
                <div class="log-filters">
                    <button onclick="ptwClient.filterLogs('all')" class="btn btn-sm btn-primary">All</button>
                    <button onclick="ptwClient.filterLogs('success')" class="btn btn-sm btn-success">Success</button>
                    <button onclick="ptwClient.filterLogs('error')" class="btn btn-sm btn-danger">Error</button>
                    <button onclick="ptwClient.filterLogs('info')" class="btn btn-sm btn-info">Info</button>
                </div>
            </div>
            <div class="logs-content">
                ${logsHTML}
            </div>
        `;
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
            startBtn.textContent = 'Monitoring...';
        } else {
            startBtn.disabled = false;
            stopBtn.disabled = true;
            startBtn.textContent = 'Bắt đầu Monitoring';
        }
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
                <p style="color: #dc3545;"><strong>Error:</strong> ${message}</p>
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
}

// Initialize the client when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.ptwClient = new PTWClient();
});

// Add some CSS for log entries
const style = document.createElement('style');
style.textContent = `
    .log-entry {
        padding: 0.5rem;
        margin: 0.25rem 0;
        border-radius: 5px;
        font-family: monospace;
        font-size: 0.9rem;
        display: grid;
        grid-template-columns: auto auto 1fr auto auto auto;
        gap: 1rem;
        align-items: center;
    }
    
    .log-entry.success { background-color: #d4edda; border-left: 4px solid #28a745; }
    .log-entry.error { background-color: #f8d7da; border-left: 4px solid #dc3545; }
    .log-entry.info { background-color: #d1ecf1; border-left: 4px solid #17a2b8; }
    
    .logs-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1rem;
    }
    
    .log-filters {
        display: flex;
        gap: 0.5rem;
    }
    
    .btn-sm {
        padding: 0.25rem 0.5rem;
        font-size: 0.8rem;
    }
    
    .error-message {
        color: #dc3545;
        padding: 1rem;
        background-color: #f8d7da;
        border-radius: 5px;
        border-left: 4px solid #dc3545;
    }
`;
document.head.appendChild(style);
