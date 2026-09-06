# Cập nhật FlowPOS v2.7.0

## Tối ưu cho tablet

- Tablet từ 768 px luôn hiển thị giỏ hàng bên phải màn hình Bán hàng.
- Giỏ hàng dùng `sticky`, không biến mất khi cuộn danh sách sản phẩm.
- Khi thêm hàng, danh sách giỏ tự cuộn xuống mặt hàng cuối.
- Sidebar tự đóng khi chọn tab hoặc chạm vào nội dung trang trên tablet.

## Tìm kiếm thống nhất

Các ô tìm kiếm Bán hàng, Kho, Nhập kho, Khách hàng và Hóa đơn đều:

- Không phân biệt chữ hoa/thường hoặc dấu tiếng Việt.
- Tìm theo nhiều từ rời, không cần đúng thứ tự hoặc liền nhau.
- Ví dụ `ong 1` tìm được `Ống 90 C1`.
- Có nút `×` ở cuối để xóa toàn bộ từ khóa.

## Giá hàng hóa

- Chiết khấu giá nhập không còn bắt buộc giá bán phải tính theo chiết khấu.
- Bật **Tính giá bán theo giá niêm yết** để dùng phần trăm chiết khấu bán.
- Tắt lựa chọn này để nhập giá bán thủ công.
- Trong biểu mẫu thêm hàng mới, Giá nhập, Giá bán, Tồn kho và Tồn tối thiểu để trống; số `0` chỉ là placeholder.
- Áp dụng cho cả Thêm hàng và Phiếu nhập kho.

Không có migration Prisma và không ảnh hưởng dữ liệu Neon.

## Cập nhật

```powershell
npm run build
git add .
git commit -m "feat: optimize tablet search cart sidebar and product pricing"
git push origin main
```

Sau khi Render triển khai, đóng hoàn toàn Chrome/PWA rồi mở lại. Sidebar phải hiển thị `v2.7.0`.
