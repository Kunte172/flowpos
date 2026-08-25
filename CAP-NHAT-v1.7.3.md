# FlowPOS v1.7.3 — Thu gọn công cụ Excel

- Card **Cập nhật kho bằng Excel** được thay bằng nút nhỏ **Nhập/Xuất Excel** khi trang vừa mở.
- Bấm nút mới hiển thị File mẫu, Xuất Excel và Nhập Excel.
- Có nút **Thu gọn** để đóng công cụ.
- Giữ nguyên giới hạn 5.000 sản phẩm/file, xem trước lỗi và đối chiếu bằng SKU.
- Không thay đổi Prisma schema, không có migration Neon.

## Cập nhật Git

Sau khi chép đè gói mới vào repository:

```powershell
Select-String -Path src\components\ProductExcelTools.jsx -Pattern "Nhập/Xuất Excel|Thu gọn"
npm run build
git add .
git commit -m "feat: collapse Excel inventory tools"
git push origin main
```

Chờ Render deploy xong rồi nhấn `Ctrl + F5`. Trên PWA điện thoại, đóng hoàn toàn ứng dụng và mở lại. Bản đúng hiển thị `v1.7.3`.
