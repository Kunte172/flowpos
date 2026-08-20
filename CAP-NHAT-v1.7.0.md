# Cập nhật và cài thử FlowPOS v1.7.0

## Thay đổi chính

- Bán hàng chỉ hiển thị giá bán, không hiển thị giá nhập/giá gốc.
- Danh sách hàng hóa được ghi nhớ và lọc trì hoãn để giảm giật khi gõ vào input.
- Menu điện thoại khóa cuộn nội dung phía sau; danh sách menu vẫn cuộn độc lập.
- Sản phẩm có trạng thái Đang kinh doanh/Ngừng kinh doanh.
- Sản phẩm ngừng kinh doanh vẫn có trong kho và hóa đơn cũ nhưng bị ẩn/chặn tại POS.
- Nút chuông có số chưa đọc, cảnh báo tồn kho, đơn cần theo dõi, HĐĐT nháp, VietQR, làm mới và đánh dấu đã đọc.
- Có thể cài frontend làm ứng dụng PWA trên Android/iPhone/máy tính.

## Migration dữ liệu

Migration mới:

```text
20260820000000_product_sale_status
```

Migration chỉ thêm cột:

```sql
"isForSale" BOOLEAN NOT NULL DEFAULT true
```

Mọi sản phẩm cũ mặc định tiếp tục kinh doanh. Không cần nhập lại dữ liệu.

## Quy trình Git an toàn

Từ repository hiện tại:

```powershell
git status
git switch main
git pull origin main
git tag flowpos-v1.6.1-before-v1.7.0
git branch backup/v1.6.1
git switch -c upgrade/v1.7.0
```

Giải nén gói v1.7.0 vào thư mục tạm, sau đó chép nội dung bên trong đè vào repository. Không xóa `.git`, `.env` hoặc lịch sử migration.

Kiểm tra:

```powershell
(Get-Content package.json | ConvertFrom-Json).version
(Get-Content server\package.json | ConvertFrom-Json).version
Test-Path server\prisma\migrations\20260820000000_product_sale_status\migration.sql
```

Kết quả phải là `1.7.0`, `1.7.0`, `True`.

```powershell
npm ci
npm run build
cd server
npm ci
npm run db:generate
npm test
cd ..
git add .
git commit -m "feat: FlowPOS v1.7.0 mobile alerts and product sale status"
git push -u origin upgrade/v1.7.0
```

Sau khi kiểm tra GitHub:

```powershell
git switch main
git pull origin main
git merge --no-ff upgrade/v1.7.0 -m "merge: release FlowPOS v1.7.0"
git push origin main
```

## Deploy Render và Neon

Tạo branch backup Neon trước khi deploy API. Sau đó deploy API trước với:

```text
Root Directory: server
Build Command: npm ci && npm run db:generate && npm test && npm run db:deploy
Start Command: npm start
Health Check Path: /api/health
```

Nếu service dùng Docker:

```text
Docker Command: /bin/sh -c "npm run db:deploy && npm start"
```

API đúng khi `/api/health` trả về:

```json
{
  "status": "ok",
  "database": "connected",
  "schema": "ready",
  "migration": "20260820000000_product_sale_status"
}
```

Sau đó mới deploy frontend và nhấn `Ctrl + F5`.

## Cài thử trên Android

1. Mở URL frontend Render bằng Chrome.
2. Đăng nhập FlowPOS.
3. Mở menu ba gạch của FlowPOS và bấm **Cài ứng dụng điện thoại**; hoặc mở menu Chrome → **Cài đặt ứng dụng**.
4. Xác nhận cài đặt rồi mở FlowPOS từ màn hình chính.

## Cài thử trên iPhone/iPad

1. Mở URL frontend bằng Safari.
2. Bấm **Chia sẻ**.
3. Chọn **Thêm vào Màn hình chính**.
4. Bật **Mở dưới dạng ứng dụng web** nếu thiết bị hiển thị lựa chọn này, rồi bấm **Thêm**.

PWA dùng chung API Render và Neon. Giao diện tĩnh có bộ nhớ đệm, nhưng đăng nhập, bán hàng và cập nhật dữ liệu vẫn cần Internet.

## Kiểm tra sau triển khai

1. POS không hiển thị giá nhập hoặc giá niêm yết.
2. Gõ nhanh tìm sản phẩm, tên khách hàng và input nhập kho không bị khựng rõ rệt.
3. Mở menu ba gạch trên điện thoại; nội dung tab phía sau không cuộn.
4. Sửa sản phẩm → bỏ chọn Đang kinh doanh; sản phẩm biến mất khỏi POS nhưng còn trong Kho.
5. Mở chuông, thử đánh dấu đã đọc, làm mới và bấm thông báo để chuyển tab.
6. Cài PWA và mở từ icon FlowPOS ngoài màn hình chính.
