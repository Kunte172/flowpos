# Cập nhật FlowPOS v2.8.2

## Hai cấu hình in độc lập

### Hóa đơn A4

- Giữ nguyên kích thước chữ, khoảng cách, cột và bố cục của bản v2.8.0.
- Việc hiệu chỉnh A5 không còn tác động tới PDF A4.
- Chiết khấu mặt hàng giữ cách trình bày của A4 v2.8.0.

### Hóa đơn A5

- Giữ lề an toàn `7 mm` phía trên và `5 mm` hai bên.
- Tiêu đề `ĐẠI LÝ ĐĂNG HƯƠNG`: từ mốc `54` của v2.8.0 lên `68`, tương đương khoảng `1,25 lần`.
- Tiêu đề `HÓA ĐƠN BÁN HÀNG`: từ `52` lên `65`.
- Thông tin dưới tên đại lý: từ `30` lên `38`.
- Các dòng dịch vụ dưới tiêu đề hóa đơn: từ `27` lên `34`.
- Hàng tiêu đề bảng: từ `30` lên `38`.
- Chữ trong cột số lượng, đơn giá và thành tiền: từ `33` lên `41`.
- Các nội dung A5 còn lại giữ nguyên như bản v2.8.1.
- Chiết khấu mặt hàng tiếp tục nằm dưới đơn giá, chữ nhỏ và đậm.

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
git commit -m "fix: separate A4 and A5 invoice typography profiles"
git push origin main
```

Bản này không có migration database mới. Sau khi Render triển khai, đóng hoàn toàn Chrome/PWA trên tablet rồi mở lại. Phiên bản đúng hiển thị `v2.8.2`.
