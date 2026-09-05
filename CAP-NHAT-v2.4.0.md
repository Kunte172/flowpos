# Cập nhật FlowPOS v2.4.0

## Giao diện tablet 11 inch

- Ở chế độ ngang từ 1024 px, sidebar đẩy nội dung sang phải thay vì che giỏ hàng.
- Nút menu trên thanh trên cùng dùng để đóng hoặc mở sidebar ở mọi kích thước.
- Ở chế độ dọc, sidebar mở dạng drawer và có thể đóng bằng nút X, chạm nền tối hoặc chọn một tab.
- Lưới sản phẩm tự điều chỉnh số cột theo chiều rộng thực tế còn lại, mỗi card rộng tối thiểu 150 px.
- Giữ nguyên giỏ hàng bám màn hình, cuộn độc lập và tự cuộn đến mặt hàng mới nhất.

## Cài trên Redmi Pad 2

- Nút `Cài FlowPOS trên tablet` xuất hiện ở cuối sidebar khi ứng dụng chưa được cài.
- Nếu Chrome cho phép cài PWA, nút mở hộp thoại cài trực tiếp.
- Nếu chưa có lời nhắc cài, nút hiển thị hướng dẫn dùng menu Chrome → Cài đặt ứng dụng/Thêm vào màn hình chính.
- Khi FlowPOS đang chạy ở chế độ app, nút tự ẩn.

## Dữ liệu và triển khai

Bản này không có migration Prisma và không thay đổi dữ liệu Neon.

```powershell
npm run build
cd server
npm test
cd ..

git add .
git commit -m "feat: optimize FlowPOS for 11-inch tablets"
git push origin main
```

Sau khi Render triển khai, mở lại FlowPOS bằng Chrome và tải mới trang. PWA cũ cần đóng hoàn toàn rồi mở lại để nhận service worker v2.4.0.
