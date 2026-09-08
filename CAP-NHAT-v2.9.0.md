# FlowPOS v2.9.0 - tự động cấp mã sản phẩm

## Quy tắc mã

- Mã tự động có dạng `SP` + 5 chữ số: `SP00001`, `SP00002`, ... `SP99999`.
- Chỉ tự động cấp khi trường mã sản phẩm bị bỏ trống.
- Mã do người dùng nhập được giữ nguyên nội dung và chuẩn hóa thành chữ hoa.
- Mã tự động được tạo tại API và khóa theo cửa hàng để tránh hai thiết bị nhận cùng một mã.
- Mã của sản phẩm đã xóa hoặc ngừng hoạt động không được tái sử dụng.

## Các vị trí được hỗ trợ

- Thêm sản phẩm trực tiếp.
- Tạo hàng mới trong phiếu nhập kho.
- Nhập sản phẩm bằng Excel.
- Chuyển dữ liệu cũ từ localStorage.

File Excel mẫu đã đổi cột **Mã sản phẩm** thành không bắt buộc. Nếu ô này trống, API sẽ tự điền mã sau khi nhập.

## Phạm vi thay đổi

Chỉ thay đổi logic và phần nhập liệu liên quan đến mã sản phẩm. Giá nhập, giá bán, tồn kho, báo cáo, hóa đơn và các nghiệp vụ khác được giữ nguyên. Bản này không có migration database.

## Cập nhật GitHub

```powershell
npm run build
cd server
npm test
cd ..

git add .
git commit -m "feat: auto generate product SKU v2.9.0"
git push origin main
```

Sau khi Render triển khai xong, đóng và mở lại FlowPOS để nhận service worker v2.9.0.
