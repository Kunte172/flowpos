# Checklist triển khai FlowPOS v1.5.1

## Trước khi push Git

- [ ] Menu trái hiển thị **v1.5.1 — Sẵn sàng cloud**.
- [ ] Không đưa `node_modules`, `dist`, `.env` hoặc ZIP cũ lên Git.
- [ ] Chạy `npm ci` và `npm run build` tại thư mục gốc.
- [ ] Chạy `npm ci`, `npm run db:generate` và `npm test` tại thư mục `server`.
- [ ] Tải **Sao lưu toàn bộ** nếu đang nâng cấp từ database có dữ liệu.

## Neon

- [ ] Chọn region gần Singapore.
- [ ] `DATABASE_URL` là pooled URL, hostname có `-pooler`.
- [ ] `DIRECT_URL` là direct URL, không có `-pooler`.
- [ ] Cả hai URL giữ `sslmode=require` và không được commit.

## Render Blueprint

- [ ] Tạo Blueprint từ `render.yaml` trong repository.
- [ ] API: nhập `DATABASE_URL`, `DIRECT_URL` và `FRONTEND_URL`.
- [ ] Frontend: nhập `VITE_API_URL`.
- [ ] `FRONTEND_URL` và `VITE_API_URL` là URL HTTPS, không có dấu `/` cuối.
- [ ] API deploy thành công trước; `/api/health` trả `status: ok`, `schema: ready`.
- [ ] Frontend mở được và không có lỗi CORS trong DevTools.

## Kiểm tra nghiệp vụ sau deploy

- [ ] Tạo OWNER đầu tiên; tab đăng ký tự khóa.
- [ ] Tạo ADMIN và đăng nhập thử bằng cửa sổ ẩn danh.
- [ ] Cấu hình VietQR, đóng/mở lại trang và kiểm tra dữ liệu còn lưu.
- [ ] Nhập một hàng có sẵn và một hàng mới.
- [ ] Bán hàng, chọn khách bằng số điện thoại, in hóa đơn.
- [ ] Kiểm tra báo cáo lợi nhuận và nhật ký thao tác.
- [ ] Tải một bản sao lưu JSON sau khi thiết lập xong.
