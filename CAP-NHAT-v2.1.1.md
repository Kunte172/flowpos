# FlowPOS v2.1.1 — sửa in A4/A5 và lỗi nhân bản

## Thay đổi

- Nút ở trang hóa đơn và sau khi thanh toán đều giữ tên **In hóa đơn**.
- Bấm nút sẽ mở hộp chọn hai mẫu **Hóa đơn A4** và **Hóa đơn A5**.
- A4 dùng vùng in 190 mm, chữ/bảng/QR lớn hơn và phù hợp giấy A4.
- A5 dùng vùng in 138 mm, bố cục nhỏ gọn theo mẫu hóa đơn cửa hàng.
- Toàn bộ hóa đơn dùng Arial/Helvetica/sans-serif và giới hạn độ đậm 700 để tránh lỗi font khi trình duyệt hoặc máy in thay thế phông chữ.
- Bản xem trước không còn được xem là vùng in.
- Khi bấm in, FlowPOS tạo đúng một vùng in độc lập ngoài modal; sửa lỗi nội dung hóa đơn bị nhân bản nhiều lần sau thanh toán.
- QR chung không gắn số tiền và QR riêng theo hóa đơn vẫn giữ nguyên hành vi ẩn/hiện.

## Database

v2.1.1 không có migration mới. Nếu nâng trực tiếp từ v2.0 hoặc cũ hơn, vẫn phải chạy migration đi kèm v2.1:

```text
20260831000000_a5_invoice_unit
```

## Cách in

1. Bấm **In hóa đơn**.
2. Chọn tab **Hóa đơn A4** hoặc **Hóa đơn A5**.
3. Bấm **In hóa đơn** trong hộp chọn mẫu.
4. Trong hộp thoại của trình duyệt, kiểm tra đúng khổ giấy, tỷ lệ 100% và 1 trang trên mỗi tờ.
5. Bỏ chọn **Headers and footers** để không in URL, ngày giờ và số trang ở mép giấy.

## Cập nhật

```powershell
npm run build

cd server
npm ci
npm run db:generate
npm test
cd ..

git add .
git commit -m "fix: add A4 A5 print selector and prevent duplicate invoices"
git push origin main
```

Deploy API trước nếu chưa có migration v2.1, sau đó deploy frontend. Trên tablet, đóng hoàn toàn PWA rồi mở lại; bản đúng hiển thị `v2.1.1` và `A4/A5 invoice`.
