# FlowPOS v1.5.1 — Sẵn sàng Render + Neon

Menu trái phải hiển thị nhãn **v1.5.1** và dòng **Sẵn sàng cloud** để xác nhận đúng bản.

## Gia cố trước khi triển khai

1. Render được ghim Node.js `22.22.0`, tránh việc runtime tự chuyển sang một major mới ngoài dự kiến.
2. Backend chạy toàn bộ test trước khi thực hiện `prisma migrate deploy`; test lỗi thì deployment dừng trước khi thay đổi database.
3. Đăng ký OWNER đầu tiên dùng PostgreSQL advisory transaction lock và kiểm tra lại trong transaction, ngăn hai yêu cầu đồng thời tạo hai OWNER.
4. Việc tạo OWNER đầu tiên được lưu vào nhật ký thao tác.
5. Mọi phản hồi API có `Cache-Control: no-store`; frontend Render có thêm header chống MIME sniffing, nhúng iframe và truy cập camera/microphone/vị trí.
6. URL frontend/API được tự bỏ dấu `/` cuối, giảm lỗi CORS và đường dẫn `//api` khi nhập biến môi trường.

## Trạng thái kiểm tra

- Prisma schema: hợp lệ.
- Migration mới nhất: `20260815050000_operations_upgrade`.
- Backend: toàn bộ test phải đạt trước khi Render chạy migration.
- Frontend: build production bằng Vite.
- `render.yaml`: hai dịch vụ `flowpos-api` và `flowpos-app`, dùng Neon làm nguồn dữ liệu lâu dài.

## Biến bắt buộc trên Render

| Dịch vụ | Biến | Giá trị |
|---|---|---|
| API | `DATABASE_URL` | Neon pooled URL, hostname có `-pooler`, giữ `sslmode=require` |
| API | `DIRECT_URL` | Neon direct URL, không có `-pooler`, giữ `sslmode=require` |
| API | `FRONTEND_URL` | URL frontend đầy đủ, không thêm dấu `/` cuối |
| Frontend | `VITE_API_URL` | URL API đầy đủ, không thêm dấu `/` cuối |

Sau khi API deploy, mở `/api/health`. Chỉ tiếp tục khi phản hồi có `"status":"ok"`, `"schema":"ready"` và migration đúng tên ở trên.
