# FlowPOS v2.0 — giao diện vận hành tinh gọn

## Nội dung nâng cấp

- Bỏ thanh phân loại trên màn hình Bán hàng; tìm kiếm trực tiếp toàn bộ hàng đang kinh doanh.
- Tổng quan chỉ giữ dòng chào ở phần đầu trang.
- Kho, Khách hàng, Báo cáo và Nhật ký bỏ tiêu đề/mô tả trùng với thanh điều hướng.
- Nút thao tác Kho được thu nhỏ và đặt cùng một hàng trên điện thoại.
- Ô tìm vật tư không còn placeholder.
- Trang hóa đơn có nút **Tạo hóa đơn** riêng để chuyển sang màn hình Bán hàng.
- Nhật ký hiển thị mỗi hoạt động trên một dòng; hoàn tác là nút icon nhỏ.
- Hỗ trợ hoàn tác hóa đơn đã xóa, ngoài sản phẩm và khách hàng.
- Biểu mẫu tạo tài khoản nhân viên chỉ mở khi bấm nút **Tạo tài khoản**.
- Thông báo tự biến mất sau khi mở hoặc đánh dấu tất cả đã đọc.
- Bỏ nút cài PWA khỏi menu; PWA đã cài vẫn tiếp tục hoạt động bình thường.

## Migration Neon

v2.0 thêm cột `Order.isDeleted` với giá trị mặc định `false`. Migration chỉ thêm cột và index, không xóa hoặc sửa hóa đơn cũ.

Migration mới:

```text
20260826000000_v2_soft_delete_orders
```

## Cập nhật an toàn lên GitHub và Render

Tạo nhánh sao lưu trước khi thay file:

```powershell
git checkout main
git pull origin main
git branch backup/v1.7.5-before-v2
```

Chép toàn bộ nội dung v2.0 vào thư mục dự án, sau đó kiểm tra:

```powershell
npm ci
cd server
npm ci
npx prisma generate
npm test
cd ..
npm run build
```

Đẩy lên GitHub:

```powershell
git add .
git commit -m "release: FlowPOS v2.0 compact operations"
git push origin main
```

Render cần giữ Build Command có bước migration:

```text
npm ci && npm run db:generate && npm test && npm run db:deploy
```

Start Command:

```text
npm start
```

Sau khi triển khai, mở `/api/health`. Trường `schema` phải báo migration mới nhất. Trên điện thoại hãy đóng rồi mở lại PWA; nếu vẫn thấy v1.7.5, xóa cache trang một lần.

## Hoàn tác hóa đơn

- Xóa hóa đơn sẽ ẩn hóa đơn và hoàn lại tồn kho/số liệu khách hàng.
- Trong Nhật ký hoạt động, bấm icon hoàn tác bên phải dòng **Xóa hóa đơn**.
- Khi khôi phục, hệ thống trừ lại tồn kho và cộng lại số liệu khách hàng.
- Nếu tồn kho hiện tại không đủ, hệ thống từ chối hoàn tác để tránh âm kho.
