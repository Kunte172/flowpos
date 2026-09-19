# FlowPOS v2.15.0 — Phân tích nhịp bán và tồn kho

## Nội dung mới

- Thêm tab `Báo cáo → Nhịp bán` với ba nhóm hành động:
  - Tín hiệu bán tốt.
  - Cần nhập sớm.
  - Chậm luân chuyển.
- Chọn chu kỳ phân tích 7, 30 hoặc 90 ngày.
- Tính các chỉ số theo từng mặt hàng:
  - Số lượng đã bán và số ngày phát sinh bán.
  - Tốc độ bán trung bình/ngày.
  - Nhu cầu dự kiến 7 ngày.
  - Số ngày tồn hiện tại có thể đáp ứng.
  - Tỷ lệ bán so với lượng bán cộng tồn hiện tại.
  - Số lượng nhập trong kỳ và gợi ý nhập tham khảo.
- Chỉ dùng hóa đơn `Đã hoàn thành`; hóa đơn `Đã trả hàng` không được tính vào nhu cầu.
- Có tìm kiếm tiếng Việt giống các màn hình FlowPOS khác và có nút xóa nhanh.
- Có nút xuất toàn bộ kết quả ra Excel.
- Giao diện bảng phù hợp máy tính bảng, có cột tên hàng cố định và tải thêm 50 dòng/lần.

## Cách FlowPOS tránh kết luận sai

- Cửa hàng dưới 21 ngày dữ liệu được ghi rõ là `Dữ liệu còn sơ bộ`.
- Không gọi mặt hàng là chậm luân chuyển trước 30 ngày.
- Mặt hàng tồn 1 chỉ được xem là có tín hiệu bán tốt khi có bán lặp lại hoặc bán đủ số lượng tối thiểu.
- Các tên/phân loại có dấu hiệu mùa vụ như quạt, áo mưa, máy sưởi được gắn nhãn `Mùa vụ?`.
- Hàng có dấu hiệu mùa vụ chỉ bắt đầu được xét chậm luân chuyển sau 90 ngày.
- Gợi ý nhập là nhu cầu tham khảo cho 7 ngày, không tự tạo phiếu nhập và không thay đổi tồn kho.

## Công thức tóm tắt

Điểm nhịp bán kết hợp:

- 55% sức bán theo số lượng trong kỳ.
- 25% tỷ lệ bán so với lượng bán cộng tồn hiện tại.
- 20% tần suất ngày có phát sinh bán.

Gợi ý nhập tham khảo:

```text
max(0, nhu cầu dự kiến 7 ngày + tồn tối thiểu - tồn hiện tại)
```

## Ảnh hưởng dữ liệu

- Không có migration mới.
- Không thêm, sửa hoặc xóa dữ liệu Neon.
- Chỉ đọc sản phẩm, hóa đơn hoàn thành và lịch sử nhập kho hiện có.
- Migration mới nhất vẫn là `20260919000000_v214_order_returns`.

## Cập nhật Git

Sau khi chép đè nội dung bản v2.15.0 vào repository:

```powershell
git status
git add .
git commit -m "feat: add inventory velocity analytics v2.15.0"
git push origin main
```

Nếu Git báo nhánh đang đi trước `origin/main` một commit và thư mục sạch, chỉ cần:

```powershell
git push origin main
```

## Cấu hình Render

API Build Command:

```text
npm ci && npm run db:generate && npm test && npm run db:deploy
```

API Start Command:

```text
npm start
```

Frontend Build Command:

```text
npm ci && npm run build
```

Nên để API deploy xong trước rồi mới deploy frontend, vì giao diện v2.15.0 cần endpoint mới:

```text
GET /api/reports/inventory-velocity?days=30
```

## Kiểm thử sau triển khai

1. Đăng nhập bằng Chủ cửa hàng, Quản trị viên, Quản lý hoặc Kế toán.
2. Mở `Báo cáo → Nhịp bán`.
3. Lần lượt chọn 7, 30 và 90 ngày; bảng phải tải lại và không báo lỗi.
4. Tìm một mặt hàng bằng tên không dấu hoặc mã sản phẩm.
5. Kiểm tra nút `x` xóa được nội dung tìm kiếm.
6. Đối chiếu một mặt hàng đã bán với hóa đơn `Đã hoàn thành`.
7. Đổi hóa đơn đó sang `Đã trả hàng`; tải lại báo cáo và xác nhận số lượng bán giảm tương ứng.
8. Kiểm tra sản phẩm hết hàng đã có lượt bán xuất hiện ở nhóm `Cần nhập sớm`.
9. Với cửa hàng mới dưới 30 ngày, nhóm `Chậm luân chuyển` không được tự gắn nhãn hàng tồn lâu.
10. Bấm `Xuất Excel` và mở file kết quả.

## Kết quả xác minh trước phát hành

- 31/31 kiểm thử đạt.
- Production build thành công.
- Prisma Client tạo thành công.
- Prisma schema hợp lệ.
- Không có migration mới.
