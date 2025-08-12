const http = require('http');
const https = require('https');
const url = require('url');
const querystring = require('querystring');

/**
 * Custom HTTP Client được xây dựng từ đầu
 * Không sử dụng axios, fetch hay các thư viện bên ngoài
 */
class CustomHTTPClient {
    constructor(options = {}) {
        this.defaultOptions = {
            timeout: options.timeout || 10000,
            headers: {
                'User-Agent': 'PTW-Custom-HTTP-Client/1.0',
                'Accept': 'application/json',
                'Content-Type': 'application/json',
                'X-Client-Timestamp': new Date().toISOString(),
                'X-PTW-Client': 'Custom-HTTP-Client'
            },
            ...options
        };
    }

    /**
     * Thực hiện HTTP request
     * @param {string} requestUrl - URL đích
     * @param {Object} options - Tùy chọn request
     * @returns {Promise<Object>} Response object
     */
    async request(requestUrl, options = {}) {
        return new Promise((resolve, reject) => {
            try {
                const parsedUrl = url.parse(requestUrl);
                const isHttps = parsedUrl.protocol === 'https:';
                const client = isHttps ? https : http;
                
                // Merge options
                const requestOptions = {
                    hostname: parsedUrl.hostname,
                    port: parsedUrl.port || (isHttps ? 443 : 80),
                    path: parsedUrl.path,
                    method: options.method || 'GET',
                    headers: { ...this.defaultOptions.headers, ...options.headers },
                    timeout: options.timeout || this.defaultOptions.timeout
                };

                // Log request
                this.logRequest(requestOptions, requestUrl);

                // Tạo request
                const req = client.request(requestOptions, (res) => {
                    let data = '';
                    
                    res.on('data', (chunk) => {
                        data += chunk;
                    });
                    
                    res.on('end', () => {
                        const response = {
                            statusCode: res.statusCode,
                            statusMessage: res.statusMessage,
                            headers: res.headers,
                            data: this.parseResponse(data, res.headers['content-type']),
                            url: requestUrl,
                            method: requestOptions.method,
                            timestamp: new Date().toISOString()
                        };
                        
                        this.logResponse(response);
                        resolve(response);
                    });
                });

                // Handle errors
                req.on('error', (error) => {
                    this.logError(error, requestUrl);
                    reject(new Error(`Request failed: ${error.message}`));
                });

                req.on('timeout', () => {
                    req.destroy();
                    const error = new Error('Request timeout');
                    this.logError(error, requestUrl);
                    reject(error);
                });

                // Send body nếu có
                if (options.body) {
                    const body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
                    req.write(body);
                }

                req.end();

            } catch (error) {
                this.logError(error, requestUrl);
                reject(new Error(`Request setup failed: ${error.message}`));
            }
        });
    }

    /**
     * GET request
     * @param {string} url - URL đích
     * @param {Object} options - Tùy chọn
     * @returns {Promise<Object>} Response
     */
    async get(url, options = {}) {
        return this.request(url, { ...options, method: 'GET' });
    }

    /**
     * POST request
     * @param {string} url - URL đích
     * @param {Object} data - Data để gửi
     * @param {Object} options - Tùy chọn
     * @returns {Promise<Object>} Response
     */
    async post(url, data = null, options = {}) {
        const requestOptions = { ...options, method: 'POST' };
        
        if (data) {
            requestOptions.body = typeof data === 'string' ? data : JSON.stringify(data);
        }
        
        return this.request(url, requestOptions);
    }

    /**
     * PUT request
     * @param {string} url - URL đích
     * @param {Object} data - Data để gửi
     * @param {Object} options - Tùy chọn
     * @returns {Promise<Object>} Response
     */
    async put(url, data = null, options = {}) {
        const requestOptions = { ...options, method: 'PUT' };
        
        if (data) {
            requestOptions.body = typeof data === 'string' ? data : JSON.stringify(data);
        }
        
        return this.request(url, requestOptions);
    }

    /**
     * DELETE request
     * @param {string} url - URL đích
     * @param {Object} options - Tùy chọn
     * @returns {Promise<Object>} Response
     */
    async delete(url, options = {}) {
        return this.request(url, { ...options, method: 'DELETE' });
    }

    /**
     * Parse response data dựa trên content-type
     * @param {string} data - Raw response data
     * @param {string} contentType - Content-Type header
     * @returns {*} Parsed data
     */
    parseResponse(data, contentType) {
        if (!data) return null;
        
        if (contentType && contentType.includes('application/json')) {
            try {
                return JSON.parse(data);
            } catch (error) {
                console.warn('Failed to parse JSON response:', error.message);
                return data;
            }
        }
        
        if (contentType && contentType.includes('application/xml')) {
            // Basic XML parsing (có thể mở rộng)
            return data;
        }
        
        return data;
    }

