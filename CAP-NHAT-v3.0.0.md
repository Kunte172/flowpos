# FlowPOS v3.0.0 — Đơn vị quy đổi và số lượng thập phân

## Nội dung mới

- Mỗi sản phẩm có một **đơn vị chính** để quản lý tồn kho và giá, ví dụ `Cây`.
- Có thể khai báo thêm một **đơn vị bán quy đổi**, ví dụ `Mét`, cùng hệ số `1 Cây = 4 Mét`.
- Tại Bán hàng, nhân viên chọn `Cây` hoặc `Mét` ngay trong từng dòng giỏ hàng.
- Số lượng bán và tồn kho hỗ trợ tối đa 3 chữ số thập phân trên giao diện.
- Giá của đơn vị quy đổi được FlowPOS tự tính từ giá của đơn vị chính.
- Hóa đơn lưu đúng số lượng, đơn vị và đơn giá khách đã mua.
- Kho luôn trừ theo đơn vị chính. Bán `4,5 Mét` với hệ số `4` sẽ trừ `1,125 Cây`.
- Trả hàng và chuyển lại trạng thái hoàn thành dùng đúng số lượng đã quy đổi.
- Báo cáo nhịp bán và gợi ý nhập hàng quy toàn bộ số lượng về đơn vị chính, không cộng lẫn `Cây` và `Mét`.
- File Excel mẫu và chức năng nhập/xuất Excel có thêm `Đơn vị bán quy đổi`, `Hệ số quy đổi`.

Sản phẩm không khai báo đơn vị quy đổi hoạt động như trước. Toàn bộ dữ liệu cũ được giữ nguyên với hệ số mặc định là `1`.

## Cách khai báo

Ví dụ sản phẩm ống:

| Trường | Giá trị |
| --- | --- |
| Đơn vị chính | Cây |
| Giá bán | 40.000 |
| Tồn kho | 10 |
| Đơn vị bán quy đổi | Mét |
| Hệ số quy đổi | 4 |

Kết quả:

- Tồn có thể bán: `10 Cây` hoặc `40 Mét`.
- Giá tự tính: `40.000 đ/Cây` hoặc `10.000 đ/Mét`.
- Bán `4,5 Mét`: thành tiền `45.000 đ`, kho còn `8,875 Cây`.

## Cập nhật GitHub

Sao lưu nhánh hiện tại trước khi chép đè bản v3.0.0:

```powershell
git switch main
git pull origin main
git tag flowpos-v2.15.0-before-v3.0.0
git branch backup/v2.15.0

# Chép nội dung bản v3.0.0 vào repository

npm ci
npm run build

cd server
npm ci
npm run db:generate
npm test
cd ..

git add .
git commit -m "feat: add multi-unit decimal sales v3.0.0"
git push origin main
```

## Deploy Render và Neon

Deploy API trước, sau đó mới deploy frontend. Build Command của API phải giữ bước migration:

```text
npm ci && npm run db:generate && npm test && npm run db:deploy
```

Migration mới:

```text
20260921000000_v300_multi_unit_decimal
```

Migration chỉ:

- đổi các trường số lượng từ số nguyên sang số thập phân;
- thêm đơn vị quy đổi và hệ số;
- thêm số lượng gốc cho từng dòng hóa đơn;
- tự điền số lượng gốc cho hóa đơn cũ;
- giữ tương thích trong thời gian Render chuyển từ API cũ sang API mới.

Không xóa sản phẩm, hóa đơn, lịch sử kho hoặc dữ liệu khách hàng.

## Kiểm thử sau deploy

1. Mở một sản phẩm, đặt `Đơn vị chính = Cây`, `Đơn vị bán quy đổi = Mét`, `Hệ số = 4`, giá bán `40.000`, tồn `10`.
2. Vào Bán hàng, thêm sản phẩm vào giỏ.
3. Chọn đơn vị `Mét`; xác nhận giá hiển thị `10.000 đ/Mét` và tồn có thể bán `40 Mét`.
4. Nhập số lượng `4,5`; hệ thống phải chấp nhận.
5. Thử nhập `40,001`; hệ thống phải báo vượt tồn kho.
6. Thanh toán đơn `4,5 Mét`; hóa đơn phải hiện `4,5 Mét × 10.000 đ`.
7. Mở Kho; tồn phải còn `8,875 Cây`.
8. Chuyển hóa đơn sang `Đã trả hàng`; tồn phải về `10 Cây`.
9. Chuyển lại `Đã hoàn thành`; tồn phải lại là `8,875 Cây`.
10. Xuất và nhập thử Excel với hai cột quy đổi; dòng chỉ nhập một trong hai cột phải bị chặn và báo lỗi.

## Lưu ý

- Giá nhập, giá bán, giá niêm yết và tồn kho luôn được khai báo theo đơn vị chính.
- Phiếu nhập kho cũng nhập theo đơn vị chính.
- Chỉ được khai báo một đơn vị bán quy đổi cho mỗi sản phẩm trong v3.0.0.
- Không hạ API về v2.15 sau khi đã deploy migration v3.0. Nếu cần khôi phục giao diện, giữ API v3.0 để dữ liệu số lượng thập phân tiếp tục được xử lý đúng.
