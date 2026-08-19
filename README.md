# FlowPOS Cloud Ready

Phiên bản hiện tại: **v1.5.2**. Sau khi chạy, nhãn phiên bản hiển thị cạnh logo FlowPOS trong menu trái. Xem `CAP-NHAT-v1.5.2.md` để kiểm tra đúng bản.

Webapp React 18 + Vite + TailwindCSS kết nối backend Express, Prisma và PostgreSQL. Dữ liệu sản phẩm, tồn kho, đơn hàng, khách hàng, tài khoản và phiên đăng nhập đều được lưu qua backend, dùng chung giữa nhiều thiết bị.

## Chức năng

- Đăng ký, đăng nhập, refresh token `HttpOnly`, đăng xuất và thu hồi phiên.
- RBAC: OWNER, ADMIN, MANAGER, CASHIER, WAREHOUSE và ACCOUNTANT.
- Quản lý nhân viên, đổi vai trò, khóa tài khoản và đặt lại mật khẩu.
- OWNER, ADMIN và MANAGER được thêm, sửa, xóa mềm và nhập Excel sản phẩm; WAREHOUSE được nhập kho nhiều mặt hàng.
- Nhập/xuất `.xlsx` theo SKU, gồm nhà phân phối, điện thoại, giá nhập, giá bán và tồn kho.
- Nút nhập kho riêng cho phép nhập nhiều loại hàng cùng lúc; SKU mới được tự động tạo trong danh mục.
- Màn hình nhập kho dạng chọn sản phẩm và giỏ nhập hàng, tương tự POS; lỗi dữ liệu hiển thị rõ trường sai.
- Gợi ý nhóm hàng, đơn vị và nhà phân phối từ dữ liệu có sẵn; chọn nhà phân phối sẽ tự điền số điện thoại.
- Ba mức giá: niêm yết tùy chọn, giá nhập và giá bán; hỗ trợ tự tính theo phần trăm chiết khấu từ giá niêm yết.
- Giá nhập được chốt vào từng dòng đơn khi bán; báo cáo lợi nhuận ngày/tháng chỉ dành cho OWNER, ADMIN và MANAGER.
- Gợi ý tối đa 3 khách hàng khi nhập tên tại màn hình thanh toán; nhận diện khách bằng ID/số điện thoại để không gộp nhầm người trùng tên.
- Chọn thẻ khách hàng để hiện nút chỉnh sửa tên, số điện thoại và nhóm khách.
- Chiết khấu đơn bán theo phần trăm hoặc số tiền; hóa đơn lưu đầy đủ tạm tính, chiết khấu và từng mặt hàng.
- Xem chi tiết và in hóa đơn; OWNER/ADMIN được xóa hóa đơn và hệ thống hoàn tồn kho an toàn.
- Gộp đơn hàng, hóa đơn và QR vào một màn hình; VietQR thật tự điền số tiền và mã hóa đơn sau khi cấu hình ngân hàng.
- Sau khi bán thành công hiển thị hóa đơn với nút **In hóa đơn** hoặc **Bỏ qua**.
- POS tạo đơn trong transaction PostgreSQL, kiểm tra và tự trừ tồn kho.
- Chống gửi trùng thanh toán và nhập kho bằng khóa idempotency lưu tại PostgreSQL.
- Đăng ký OWNER tự khóa sau tài khoản đầu tiên; nhân viên được tạo trong màn phân quyền.
- Giao dịch đăng ký OWNER dùng khóa PostgreSQL, ngăn hai yêu cầu đồng thời tạo hai Chủ cửa hàng đầu tiên.
- Health check kiểm tra cả kết nối database và migration mới nhất.
- OWNER có thể tải bản sao lưu JSON đầy đủ, không bao gồm mật khẩu và phiên đăng nhập.
- Nhật ký thao tác sản phẩm, kho, đơn hàng, khách hàng, người dùng và VietQR chỉ OWNER/ADMIN xem được.
- Phân trang danh mục kho, danh sách hóa đơn và nhật ký để giao diện ổn định khi dữ liệu tăng.
- Hủy/khôi phục đơn tự hoàn/trừ kho và cập nhật doanh thu.
- Kho vật tư, khách hàng, dashboard, báo cáo và hóa đơn.
- Cách ly dữ liệu theo `storeId`; backend không tin `storeId` do frontend gửi lên.
- Cấu hình Render Blueprint, migration tự động và health check database.
- Render được ghim Node.js 22.22.0, chạy test trước migration và thêm security headers cho frontend.
- Công cụ nhập một lần dữ liệu FlowPOS cũ từ `localStorage` hoặc tệp JSON lên Neon.

