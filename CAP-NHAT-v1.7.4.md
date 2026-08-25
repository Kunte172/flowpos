# FlowPOS v1.7.4 — Nhập kho mobile

## Cải tiến

- Modal Nhập kho dùng toàn bộ chiều cao khả dụng trên điện thoại.
- Khóa cuộn trang nền khi modal đang mở.
- Tách luồng mobile thành hai tab **Chọn hàng** và **Phiếu nhập (n)**.
- Tab Phiếu nhập có dấu báo khi đã chọn sản phẩm.
- Danh sách sản phẩm hiển thị 2 card/hàng trên điện thoại.
- Card chọn hàng được rút gọn nhưng vẫn giữ tên, SKU, tồn kho và giá nhập.
- Chỉ tải 40 sản phẩm/lần, có nút Xem thêm để giảm lag với kho lớn.
- Phiếu nhập cuộn độc lập, ô nhập liệu rộng hơn; trên điện thoại mỗi trường nằm một hàng.
- Nút xác nhận luôn nằm ở cuối tab Phiếu nhập và hỗ trợ vùng an toàn iPhone.
- Sau khi tạo hàng mới, tự chuyển sang Phiếu nhập để kiểm tra.
- Giữ nguyên ba loại giá, chiết khấu, nhà phân phối, tự điền điện thoại và nhập nhiều loại hàng.

## Dữ liệu

Không thay đổi Prisma schema, không có migration mới và không tác động dữ liệu Neon.

## Cập nhật

Sau khi chép đè gói v1.7.4 vào repository:

```powershell
Select-String -Path src\components\BulkStockReceiptModal.jsx -Pattern "mobileView|Chọn hàng|Phiếu nhập"
npm run build
git add .
git commit -m "fix: optimize stock receipt for mobile"
git push origin main
```

Chờ Render triển khai xong. Máy tính dùng `Ctrl + F5`; PWA điện thoại cần đóng hoàn toàn rồi mở lại. Bản đúng hiển thị `v1.7.4` và dòng `MOBILE STOCK`.

## Kiểm tra

- 12/12 kiểm thử tự động đạt.
- Frontend production build thành công.
