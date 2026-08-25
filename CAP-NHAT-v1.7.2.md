# FlowPOS v1.7.2 — Sửa trang bán hàng responsive

## Đã sửa

- Card sản phẩm nhỏ và đồng đều, không còn kéo ngang toàn màn hình.
- Điện thoại hiển thị 2 card mỗi hàng; tablet và desktop tự tăng số cột.
- Card bán hàng chỉ còn: tên sản phẩm, số lượng tồn và giá bán.
- Đã ẩn mã sản phẩm, đơn vị, nhà phân phối và giá nhập/giá vốn khỏi card POS.
- Ô tìm kiếm chỉ hiển thị nội dung hướng dẫn “Tìm tên sản phẩm”; vẫn có thể tìm bằng mã nếu cần.
- Chỉ dựng 40 sản phẩm đầu tiên; nút **Xem thêm** tải tiếp từng nhóm 40 để giảm lag với kho lớn.
- Trên màn hình nhỏ, giỏ hàng không còn nằm sau danh sách sản phẩm.
- Thêm thanh giỏ cố định phía dưới, hiển thị số mặt hàng và tổng tiền.
- Bấm **Xem giỏ** mở bảng giỏ hàng trượt từ dưới lên, có tăng/giảm/xóa và nút **Thanh toán**.
- Thêm vùng an toàn cho cạnh dưới iPhone/PWA.
- Thêm mã giao dịch dự phòng cho trình duyệt điện thoại cũ không hỗ trợ `crypto.randomUUID()`.

## Cơ sở dữ liệu

Không thay đổi Prisma schema và không có migration mới. Không cần cập nhật dữ liệu Neon.

## Cập nhật nhanh đúng file

Chép file mới vào đúng vị trí:

```text
src/pages/PosPage.jsx
```

Nếu dùng toàn bộ gói v1.7.2, chép đè tất cả file nhưng không xóa `.git` và không ghi đè `.env`.

## Kiểm tra và push GitHub

```powershell
git status
git add src/pages/PosPage.jsx src/components/Sidebar.jsx public/sw.js package.json package-lock.json server/package.json server/package-lock.json server/test/core.test.js CAP-NHAT-v1.7.2.md
git commit -m "fix: responsive compact mobile POS"
git push origin main
```

Nếu Git báo `nothing to commit`, kiểm tra file thực tế:

```powershell
Select-String -Path src\pages\PosPage.jsx -Pattern "showMobileCart|grid-cols-2|Tìm tên sản phẩm"
git show --name-only --oneline HEAD
```

Kết quả đầu tiên phải tìm thấy cả ba chuỗi. Nếu không có, bạn chưa chép file v1.7.2 vào đúng repository.

## Kiểm tra Render

1. Chờ Static Site `flowpos-app` deploy commit mới thành công.
2. Trên máy tính nhấn `Ctrl + F5`.
3. Trên điện thoại đóng hoàn toàn PWA rồi mở lại.
4. Nếu vẫn thấy `v1.7.1`, xóa PWA khỏi màn hình chính, mở URL Render bằng trình duyệt và cài lại.
5. Bản đúng phải hiển thị `v1.7.2` và dòng `MOBILE POS` ở thanh bên.

## Kết quả kiểm tra

- 11/11 kiểm thử đạt.
- Frontend production build thành công.
- Không còn chuỗi `NPP:` hoặc `Giá nhập` trong `PosPage.jsx`.
