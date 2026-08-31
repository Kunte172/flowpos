# FlowPOS v2.2.0 — chiết khấu từng mặt hàng

## Thay đổi

- Sau khi bấm **Thanh toán**, FlowPOS mở màn hình **Kiểm tra & chiết khấu**.
- Mỗi mặt hàng có ba lựa chọn: không giảm, giảm theo `%`, hoặc giảm theo số tiền `VNĐ`.
- Có thêm chiết khấu toàn hóa đơn, được tính sau chiết khấu từng mặt hàng.
- Luôn hiển thị tiền hàng, tổng được giảm và số khách cần trả.
- Bấm **Tiếp tục thanh toán** mới chuyển tới bước chọn khách hàng, tiền mặt/VietQR và xác nhận.
- Có thể quay lại sửa chiết khấu trước khi tạo đơn.
- Máy chủ tự lấy giá bán hiện tại và tính lại toàn bộ chiết khấu; trình duyệt không được tự quyết định thành tiền.
- Hóa đơn A4/A5, chi tiết hóa đơn và báo cáo Excel lưu/hiển thị chiết khấu từng mặt hàng.

## Migration Neon

Migration mới:

```text
20260901000000_item_discounts
```

Migration chỉ thêm các cột chiết khấu và sao chép tạm tính cũ sang tiền hàng gốc. Không xóa hóa đơn, sản phẩm hoặc khách hàng hiện có.

Render API cần giữ Build Command:

```text
npm ci && npm run db:generate && npm test && npm run db:deploy
```

Deploy API trước. Health check đúng phải trả về:

```json
{
  "status": "ok",
  "database": "connected",
  "schema": "ready",
  "migration": "20260901000000_item_discounts"
}
```

Sau đó deploy frontend, đóng hoàn toàn PWA trên tablet rồi mở lại. Bản đúng hiển thị `v2.2.0` và `SMART DISCOUNT`.

## Kiểm tra nhanh

1. Thêm ít nhất hai mặt hàng vào giỏ.
2. Bấm **Thanh toán**.
3. Giảm một mặt hàng theo `%`, một mặt hàng theo `VNĐ`.
4. Thêm chiết khấu toàn hóa đơn.
5. Tiếp tục thanh toán và xác nhận bằng tiền mặt hoặc VietQR.
6. Mở hóa đơn vừa tạo, kiểm tra bản in A4 và A5.

Kết quả phát hành: 18/18 kiểm thử đạt, Prisma schema hợp lệ và production build thành công.
