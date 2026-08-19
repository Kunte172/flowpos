# Cập nhật FlowPOS v1.6.1

## Nội dung bản vá

- Sửa lưới Bán hàng bị tràn ngang trên điện thoại và máy tính.
- Card sản phẩm luôn co theo màn hình, hiển thị đủ tồn kho, giá nhập và giá bán.
- Tạo tab Nhật ký hoạt động riêng cho Owner, Admin và Quản lý.
- Cho phép hoàn tác thao tác xóa sản phẩm/khách hàng từ đúng bản ghi nhật ký.
- Mỗi lần hoàn tác tạo thêm bản ghi, không cho phép hoàn tác lặp.
- Cảnh báo tồn kho ở Tổng quan hiển thị 5 sản phẩm mỗi trang; sản phẩm hết hàng được ưu tiên.

## Tương thích dữ liệu

Đây là bản vá mã nguồn trên nền v1.6.0. Bản v1.6.1 không thêm migration database. Migration mới nhất vẫn là:

```text
20260818000000_feature_upgrade
```

Nếu database đã chạy migration v1.6.0 thì chỉ cần deploy mã mới. Nếu đang nâng cấp trực tiếp từ v1.5.x, giữ nguyên Build Command có `npm run db:deploy` để Render tự áp dụng migration v1.6.0 trước khi khởi động API.

## Cập nhật trên branch đang làm việc

Đang ở branch `upgrade/v1.6.0`, chép nội dung gói v1.6.1 đè vào repository hiện tại rồi chạy:

```powershell
git status --short
(Get-Content package.json | ConvertFrom-Json).version
(Get-Content server\package.json | ConvertFrom-Json).version
npm ci
npm run build
cd server
npm ci
npm run db:generate
npm test
cd ..
```

Hai phiên bản phải là `1.6.1`, test phải đạt và frontend phải build thành công.

Commit bản vá:

```powershell
git add .
git commit -m "fix: responsive POS, audit undo and stock pagination v1.6.1"
git push -u origin upgrade/v1.6.0
```

Sau khi kiểm tra branch trên GitHub:

```powershell
git switch main
git pull origin main
git merge --no-ff upgrade/v1.6.0
git push origin main
```

Không dùng `git push --force`.

## Render API

Native Node:

```text
Root Directory: server
Build Command: npm ci && npm run db:generate && npm test && npm run db:deploy
Start Command: npm start
Health Check Path: /api/health
```

Docker:

```text
Root Directory: server
Dockerfile Path: ./Dockerfile
Docker Build Context Directory: .
Docker Command: /bin/sh -c "npm run db:deploy && npm start"
Health Check Path: /api/health
```

Deploy API trước. Khi `/api/health` trả về `status: ok`, deploy frontend và tải lại bằng `Ctrl + F5`.

## Kiểm tra sau deploy

1. Mở Bán hàng trên máy tính và điện thoại; trang không còn thanh cuộn ngang.
2. Card sản phẩm hiển thị đủ tồn kho, giá nhập và giá bán.
3. Xóa một sản phẩm thử nghiệm.
4. Mở Nhật ký hoạt động bằng Owner/Admin/Quản lý và bấm Hoàn tác.
5. Xác nhận sản phẩm xuất hiện lại và bản ghi hiển thị Đã khôi phục.
6. Mở Tổng quan; Cảnh báo tồn kho chỉ hiển thị tối đa 5 dòng và có nút chuyển trang.
