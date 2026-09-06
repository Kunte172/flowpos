# FlowPOS v2.8.4 - hiệu chỉnh hóa đơn A4 và A5

## Hóa đơn A4

- Giảm lề trên 5 mm, lề trái 8 mm và lề phải 5 mm so với cấu hình trước.
- Thu QR thanh toán chung còn 50% kích thước cũ.
- Thu nhóm Khách hàng, Thanh toán, Mã HĐ và Thời gian còn 75%.
- Tiền hàng, CK mặt hàng và CK hóa đơn hiển thị trên cùng một dòng.
- Tăng dòng Thành tiền bằng chữ và phần chữ ký Người mua/Người bán khoảng 25%.

## Hóa đơn A5

- Thu QR thanh toán chung còn 75% kích thước cũ.
- Thu các dòng địa chỉ, điện thoại và ngân hàng dưới tên đại lý còn 80%.
- Dòng thông tin ngân hàng được phép xuống tối đa hai dòng để không cắt mất STK.
- Thu nhóm Khách hàng, Thanh toán, Mã HĐ và Thời gian còn 50%.
- Giữ nguyên cơ chế phân trang động và cụm tổng kết không bị tách trang của v2.8.3.

## Cập nhật

```powershell
npm run build
cd server
npm test
cd ..

git add .
git commit -m "fix: refine A4 and A5 invoice typography v2.8.4"
git push origin main
```

Bản này không có migration database. Sau khi Render triển khai xong, đóng hoàn toàn FlowPOS trên tablet rồi mở lại để nhận service worker v2.8.4.
