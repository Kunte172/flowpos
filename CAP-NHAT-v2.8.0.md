# Cập nhật FlowPOS v2.8.0

## Nội dung cập nhật

- Tăng khoảng 25% cỡ chữ, ô nhập và vùng chạm trong toàn bộ màn hình **Nhập kho**.
- Chỉ tài khoản `OWNER` hoặc `ADMIN` nhìn thấy công cụ **Nhập/Xuất Excel**.
- Trên Android/tablet, cả nút in A4 và A5 đều tạo PDF rồi mở bảng Chia sẻ để chọn Canon PRINT.
- Hóa đơn A4 được xuất đúng trang A4 và phủ toàn bộ vùng in A4.
- Hóa đơn A5 vẫn được đặt trong nửa trên của PDF A4 để tương thích Canon PRINT khi driver không có lựa chọn A5.
- Sửa hàng **Tổng cộng**: nhãn được gộp đúng ba cột, không còn bị ép vào ô TT.
- Tăng cỡ chữ PDF A5, dùng Arial/Helvetica cơ bản và toàn bộ chữ ở mức đậm để bản in rõ hơn.
- Mọi dòng chữ đều bị giới hạn trong chiều rộng ô/vùng A5 để không tràn khỏi giấy.

## Kiểm tra trước khi đẩy GitHub

```powershell
npm ci
npm run build

cd server
npm ci
npm test
cd ..
```

## Commit và push

```powershell
git add .
git commit -m "feat: improve stock receipt typography and Canon PDF printing"
git push origin main
```

## Cách in trên Redmi Pad 2

### In A4

1. Bấm **In hóa đơn** và chọn **Hóa đơn A4**.
2. Bấm **In hóa đơn** lần nữa.
3. Trong bảng Chia sẻ, chọn **Canon PRINT**.
4. Chọn `Output Size: A4`, nạp giấy A4 và in.

### In A5 khi Canon PRINT chỉ có A4

1. Bấm **In hóa đơn** và chọn **Hóa đơn A5**.
2. Trong bảng Chia sẻ, chọn **Canon PRINT**.
3. Chọn `Output Size: A4` và bật `Minimize Margins and Print` nếu có.
4. Nạp giấy A5 theo chiều dọc, căn giữa khay tay/thanh chặn giấy rồi in.

Không chọn chức năng co hai trang trên một tờ hoặc `Pages per sheet > 1`.

## Deploy Render

Bản này không có migration database mới. Sau khi Render triển khai xong, đóng hoàn toàn Chrome/PWA trên tablet rồi mở lại. Sidebar phải hiển thị `v2.8.0`.
