# FlowPOS v2.14.0 – Hoàn thành và trả hàng

## Nội dung cập nhật

- Hóa đơn chỉ còn hai trạng thái:
  - `Đã hoàn thành`.
  - `Đã trả hàng`.
- Hóa đơn mới mặc định là `Đã hoàn thành`.
- Trang Hóa đơn mặc định chỉ hiển thị đơn đã hoàn thành; bộ lọc cho phép chuyển sang danh sách đã trả hàng.
- Khi chuyển sang `Đã trả hàng`, FlowPOS yêu cầu xác nhận rồi thực hiện trong một transaction:
  - Cộng toàn bộ số lượng của hóa đơn lại kho.
  - Loại giá trị hóa đơn khỏi doanh thu.
  - Giảm tổng chi tiêu và số đơn của khách hàng liên quan.
  - Ghi hoạt động đổi trạng thái vào Nhật ký.
- Có thể chuyển hóa đơn trả hàng về `Đã hoàn thành`:
  - Hệ thống trừ lại tồn kho.
  - Khôi phục doanh thu và số liệu khách hàng.
  - Chặn thao tác nếu tồn kho không đủ.
- Báo cáo và Tổng quan chỉ tính doanh thu/lợi nhuận của hóa đơn đã hoàn thành.
- Báo cáo tùy chỉnh có bộ lọc hoàn thành, trả hàng hoặc tất cả; hiển thị riêng giá trị trả hàng.
- Xóa hóa đơn là xóa vĩnh viễn khỏi database:
  - Không cộng sản phẩm lại kho.
  - Hóa đơn bị loại khỏi doanh thu và số liệu khách hàng.
  - Không thể hoàn tác từ Nhật ký.
  - Nhật ký vẫn lưu thông tin tóm tắt để đối chiếu.

## Migration Neon bắt buộc

Migration mới:

```text
20260919000000_v214_order_returns
```

Migration thực hiện:

- `Đã hủy` cũ → `Đã trả hàng`.
- Các trạng thái cũ còn lại → `Đã hoàn thành`.
- Đặt mặc định database là `Đã hoàn thành`.
- Chặn database nhận trạng thái ngoài hai giá trị hợp lệ.

Nên tạo Neon backup/branch trước khi deploy. Migration không xóa hóa đơn hiện có, nhưng có chuẩn hóa trường trạng thái.

## Kiểm tra trước khi đẩy Git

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
- Prisma schema hợp lệ và client tạo thành công.
- `28/28` kiểm thử đạt.
- Frontend/API cùng phiên bản `2.14.0`.

## Cập nhật GitHub

```powershell
git switch main
git pull origin main

# Giải nén v2.14.0 và chép đè vào repository
git status
git add .
git commit -m "feat: release FlowPOS v2.14.0 order returns"
git push origin main
```

## Triển khai Render

Triển khai API trước. Build Command phải giữ nguyên bước `db:deploy`:

```text
npm ci && npm run db:generate && npm test && npm run db:deploy
```

Health check sau khi API triển khai thành công phải trả về:

```json
{
  "status": "ok",
  "database": "connected",
  "schema": "ready",
  "migration": "20260919000000_v214_order_returns"
}
```

Sau đó mới triển khai frontend và đóng hoàn toàn PWA/tab FlowPOS trước khi mở lại.

## Kiểm thử thủ công

1. Bán một đơn thử; hóa đơn mới phải có trạng thái `Đã hoàn thành`.
2. Ghi lại tồn kho, doanh thu và số liệu khách hàng của đơn.
3. Chuyển hóa đơn sang `Đã trả hàng` và xác nhận.
4. Kiểm tra tồn kho được cộng lại; doanh thu và số liệu khách hàng giảm tương ứng.
5. Chọn bộ lọc `Đã trả hàng`; hóa đơn vừa trả phải xuất hiện.
6. Thử chuyển lại `Đã hoàn thành`; tồn kho phải bị trừ lại. Nếu kho không đủ, hệ thống phải chặn.
7. Tạo một hóa đơn thử khác rồi xóa; hóa đơn biến mất vĩnh viễn nhưng tồn kho không được cộng lại.
8. Mở Nhật ký; hoạt động xóa hóa đơn không được có icon hoàn tác.
9. Mở Báo cáo; doanh thu chỉ tính đơn hoàn thành và hiển thị riêng giá trị trả hàng khi chọn bộ lọc phù hợp.

