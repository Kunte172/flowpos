# Cập nhật FlowPOS v2.4.1

## Nội dung

- Xóa nút `Cài FlowPOS trên tablet` khỏi sidebar.
- Xóa ô tìm kiếm chung trên thanh trên cùng vì chưa có chức năng thực tế.
- Giữ nguyên nút đóng/mở sidebar và giao diện tối ưu cho tablet 11 inch.
- Giữ nguyên ô tìm kiếm riêng có chức năng tại Bán hàng, Kho, Khách hàng và các màn hình liên quan.
- Manifest và service worker vẫn được giữ để những thiết bị đã cài PWA tiếp tục hoạt động.

## Dữ liệu

Bản này chỉ thay đổi frontend và kiểm thử, không có migration Prisma và không thay đổi dữ liệu Neon.

```powershell
npm run build
cd server
npm test
cd ..

git add .
git commit -m "refactor: remove tablet install button and topbar search"
git push origin main
```

Sau khi Render triển khai, tải mới trang. PWA đã cài cần đóng hoàn toàn rồi mở lại để nhận service worker v2.4.1.
