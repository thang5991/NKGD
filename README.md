# NKGD — Personal Trading Journal

Ứng dụng nhật ký giao dịch chạy trên máy cá nhân, hỗ trợ Forex, vàng, crypto và các thị trường tài chính khác.

## Tính năng cơ bản

- Ghi nhật ký lệnh, soạn ghi chú Markdown trực quan và lưu ảnh biểu đồ.
- Theo dõi P&L, rủi ro và hiệu suất qua Dashboard, lịch và báo cáo.
- Quản lý nhiều tài khoản, Playbook/Setup và checklist giao dịch.
- Tính khối lượng vị thế, nhập lịch sử từ MetaTrader 5 hoặc cTrader.
- Tổng kết tuần tự động, gồm lệnh chưa review, lỗi lặp lại và bài học đã ghi nhận.
- Sao lưu/khôi phục JSON và phục hồi các bản backup tự động, gồm dữ liệu nạp/rút và ảnh.
- Giao diện sáng/tối; dữ liệu được lưu cục bộ trên máy chạy ứng dụng.

## Cài đặt

Yêu cầu Node.js 20 trở lên và npm.

```bash
git clone https://github.com/thang5991/NKGD.git
cd NKGD
npm install
```

Tạo file `.env` từ mẫu (`cp .env.example .env`; trên PowerShell dùng `Copy-Item .env.example .env`) và đặt mật khẩu:

```env
NKGD_APP_PASSWORD=your-strong-local-password
```

Chạy ứng dụng:

```bash
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000). Để chạy production:

```bash
npm run build
npm start
```

## Cập nhật

Trước khi cập nhật, xuất file JSON backup trong ứng dụng. Dừng server, mở thư mục dự án rồi chạy:

```bash
git pull --ff-only origin main
npm install
npm run build
npm start
```

Giữ nguyên file `.env`; không đưa mật khẩu hoặc dữ liệu cá nhân lên GitHub.
