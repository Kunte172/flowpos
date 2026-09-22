# FlowPOS v3.0.0 — Một đơn vị và số lượng thập phân

## Nội dung cập nhật

- Mỗi sản phẩm chỉ còn **một đơn vị** dùng chung cho tồn kho, nhập hàng, bán hàng và hóa đơn.
- Không còn đơn vị phụ, hệ số quy đổi hoặc lựa chọn đổi đơn vị trong giỏ hàng.
- Số lượng nhận số thập phân, ví dụ sản phẩm có đơn vị `Mét` có thể nhập và bán `1,5 Mét`.
- Bán hàng và nhập kho kiểm tra số lượng thập phân theo tồn kho thực tế.
- Giá nhập, giá bán và giá niêm yết tiếp tục hoạt động như bản trước, tính theo đơn vị duy nhất của sản phẩm.
- Excel chỉ còn cột `Đơn vị`; đã bỏ hai cột quy đổi.
- Cột `Trạng thái` trong Excel dùng giá trị ngắn `Bán` hoặc `Ngừng`.
- File Excel cũ dùng `Đang kinh doanh` hoặc `Ngừng kinh doanh` vẫn được chấp nhận khi nhập.

Ví dụ sản phẩm ống bán theo mét:

| Trường | Giá trị |
| --- | --- |
| Đơn vị | Mét |
| Giá bán | 10.000 |
| Tồn kho | 20,5 |
| Số lượng bán | 1,5 |

Sau khi bán, tồn kho còn `19 Mét` và hóa đơn ghi `1,5 Mét × 10.000 đ`.

## Cập nhật Git an toàn

Nếu đang ở nhánh chứa v3.0 cũ, hãy tạo điểm khôi phục trước:

```powershell
git status
git tag flowpos-before-v3.0-decimal-only
git branch backup/before-v3.0-decimal-only
```

Sau khi chép nội dung bản mới vào repository:

```powershell
npm ci
npm run build

cd server
npm ci
npm run db:generate
npm test
cd ..

git status
git add .
git commit -m "refactor: simplify v3 to one decimal unit"
git push origin HEAD
```

## Deploy Render và Neon

Deploy API trước, sau đó mới deploy frontend. Build Command của API cần có migration:

```text
npm ci && npm run db:generate && npm test && npm run db:deploy
```

Migration mới nhất:

```text
20260922000000_v300_decimal_quantities
```

Lịch sử migration `20260921000000_v300_multi_unit_decimal` được giữ nguyên để Neon đã từng chạy bản v3.0 thử nghiệm vẫn có thể cập nhật an toàn. Migration mới sẽ:

- giữ số lượng dưới dạng thập phân;
- chuẩn hóa các dòng hóa đơn thử nghiệm cũ về đơn vị duy nhất của sản phẩm;
- xóa đơn vị phụ, hệ số quy đổi và số lượng quy đổi;
- không xóa sản phẩm, hóa đơn, khách hàng hoặc lịch sử kho.

## Kiểm thử sau deploy

1. Tạo hoặc sửa sản phẩm: đặt `Đơn vị = Mét`, giá bán `10.000`, tồn kho `20,5`.
2. Vào Bán hàng, thêm sản phẩm và nhập số lượng `1,5`.
3. Xác nhận thành tiền là `15.000 đ`.
4. Thử nhập `20,501`; hệ thống phải báo vượt tồn kho.
5. Thanh toán đơn `1,5 Mét`; hóa đơn phải hiện đúng số lượng và đơn vị.
6. Mở Kho; tồn phải còn `19 Mét`.
7. Chuyển hóa đơn sang `Đã trả hàng`; tồn phải trở lại `20,5 Mét`.
8. Tải file Excel mẫu; xác nhận chỉ có một cột `Đơn vị` và cột `Trạng thái` chọn được `Bán/Ngừng`.
9. Nhập thử một dòng có tồn kho `12,5` và trạng thái `Bán`.
10. Nhập lại file cũ có trạng thái `Đang kinh doanh`; hệ thống vẫn phải nhận.

## Lưu ý khi đã nhập dữ liệu bằng bản v3.0 hai đơn vị

Sau khi cập nhật, mỗi sản phẩm giữ `Đơn vị` chính trước đây. Nếu muốn chuyển hẳn từ `Cây` sang `Mét`, cần sửa lại đơn vị, tồn kho và giá của sản phẩm theo mét trước khi tiếp tục bán. Không đổi riêng tên đơn vị mà không quy đổi tồn kho và giá tương ứng.
