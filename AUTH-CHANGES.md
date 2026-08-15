# Bản cập nhật xác thực FlowPOS

Gói `flowpos-auth-update.zip` chỉ chứa các tệp mới và các tệp đã chỉnh sửa so với bản `flowpos-react18-guide.zip` ban đầu.

## Chạy backend

```powershell
cd server
Copy-Item .env.example .env
npm install
npm run db:generate
docker compose up -d
npm run db:migrate -- --name init_auth
npm run dev
```

Trước khi chạy, mở `server/.env` và thay `JWT_ACCESS_SECRET` bằng chuỗi ngẫu nhiên dài ít nhất 32 ký tự.

## Chạy frontend

Mở PowerShell thứ hai tại thư mục gốc:

```powershell
npm install
npm run dev
```

Truy cập `http://localhost:5173`, chọn **Đăng ký**, tạo tài khoản rồi thử đăng xuất và đăng nhập lại.

## Kiểm tra nhanh

```powershell
npm run build
cd server
npm run db:generate
npm run lint:syntax
```

Khi triển khai thật, đặt frontend và API sau HTTPS, dùng bí mật JWT riêng cho từng môi trường, chạy `npm run db:deploy` và không đưa tệp `.env` lên Git.
