# FlowPOS v2.9.1 - mã sản phẩm SP + 6 chữ số

- Đổi mã sản phẩm tự động thành `SP` + 6 chữ số.
- Dải mã mới: `SP000001` đến `SP999999`.
- Chỉ tự động cấp mã khi người dùng để trống.
- Mã người dùng nhập thủ công vẫn được giữ nguyên và chuẩn hóa chữ hoa.
- File Excel mẫu và hướng dẫn nhập Excel đã cập nhật sang `SP000001`.
- Không thay đổi giá, tồn kho, hóa đơn, báo cáo hoặc nghiệp vụ khác.
- Không cần migration database.

```powershell
npm run build
cd server
npm test
cd ..

git add .
git commit -m "fix: use six digit automatic product SKU"
git push origin main
```
