# FlowPOS v1.7.5 — tối ưu kho trên điện thoại

## Thay đổi chính

- Phiếu nhập trên điện thoại hiển thị dạng card ngắn: tên hàng, số lượng, giá nhập và giá bán.
- Các trường giá niêm yết, chiết khấu, giá nhập/bán chỉ mở khi bấm **Chỉnh giá**.
- Hàng mới tự mở phần giá để có thể hoàn thiện dữ liệu ngay.
- Danh sách kho dùng card trên màn hình nhỏ; bảng đầy đủ vẫn giữ trên máy tính.
- Ẩn nhà phân phối và số điện thoại khỏi tạo/sửa/xem sản phẩm và nhập kho để giảm trường nhập liệu.
- Dữ liệu nhà phân phối cũ và các cột Excel cũ vẫn được giữ để tương thích ngược.

## Cập nhật an toàn

Phiên bản này không thêm migration Prisma và không xóa cột trong Neon.

```powershell
git checkout main
git pull origin main
npm ci
cd server
npm ci
npx prisma generate
npx prisma migrate deploy
npm test
cd ..
npm run build
git add .
git commit -m "feat: optimize mobile inventory v1.7.5"
git push origin main
```

Sau khi Render triển khai xong, trên điện thoại hãy đóng rồi mở lại PWA. Nếu vẫn thấy giao diện cũ, xóa cache/site data một lần vì service worker đã đổi sang `flowpos-shell-v1.7.5`.
