# Cập nhật FlowPOS v2.6.3

## Bản in tablet rõ và gần bản Windows hơn

Dựa trên bản in thực tế, hóa đơn A5 qua PDF mang A4 đã đúng vị trí nhưng chữ nhỏ và dày đặc hơn bản in A5 từ Windows. Bản v2.6.3 điều chỉnh riêng trình dựng hóa đơn trên Android:

- Tăng mạnh cỡ chữ tên cửa hàng, tiêu đề, thông tin hóa đơn và bảng hàng hóa.
- Dùng chữ Arial đậm 800–900, màu đen 100%.
- Tăng chiều cao dòng tối thiểu từ 58 lên 74 px ở độ phân giải 300 DPI.
- Tăng khoảng cách dòng, khoảng đệm trong ô và độ dày đường viền.
- Tăng kích thước QR và giữ tỷ lệ vuông.
- Xuất ảnh JPEG chất lượng tối đa bên trong PDF A4.
- Tự tách sang trang tiếp theo nếu hóa đơn dài, tránh mất nội dung cuối trang.

## Cách in trên Redmi Pad

1. Chọn **In hóa đơn** → **Hóa đơn A5**.
2. Mở tệp bằng Canon PRINT.
3. Chọn `Output Size A4`, bố trí dọc và `Minimize Margins and Print`.
4. Nạp giấy A5 dọc, căn chính giữa hai thanh dẫn giấy.
5. In thử một hóa đơn trước khi in hàng loạt.

## Cập nhật GitHub

```powershell
npm run build
git add .
git commit -m "fix: improve tablet A5 invoice readability"
git push origin main
```

Không có migration Prisma và không ảnh hưởng dữ liệu Neon. Sau khi Render triển khai, đóng hoàn toàn Chrome/PWA rồi mở lại; sidebar phải hiển thị `v2.6.3`.
