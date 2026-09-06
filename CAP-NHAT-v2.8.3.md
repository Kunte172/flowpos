# FlowPOS v2.8.3 — hiệu chỉnh in hóa đơn A5

## Nội dung cập nhật

- Giữ nguyên toàn bộ cấu hình và nội dung hóa đơn A4 của v2.8.0.
- Giảm lề vùng nội dung A5: lề trên còn khoảng 2 mm, lề trái/phải về 0 mm trong vùng A5.
- Thu nhỏ nhẹ tiêu đề “Đại lý Đăng Hương” và “Hóa đơn bán hàng” để tránh xuống dòng.
- Đưa các dòng mô tả dịch vụ sát tiêu đề hóa đơn hơn.
- Giảm khoảng đệm trong ô bảng A5 để chứa được nhiều dòng hàng hơn.
- “Tiền hàng”, “CK mặt hàng” và “CK hóa đơn” hiển thị trên cùng một dòng ở A5.
- Đo chiều cao thực tế của phần tổng kết trước khi phân trang, không còn đẩy sớm sang trang 2 khi trang đầu vẫn còn chỗ.
- Khóa cụm tổng kết gồm tiền hàng, chiết khấu và thành tiền bằng chữ để không bị tách giữa hai trang.
- PDF A5 vẫn được đặt trên trang A4 để chia sẻ trực tiếp sang Canon PRINT trên máy tính bảng.

## Cập nhật GitHub

Giải nén gói và chép đè vào repository FlowPOS, sau đó chạy:

```powershell
npm run build
cd server
npm test
cd ..

git add .
git commit -m "fix: optimize A5 invoice pagination v2.8.3"
git push origin main
```

## Render

Bản này không có migration database. Render chỉ cần triển khai lại frontend và API theo cấu hình hiện tại.

Sau khi deploy, đóng hoàn toàn FlowPOS trên máy tính bảng rồi mở lại. Nếu vẫn hiện phiên bản cũ, xóa cache trang hoặc dữ liệu PWA một lần.

## Kiểm tra in A5 trên tablet

1. Mở một hóa đơn có nhiều mặt hàng.
2. Bấm **In hóa đơn** và chọn **Hóa đơn A5**.
3. Chia sẻ sang Canon PRINT.
4. Trong Canon PRINT chọn Output Size A4 theo trình điều khiển hiện có.
5. Nạp giấy A5 đúng vị trí đã sử dụng trước đây và in thử một bản.

FlowPOS sẽ tạo vùng nội dung A5 trên trang PDF A4; không chọn co giãn hoặc nhiều trang trên một tờ trong Canon PRINT.
