# FlowPOS v2.12.2 – Bố cục hóa đơn trên máy tính bảng

## Nội dung cập nhật

- Tab **Đơn hàng & hóa đơn** chuyển sang bố cục hai cột từ màn hình rộng 768 px.
- Danh sách hóa đơn nằm cố định bên trái; chi tiết và bản xem trước nằm bên phải.
- Cột danh sách tự co giãn theo màn hình tablet:
  - Tablet dọc: tối thiểu 260 px, khoảng 32% chiều rộng.
  - Tablet ngang: 300 px.
  - Máy tính: 340 px như giao diện cũ.
- Danh sách bên trái bám theo màn hình khi cuộn.
- Phần chi tiết có `min-width: 0`, ngăn toàn trang bị tràn ngang; bản xem trước hóa đơn vẫn cuộn nội bộ khi không đủ chỗ.
- Điện thoại dưới 768 px vẫn dùng bố cục một cột.
- Không thay đổi API, Prisma, dữ liệu Neon, nội dung hóa đơn hay chức năng in.

## Kiểm tra trước khi đẩy Git

```powershell
npm run build
cd server
npm test
cd ..
```

## Cập nhật GitHub

```powershell
git status
git add .
git commit -m "fix: keep invoice list beside preview on tablets"
git push origin main
```

Sau khi Render triển khai xong, đóng hoàn toàn PWA rồi mở lại. Sidebar hiển thị đúng phiên bản `v2.12.2`.

## Kiểm thử trên tablet

1. Mở FlowPOS ở chế độ ngang, vào **Đơn hàng & hóa đơn**.
2. Xác nhận danh sách hóa đơn nằm bên trái và bản xem trước nằm bên phải.
3. Chọn liên tiếp vài hóa đơn; chi tiết bên phải phải đổi đúng.
4. Cuộn trang và danh sách; cột danh sách vẫn ở vị trí bên trái và cuộn độc lập.
5. Mở rồi đóng sidebar; nội dung không bị tràn khỏi màn hình.
6. Xoay dọc tablet; hai cột vẫn giữ nguyên, phần xem trước được thu gọn hoặc cuộn bên trong.
7. Kiểm tra điện thoại dưới 768 px vẫn hiển thị một cột.
