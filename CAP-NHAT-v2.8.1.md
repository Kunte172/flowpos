# Cập nhật FlowPOS v2.8.1

## Thay đổi bản in

- Chừa lề an toàn khoảng `7 mm` phía trên và `5 mm` bên trái/phải cho vùng hóa đơn A5.
- Phóng to chữ trên PDF khoảng `1,5 lần` so với v2.8.0.
- Giữ toàn bộ chữ ở độ đậm cao, dùng Arial/Helvetica để in laser rõ hơn.
- Tự giới hạn chiều rộng chữ trong từng ô; tên hàng dài sẽ xuống dòng và hóa đơn dài tự tách trang.
- Chiết khấu từng sản phẩm được đặt ngay dưới đơn giá của sản phẩm đó.
- Dòng chiết khấu dùng chữ nhỏ hơn nội dung chính nhưng vẫn in đậm và căn phải.
- Giữ cách in A5 qua PDF A4 để tương thích Canon PRINT trên tablet.
- Giữ cách in A4 nguyên trang khi chọn mẫu A4.

## Kiểm tra

```powershell
npm ci
npm run build

cd server
npm ci
npm test
cd ..
```

## Commit và triển khai

```powershell
git add .
git commit -m "fix: enlarge invoice print and align item discounts"
git push origin main
```

Bản này không có migration database mới. Sau khi Render triển khai xong, đóng hoàn toàn Chrome/PWA trên tablet rồi mở lại. Phiên bản đúng hiển thị `v2.8.1`.

Khi in A5 trên Canon PRINT, chọn `Output Size: A4`, bật `Minimize Margins and Print` nếu có và nạp giấy A5 căn giữa khay.
