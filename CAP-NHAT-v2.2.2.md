# FlowPOS v2.2.2 — tinh chỉnh tiêu đề hóa đơn

## Thay đổi

- Tên cửa hàng trên hóa đơn được cố định thành **ĐẠI LÝ ĐĂNG HƯƠNG**.
- Bỏ dòng chữ **QR thanh toán chung** bên dưới QR ở phần tiêu đề.
- QR chung trên hóa đơn A5 giảm từ 27 mm xuống 22 mm.
- QR chung trên hóa đơn A4 giảm từ 34 mm xuống 27 mm.
- Thu hẹp cột QR để ba khối tên cửa hàng, QR và tiêu đề hóa đơn cân đối hơn.

## Tương thích

- Không có migration mới.
- Không thay đổi dữ liệu Neon, QR thanh toán chung, QR riêng từng hóa đơn, VietQR hay chức năng in A4/A5.
- Migration mới nhất vẫn là `20260901000000_item_discounts`.

## Cập nhật nhanh

Các file giao diện chính thay đổi:

```text
src/components/InvoiceDocument.jsx
src/index.css
```

Sau khi push GitHub, deploy frontend. API chỉ cần deploy lại nếu bạn chép đè toàn bộ gói. Trên tablet, đóng hoàn toàn PWA rồi mở lại để nhận cache `v2.2.2`.
