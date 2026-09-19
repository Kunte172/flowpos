# FlowPOS v2.13.0 – Excel, VietQR, hóa đơn và báo cáo lợi nhuận

## Nội dung cập nhật

- File nhập/xuất Excel có thêm cột `Trạng thái kinh doanh`.
  - Nhận `Đang kinh doanh` hoặc `Ngừng kinh doanh`.
  - Để trống khi cập nhật sản phẩm cũ: giữ nguyên trạng thái hiện tại.
  - Để trống khi tạo sản phẩm mới: mặc định đang kinh doanh.
- Đơn vị mặc định của sản phẩm mới là `Cái`.
  - Ô đơn vị trong file Excel có thể để trống.
  - Biểu mẫu thêm sản phẩm và tạo sản phẩm khi nhập kho đều mở sẵn với đơn vị `Cái`.
- Tăng cỡ chữ `Khách hàng`, `Thanh toán`, `Mã HĐ` và `Thời gian` để bằng cỡ số tiền tổng trên A4/A5.
  - Áp dụng cả bản xem trước trên web và PDF chia sẻ sang Canon PRINT.
  - Nội dung dài được phép xuống tối đa hai dòng để không mất chữ.
- Tạm ẩn tính năng hóa đơn điện tử khỏi giao diện.
  - Dữ liệu và API cũ vẫn được giữ để có thể tích hợp nhà cung cấp hợp pháp sau này.
- Chuyển nút `Cấu hình VietQR` sang trang `Nhân viên & quyền`.
  - Chỉ Chủ cửa hàng/Quản trị viên có quyền cấu hình mới thấy nút.
  - Cảnh báo thiếu cấu hình VietQR dẫn tới đúng trang này.
- Cảnh báo lợi nhuận có dữ liệu cũ thiếu giá nhập có thêm nút `Xem`.
  - Hiển thị hóa đơn, thời gian, mặt hàng, số lượng và doanh thu từng dòng.
  - Giới hạn 500 dòng mới nhất để giao diện không bị nặng.

## Tương thích dữ liệu

Phiên bản này không có migration mới và không thay đổi cấu trúc Neon. Dữ liệu sản phẩm, hóa đơn, tồn kho, nhân viên và cấu hình ngân hàng hiện tại được giữ nguyên.

## Kiểm tra trước khi đẩy Git

Tại thư mục gốc dự án:

```powershell
npm ci
npm run build

cd server
npm ci
npm run db:generate
npm test
cd ..
```

Kết quả chuẩn:

- Frontend production build thành công.
- Prisma Client tạo thành công.
- `27/27` kiểm thử đạt.
- `package.json` và `server/package.json` cùng là `2.13.0`.

## Cập nhật GitHub

```powershell
git switch main
git pull origin main

# Giải nén v2.13.0 và chép đè vào đúng repository trước bước này
git status
git add .
git commit -m "feat: release FlowPOS v2.13.0 operations update"
git push origin main
```

Kiểm tra commit đã chứa đúng file:

```powershell
git show --stat --oneline HEAD
git status
```

Sau khi push, `git status` phải báo nhánh đã đồng bộ với `origin/main` và working tree sạch.

## Triển khai Render

API có thay đổi báo cáo lợi nhuận nên cần triển khai lại cả API và frontend. Không cần chạy migration mới, nhưng có thể giữ nguyên Build Command an toàn hiện tại:

```text
npm ci && npm run db:generate && npm test && npm run db:deploy
```

Triển khai API trước, frontend sau. Khi frontend hoàn tất, đóng hẳn PWA/tab FlowPOS rồi mở lại để service worker nhận cache `v2.13.0`.

## Kiểm thử thủ công

1. **Excel**: tải File mẫu mới, kiểm tra cột trạng thái; nhập thử một sản phẩm đang bán và một sản phẩm ngừng bán. Sản phẩm ngừng bán phải còn trong Kho nhưng không xuất hiện ở Bán hàng.
2. **Đơn vị**: bấm Thêm hàng hóa; trường Đơn vị phải là `Cái`. Tạo hàng mới trong Nhập kho cũng phải có giá trị này.
3. **VietQR**: đăng nhập Chủ cửa hàng/Admin, mở Nhân viên & quyền, bấm Cấu hình VietQR và lưu thử. Trang Hóa đơn không còn nút cấu hình.
4. **Hóa đơn điện tử**: trang Hóa đơn không còn nút `HĐ điện tử`; các nút QR hóa đơn và In hóa đơn vẫn hoạt động.
5. **In**: xem/in thử cả A4 và A5; bốn dòng thông tin khách hàng/hóa đơn phải rõ, không mất chữ và có cỡ tương đương số tổng tiền.
6. **Báo cáo lợi nhuận**: nếu có cảnh báo thiếu giá nhập, bấm `Xem`; danh sách phải hiển thị đúng hóa đơn và mặt hàng liên quan.

