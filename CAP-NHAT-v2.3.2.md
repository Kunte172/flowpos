# Cập nhật FlowPOS v2.3.2

## Nội dung

- Sửa vùng cuộn cha làm giỏ hàng desktop không bám theo màn hình.
- Giỏ hàng giữ tiêu đề, tổng tiền và nút Thanh toán trong vùng nhìn; danh sách hàng cuộn riêng.
- Tìm kiếm sản phẩm theo từng từ, không cần nằm liền nhau và không phân biệt dấu tiếng Việt.
- Ví dụ `ong c1`, `ống c1` hoặc `c1 ong` đều tìm được sản phẩm `Ống 90 C1`.
- Giữ nguyên tự cuộn xuống cuối giỏ sau khi thêm sản phẩm.

## Dữ liệu

Bản này chỉ thay đổi frontend và kiểm thử, không có migration Prisma và không thay đổi dữ liệu Neon.

## Cập nhật GitHub

```powershell
npm run build
cd server
npm test
cd ..

git add .
git commit -m "fix: sticky POS cart and tokenized Vietnamese search"
git push origin main
```

Sau khi Render triển khai xong, tải lại trang bằng `Ctrl + F5`. Trên PWA, đóng hoàn toàn ứng dụng rồi mở lại để nhận service worker v2.3.2.