    /**
     * Log request details
     * @param {Object} options - Request options
     * @param {string} url - Full URL
     */
    logRequest(options, url) {
        console.log('\n' + '='.repeat(60));
        console.log('📤 HTTP REQUEST');
        console.log('='.repeat(60));
        console.log(`🌐 URL: ${url}`);
        console.log(`📝 Method: ${options.method}`);
        console.log(`🏠 Host: ${options.hostname}:${options.port}`);
        console.log(`⏱️  Timeout: ${options.timeout}ms`);
        console.log(`📋 Headers:`, options.headers);
        console.log('='.repeat(60));
    }

    /**
     * Log response details
     * @param {Object} response - Response object
     */
    logResponse(response) {
        console.log('\n' + '='.repeat(60));
        console.log('📥 HTTP RESPONSE');
        console.log('='.repeat(60));
        console.log(`📊 Status: ${response.statusCode} ${response.statusMessage}`);
        console.log(`⏰ Timestamp: ${response.timestamp}`);
        console.log(`📋 Headers:`, response.headers);
        console.log(`📄 Data Type: ${typeof response.data}`);
        console.log(`📝 Data Preview:`, this.truncateData(response.data));
        console.log('='.repeat(60));
    }

    /**
     * Log error details
     * @param {Error} error - Error object
     * @param {string} url - Request URL
     */
    logError(error, url) {
        console.log('\n' + '='.repeat(60));
        console.log('❌ HTTP ERROR');
        console.log('='.repeat(60));
        console.log(`🌐 URL: ${url}`);
        console.log(`❌ Error: ${error.message}`);
        console.log(`⏰ Timestamp: ${new Date().toISOString()}`);
        console.log(`📚 Stack: ${error.stack}`);
        console.log('='.repeat(60));
    }

    /**
     * Truncate data để hiển thị trong log
     * @param {*} data - Data cần truncate
     * @param {number} maxLength - Độ dài tối đa
     * @returns {string} Truncated data
     */
    truncateData(data, maxLength = 200) {
        if (typeof data === 'string') {
            return data.length > maxLength ? data.substring(0, maxLength) + '...' : data;
        }
        
        if (typeof data === 'object') {
            const str = JSON.stringify(data);
            return str.length > maxLength ? str.substring(0, maxLength) + '...' : str;
        }
        
        return String(data);
    }

    /**
     * Test connection đến server
     * @param {string} url - URL để test
     * @returns {Promise<boolean>} Connection status
     */
    async testConnection(url) {
        try {
            const response = await this.get(url, { timeout: 5000 });
            return response.statusCode >= 200 && response.statusCode < 300;
        } catch (error) {
            return false;
        }
    }
}

// Test functions
async function runTests() {
    console.log('🚀 Starting HTTP Client Tests...\n');
    
    const client = new CustomHTTPClient();
    
    try {
        // Test 1: Local server GET request
        console.log('🧪 Test 1: Local Server GET Request');
        try {
            const localResponse = await client.get('http://localhost:3000/api/server-info');
            console.log('✅ Local server test passed');
        } catch (error) {
            console.log('❌ Local server test failed (server might not be running):', error.message);
        }

        // Test 2: External API GET request (GitHub)
        console.log('\n🧪 Test 2: External API GET Request (GitHub)');
        try {
            const githubResponse = await client.get('https://api.github.com/users/octocat');
            console.log('✅ GitHub API test passed');
        } catch (error) {
            console.log('❌ GitHub API test failed:', error.message);
        }

        // Test 3: POST request to JSONPlaceholder
        console.log('\n🧪 Test 3: POST Request to JSONPlaceholder');
        try {
            const postData = {
                title: 'PTW Test Post',
                body: 'This is a test post from PTW Custom HTTP Client',
                userId: 1,
                timestamp: new Date().toISOString()
            };
            
            const postResponse = await client.post('https://jsonplaceholder.typicode.com/posts', postData);
            console.log('✅ JSONPlaceholder POST test passed');
        } catch (error) {
            console.log('❌ JSONPlaceholder POST test failed:', error.message);
        }

        // Test 4: Error handling (non-existent server)
        console.log('\n🧪 Test 4: Error Handling (Non-existent Server)');
        try {
            await client.get('http://localhost:9999/api/test', { timeout: 3000 });
        } catch (error) {
            console.log('✅ Error handling test passed (expected error):', error.message);
        }

        // Test 5: Connection test
        console.log('\n🧪 Test 5: Connection Test');
        const connectionTest = await client.testConnection('https://www.google.com');
        console.log(`✅ Connection test: ${connectionTest ? 'Connected' : 'Failed'}`);

    } catch (error) {
        console.error('❌ Test suite failed:', error);
    }
    
    console.log('\n🎉 HTTP Client Tests Completed!');
}

// Export class và test function
module.exports = { CustomHTTPClient, runTests };

// Run tests nếu file được chạy trực tiếp
if (require.main === module) {
    runTests().catch(console.error);
}
