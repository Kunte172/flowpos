# FlowPOS v2.3.0 — nhập số lượng và tìm kiếm tiếng Việt

## Thay đổi tại Bán hàng

- Số lượng trong giỏ desktop và giỏ điện thoại là ô nhập số.
- Vẫn giữ nút `−` và `+` để thao tác nhanh.
- Chỉ chấp nhận số nguyên từ 1 trở lên.
- Nếu nhập vượt tồn kho, ô chuyển đỏ và hiển thị số lượng còn lại.
- Nút **Thanh toán** bị khóa khi còn bất kỳ số lượng không hợp lệ nào.
- API vẫn kiểm tra tồn kho lần cuối trước khi tạo hóa đơn để tránh bán vượt khi nhiều thiết bị thao tác cùng lúc.

## Tìm kiếm tiếng Việt

Tìm kiếm tại Bán hàng không phân biệt:

- Có dấu hoặc không dấu: `ống nước` và `ong nuoc`.
- Chữ hoa hoặc chữ thường.
- Ký tự `đ` và `d`.

Hệ thống tìm theo tên sản phẩm, mã sản phẩm, nhóm hàng và đơn vị tính.

## Tương thích

- Phiên bản: `2.3.0`.
- Không có migration mới.
- Không thay đổi dữ liệu Neon, thanh toán, chiết khấu hoặc hóa đơn A4/A5.
- Đã đạt 18/18 kiểm thử, production build thành công và Prisma hợp lệ.

## Deploy

Chép đè toàn bộ gói, chạy kiểm tra rồi push:

```powershell
npm run build
cd server
npm run db:generate
npm test
cd ..
git add .
git commit -m "feat: editable POS quantity and Vietnamese search v2.3.0"
git push origin main
```

Nếu Render API tự deploy, Build Command vẫn giữ `npm ci && npm run db:generate && npm test && npm run db:deploy`.
