# FlowPOS v2.12.1 – Tìm kiếm chính xác dấu và mã rút gọn

Đây là bản vá tìm kiếm trên nền `v2.12.0`; giữ nguyên các chức năng bán hàng, kho, hóa đơn, VietQR và dữ liệu Neon hiện tại.

## Nội dung đã triển khai

### Bán hàng và điều chỉnh giá

- Giá sản phẩm trong Kho vẫn được sửa độc lập như trước: giá niêm yết, giá nhập, chiết khấu nhập, giá bán và chiết khấu bán.
- Màn hình kiểm tra trước thanh toán có nút thẻ giá riêng cho từng mặt hàng.
- Có thể chọn giá tham chiếu là giá bán hoặc giá niêm yết.
- Có thể nhập giá cuối trực tiếp; hệ thống tự nhận diện tăng hoặc giảm bao nhiêu VND.
- Có thể tăng/giảm theo phần trăm hoặc VND.
- Điều chỉnh từng mặt hàng chỉ áp dụng cho hóa đơn đang tạo, không ghi đè giá trong Kho.
- Nếu giảm giá, hóa đơn in dòng `CK` nhỏ, đậm dưới đơn giá.
- Nếu tăng giá, hóa đơn chỉ in đơn giá cuối cùng và không in nội dung tăng giá.
- Chiết khấu toàn hóa đơn được thu gọn vào nút thẻ giá, hỗ trợ phần trăm, VND hoặc nhập trực tiếp số tiền khách cần trả.
- Mặc định phương thức thanh toán vẫn là Tiền mặt.

### Tìm kiếm và báo cáo

- Dùng chung logic tìm kiếm nhiều từ không liền nhau, mã hàng và chữ viết tắt.
- Nếu từ khóa có dấu, kết quả phải đúng dấu: `ống` không khớp sản phẩm ghi là `ong`. Nếu từ khóa không dấu, `ong` vẫn tìm được `Ống` nhưng không khớp giữa từ như `không`.
- Ví dụ: `ong c1` hoặc `ong 1` tìm được `Ống 90 C1`; `bxd` tìm được `Bánh xe đen`; `sp125` tìm được mã `SP000125`.
- Kết quả được xếp theo độ liên quan: tên chính xác, đầu tên, mã hàng, từ rời rồi chữ viết tắt.
- Tìm hóa đơn có từ khóa được thực hiện qua API trên tối đa 5.000 đơn gần nhất, thay vì chỉ 500 đơn đang tải trên giao diện.
- Cuối các ô tìm kiếm có nút `X` để xóa nhanh nội dung.
- Báo cáo tùy chọn dùng ngày bắt đầu và ngày kết thúc theo múi giờ Việt Nam, tối đa 366 ngày.
- File Excel báo cáo ghi rõ khoảng ngày đã chọn.

### VietQR và hóa đơn

- Cấu hình VietQR có thêm tên ngân hàng.
- Nếu dữ liệu cũ chưa có tên ngân hàng, hóa đơn tự hiển thị `BIDV`.
- Tên ngân hàng được in cùng chủ tài khoản và số tài khoản ở đầu hóa đơn A4/A5.
- QR mặc định ở đầu hóa đơn được dựng trực tiếp bằng SVG/lưới vector trong mã nguồn, không phụ thuộc tệp ảnh hoặc tải từ VietQR.
- Khi xuất PDF A4/A5, FlowPOS vẽ trực tiếp từng mô-đun QR lên canvas để giữ nét và tránh lỗi ảnh trắng/CORS trên tablet.
- QR riêng theo hóa đơn vẫn giữ nguyên chức năng ẩn/hiện và tự điền số tiền.
- Chỉ có một migration cộng thêm cột tùy chọn; không xóa hay đổi dữ liệu cũ.

### Nhật ký hoạt động

- OWNER có nút `Chọn để xóa`, chọn từng dòng hoặc toàn bộ trang rồi xóa hàng loạt.
- ADMIN và các vai trò khác không có quyền xóa nhật ký.
- Chính thao tác dọn nhật ký được ghi lại với số lượng bản ghi đã xóa.
- Nhật ký nhập Excel hiển thị tổng số dòng, số tạo mới, số cập nhật và số lỗi.
- Nhật ký nhập kho hiển thị số mặt hàng và tổng số lượng.
- Nhật ký tạo đơn hiển thị số mặt hàng, tổng số lượng và tổng tiền.
- Giao diện có bảng giải thích các thao tác có thể hoàn tác.

