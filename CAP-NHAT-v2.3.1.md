# Cập nhật FlowPOS v2.3.1

## Nội dung

- Giỏ hàng trên máy tính bám theo màn hình khi cuộn danh sách sản phẩm.
- Danh sách mặt hàng trong giỏ cuộn độc lập; tiêu đề, tổng tiền và nút Thanh toán luôn hiển thị.
- Sau mỗi lần bấm thêm sản phẩm, giỏ tự cuộn mượt xuống mặt hàng cuối.
- Khi mở giỏ trên điện thoại hoặc tablet, danh sách tự đứng ở mặt hàng mới nhất.
- Giữ nguyên tìm kiếm tiếng Việt không dấu, kiểm tra tồn kho và chiết khấu hiện có.

## Dữ liệu

Bản này chỉ thay đổi giao diện, không có migration Prisma và không thay đổi dữ liệu Neon.

## Cập nhật GitHub

```powershell
npm run build
cd server
npm test
cd ..

git add .
git commit -m "fix: keep POS cart visible and auto-scroll"
git push origin main
```

Sau khi Render triển khai xong, tải lại trang bằng `Ctrl + F5`. Trên PWA, đóng hoàn toàn ứng dụng rồi mở lại để nhận service worker v2.3.1.
