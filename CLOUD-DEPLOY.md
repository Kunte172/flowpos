# Triển khai FlowPOS miễn phí bằng Render + Neon

Kiến trúc sử dụng:

- `flowpos-app`: React/Vite Static Site miễn phí trên Render.
- `flowpos-api`: Express Web Service gói Free trên Render.
- PostgreSQL: Neon Free, không tạo Render Postgres.

Lưu ý: `flowpos-app` là Static Site nên không khai báo `plan: free` trong `render.yaml`. Chỉ Web Service `flowpos-api` có trường `plan`.

## 1. Tạo PostgreSQL trên Neon

1. Tạo project mới trong Neon và chọn region gần Singapore nếu có.
2. Trong **Connect**, lấy hai chuỗi kết nối:
   - `DATABASE_URL`: bật connection pooling; hostname thường chứa `-pooler`.
   - `DIRECT_URL`: tắt pooling, dùng cho Prisma migration.
3. Giữ `sslmode=require` trong cả hai URL và không đưa URL vào Git.

## 2. Push dự án lên Git

Push toàn bộ thư mục lên một repository GitHub/GitLab/Bitbucket, bao gồm `render.yaml` và các migration Prisma.

## 3. Tạo Blueprint trên Render

1. Chọn **New → Blueprint** và kết nối repository.
2. Render đọc `render.yaml` và tạo `flowpos-api` cùng `flowpos-app`.
3. Nhập các biến được yêu cầu:

| Biến | Giá trị |
|---|---|
| API `DATABASE_URL` | URL Neon có pooling |
| API `DIRECT_URL` | URL Neon trực tiếp |
| API `FRONTEND_URL` | URL của `flowpos-app`, ví dụ `https://flowpos-app.onrender.com` |
| API `ALLOW_PUBLIC_REGISTRATION` | `false`; hệ thống vẫn cho tạo OWNER đầu tiên rồi tự khóa đăng ký |
| Frontend `VITE_API_URL` | URL của `flowpos-api`, ví dụ `https://flowpos-api.onrender.com` |

Nếu chưa biết hai URL khi tạo lần đầu, cho Blueprint tạo service trước, sau đó cập nhật hai biến URL và chọn **Manual Deploy → Deploy latest commit** cho cả hai service.

Build backend chạy `prisma migrate deploy` vì Pre-deploy Command không có trên Web Service Free.
Blueprint ghim Node.js `22.22.0` và chạy `npm test` trước migration. Nếu test không đạt, Render dừng build trước khi thay đổi schema Neon.

Nhập URL không có dấu `/` cuối. Ví dụ đúng: `https://flowpos-app.onrender.com`, không dùng `https://flowpos-app.onrender.com/`.

## 4. Kiểm tra

1. Mở `https://<ten-api>.onrender.com/api/health`; kết quả đúng phải có `"status":"ok"` và `"schema":"ready"`.
2. Mở frontend, đăng ký tài khoản Chủ cửa hàng.
3. Tạo một nhân viên Thu ngân và thử đăng nhập trên cửa sổ ẩn danh.
4. Nhập kho hoặc tạo đơn, tải lại trang và kiểm tra dữ liệu vẫn còn.
5. Vào **Nhân viên & phân quyền** và tải **Sao lưu toàn bộ** sau khi hoàn tất thiết lập ban đầu.

Backend Free ngủ sau 15 phút không có request. Request đầu tiên có thể chờ khoảng một phút. Không dùng dịch vụ ping giữ máy thức liên tục vì sẽ tiêu giờ miễn phí.
Gói Free phù hợp ứng dụng cá nhân/thử nghiệm, nhưng không bảo đảm luôn hoạt động như dịch vụ trả phí.

## 5. Chuyển dữ liệu localStorage cũ

Đăng nhập bằng tài khoản Chủ cửa hàng, mở **Nhân viên & phân quyền → Chuyển dữ liệu localStorage lên Neon**. Xem hướng dẫn chi tiết trong `LOCALSTORAGE-MIGRATION.md`.

## Lưu ý vận hành

- Không lưu ảnh hoặc dữ liệu vào filesystem của Render.
- Không dùng Render PostgreSQL Free cho dữ liệu lâu dài vì database đó hết hạn theo chính sách gói miễn phí.
- Neon là nguồn dữ liệu chính; nên tải backup định kỳ.
- Không commit `.env`, URL Neon hoặc khóa JWT.
