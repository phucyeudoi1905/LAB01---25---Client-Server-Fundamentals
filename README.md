# Lab01 - PTW Website Project

## Mô tả dự án
Dự án này triển khai một Static Web Server hoàn chỉnh với HTTP Client được xây dựng từ đầu và các tính năng monitoring mạng.

## Tính năng chính

### A. Static Web Server
- HTTP server sử dụng Express.js
- Phục vụ static files (HTML, CSS, JavaScript)
- API endpoint trả về thông tin server
- Xử lý lỗi 404, 500
- Server chạy trên port 3000

### B. HTTP Client từ đầu
- Xây dựng HTTP client không sử dụng thư viện bên ngoài
- Hỗ trợ GET và POST methods
- Xử lý HTTP và HTTPS requests
- Xử lý lỗi phù hợp

### C. Network Monitoring
- Monitoring script để theo dõi hiệu suất mạng
- Phân tích các loại requests khác nhau

## Cài đặt và chạy

1. Cài đặt dependencies:
```bash
npm install
```

2. Chạy server:
```bash
npm start
```

3. Chạy HTTP client test:
```bash
npm test
```

4. Chạy monitoring:
```bash
npm run monitor
```

## Cấu trúc dự án
```
lab01-ptw-website/
├── server.js          # Express server chính
├── client.js          # HTTP client từ đầu
├── monitor.js         # Network monitoring
├── public/            # Static files
│   ├── index.html     # Trang chủ
│   ├── style.css      # CSS styling
│   └── script.js      # Client-side JavaScript
└── package.json       # Dependencies
```

## API Endpoints

- `GET /` - Trang chủ
- `GET /api/server-info` - Thông tin server
- `GET /api/timestamp` - Timestamp hiện tại

## Yêu cầu hệ thống
- Node.js 14+
- npm hoặc yarn

## Tác giả
PTW Team