Các thao tác hỗ trợ hoàn tác an toàn:

| Đối tượng | Thao tác |
|---|---|
| Sản phẩm | Tạo, sửa, xóa |
| Khách hàng | Tạo, sửa, xóa |
| Hóa đơn | Xóa hóa đơn |

Hệ thống chỉ cho hoàn tác bản ghi mới nhất của đối tượng và chặn khi có nguy cơ làm sai tồn kho, trùng mã sản phẩm, trùng số điện thoại hoặc mâu thuẫn với giao dịch đã phát sinh.

## Chưa triển khai trong v2.12.1

| Mức độ | Yêu cầu | Lý do |
|---|---|---|
| Khó | Bán theo nhiều đơn vị và số lượng thập phân, ví dụ `1 cây = 4 m`, bán `4,5 m` | Phải bổ sung đơn vị cơ sở, hệ số quy đổi và đổi tồn kho/số lượng sang `Decimal`; ảnh hưởng Kho, POS, hóa đơn, Excel, báo cáo và hoàn tác. Nên phát hành riêng ở v3.0. |
| Khó | Hoàn tác một lần nhập Excel tới 5.000 dòng | Cần lưu ảnh chụp dữ liệu trước nhập và cơ chế thao tác bù theo lô. Bản này chỉ ghi rõ số tạo/cập nhật/lỗi, không cho hoàn tác cả lô. |
| Không nên | Hoàn tác xóa nhật ký, đổi quyền tài khoản, đổi cấu hình hoặc giao dịch tài chính đã phát sinh | Có thể phá tính truy vết hoặc tạo dữ liệu mâu thuẫn; nên thực hiện thao tác sửa/bù có nhật ký mới. |

## Migration Neon

Migration mới:

```text
20260912000000_v212_bank_name
```

Nội dung chỉ thêm trường:

```sql
ALTER TABLE "Store" ADD COLUMN "vietQrBankName" TEXT;
```

Không chạy SQL thủ công. Render API phải chạy `npm run db:deploy`.

## Kiểm thử trước khi push

Tại thư mục dự án:

```powershell
npm ci
npm run build

cd server
npm ci
npm run db:generate
npm test
cd ..
```

Kết quả của gói phát hành:

```text
Frontend production build: thành công
Prisma schema: hợp lệ
Tests: 25/25 đạt
```

## Commit và push GitHub

```powershell
git status
git add .
git commit -m "fix: release FlowPOS v2.12.1 precise Vietnamese search"
git push origin main
```

Nếu `git status` báo nhánh đang `ahead of origin/main by 1 commit`, không tạo commit mới; chỉ chạy:

```powershell
git push origin main
```

## Cấu hình Render API

Build Command:

```text
npm ci && npm run db:generate && npm test && npm run db:deploy
```

Start Command:

```text
npm start
```

Sau khi API triển khai thành công, health check phải báo migration:

```json
{
  "status": "ok",
  "database": "connected",
  "schema": "ready",
  "migration": "20260912000000_v212_bank_name"
}
```

Sau đó mới triển khai frontend, tải lại cứng trên máy tính hoặc đóng hoàn toàn rồi mở lại FlowPOS trên tablet.

## Kiểm thử thủ công v2.12.1

1. Trong Kho, sửa thử một sản phẩm và xác nhận vẫn sửa được ba mức giá như trước.
2. Tại Bán hàng, thêm sản phẩm rồi mở bước điều chỉnh giá.
3. Thử giảm giá theo `%`, `VND` và nhập giá cuối; kiểm tra tổng tiền và hóa đơn có dòng `CK`.
4. Thử tăng giá; kiểm tra hóa đơn chỉ in đơn giá cuối, không có dòng tăng giá.
5. Thử chiết khấu tổng hóa đơn theo `%`, `VND` và số tiền khách cần trả.
6. Tìm `ong c1`, `ong 1`, `ống`, `sp125`, chữ viết tắt tại các màn hình có ô tìm kiếm; xác nhận `ống` không khớp `ong`, `ong` không khớp `không`, rồi thử nút `X`.
7. Tạo báo cáo trong một khoảng ngày cụ thể và mở file Excel.
8. Vào cấu hình VietQR, chọn ngân hàng, lưu tên ngân hàng rồi xem trước/in A4 và A5.
9. Đăng nhập OWNER, vào Nhật ký, bật `Chọn để xóa`, chọn vài dòng và xóa.
10. Thử hoàn tác lần lượt một sản phẩm/khách hàng vừa sửa và một hóa đơn vừa xóa.