## Chạy tại máy

Yêu cầu: Node.js LTS và PostgreSQL 15 trở lên.

Tạo database `flowpos`, sau đó tại thư mục `server`:

```powershell
Copy-Item .env.example .env
npm install
npm run db:update
npm run db:seed
npm run dev
```

Khi nâng cấp từ bản cũ, không cần tạo migration mới. Chạy một lần tại thư mục `server`:

```powershell
npm install
npm run db:update
```

Lệnh này vừa tạo lại Prisma Client vừa áp dụng các migration có sẵn. Sau đó phải tắt và mở lại backend. Trên Windows cũng có thể chạy từ thư mục gốc:

```powershell
powershell -ExecutionPolicy Bypass -File .\cap-nhat-csdl.ps1
```

Kiểm tra backend:

```text
http://localhost:5000/api/health
```

Tại thư mục gốc, mở terminal thứ hai:

```powershell
npm install
npm run dev
```

Mở `http://localhost:5173`.

## Biến môi trường backend

```env
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:5173
DATABASE_URL=postgresql://postgres:MAT_KHAU@localhost:5432/flowpos?schema=public
DIRECT_URL=postgresql://postgres:MAT_KHAU@localhost:5432/flowpos?schema=public
JWT_ACCESS_SECRET=CHUOI_BI_MAT_IT_NHAT_32_KY_TU
ACCESS_TOKEN_TTL=15m
REFRESH_TOKEN_DAYS=30
COOKIE_SAME_SITE=lax
ALLOW_PUBLIC_REGISTRATION=false
```

Không commit file `.env`.

## API chính

| API | Mục đích |
|---|---|
| `/api/auth/*` | Đăng ký, đăng nhập, refresh, đăng xuất |
| `/api/dashboard` | Chỉ số và doanh thu 12 tháng |
| `/api/products` | CRUD sản phẩm và nhập Excel |
| `/api/stock-receipts` | Nhập nhiều loại hàng và tự tạo SKU mới |
| `/api/reports/profit` | Lợi nhuận theo ngày/tháng, yêu cầu quyền riêng |
| `/api/orders` | Danh sách, thanh toán và trạng thái đơn |
| `/api/payment-settings` | Cấu hình tài khoản và danh sách ngân hàng VietQR |
| `/api/customers` | Khách hàng |
| `/api/audit-logs` | Nhật ký thao tác phân trang, chỉ OWNER/ADMIN |
| `/api/users` | Nhân viên và RBAC |
| `/api/setup/*` | Khởi tạo và nhập dữ liệu localStorage cũ |
| `/api/health` | Kiểm tra API, PostgreSQL và migration mới nhất |

Mọi API nghiệp vụ đều xác thực JWT, kiểm tra quyền và lọc dữ liệu bằng `req.auth.user.storeId`.

## Kiểm tra production

```powershell
npm run build
cd server
npm run db:generate
npm run db:deploy
npm test
```

Hướng dẫn Render Free + Neon nằm trong `CLOUD-DEPLOY.md`. Cách nhập kho và Excel nằm trong `PRODUCT-EXCEL-GUIDE.md`.

## Giới hạn còn lại

- VietQR tạo QR chuyển khoản thật; để tự động xác nhận tiền về cần thêm webhook từ payOS/Casso hoặc Open API ngân hàng.
- Chưa có hóa đơn điện tử hoặc chữ ký số.
- Tồn kho được quản lý tổng theo cửa hàng.
- Cần bổ sung backup định kỳ tự động, giám sát lỗi và kiểm thử tải trước khi phục vụ quy mô lớn.
