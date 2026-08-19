# Cập nhật FlowPOS v1.6.0 an toàn

## Phạm vi nâng cấp

- Hoàn tác sau khi xóa sản phẩm hoặc khách hàng.
- Phân trang sản phẩm 20/50/100 dòng.
- Nhập Excel tối đa 5.000 sản phẩm, xử lý theo lô 200 dòng.
- Nhà phân phối không bắt buộc và chỉ hiển thị trong chi tiết sản phẩm.
- Bán hàng chỉ còn Tiền mặt hoặc QR ngân hàng; QR có nút làm mới.
- QR trong quản lý hóa đơn mặc định ẩn.
- Khách hàng có thêm/sửa/xóa/hoàn tác.
- Bỏ khối chuyển dữ liệu JSON khỏi Nhân viên & quyền.
- Báo cáo tùy chọn 1–366 ngày, lọc cơ bản và xuất Excel.
- Bản nháp dữ liệu hóa đơn điện tử và xuất JSON để tích hợp nhà cung cấp.

## Nguyên tắc tương thích ngược

Migration `20260818000000_feature_upgrade` chỉ **thêm cột và index**, không xóa hoặc đổi tên dữ liệu cũ:

- Khách hàng cũ được đặt `isActive = true`.
- Hóa đơn cũ được đặt `eInvoiceStatus = NONE`.
- Sản phẩm cũ không bị thay đổi.
- Hóa đơn có phương thức `Chuyển khoản` vẫn xem và báo cáo được; chỉ đơn mới không còn lựa chọn này.
- Nếu quay lại mã v1.5.2, các cột mới vẫn có thể giữ nguyên vì v1.5.2 sẽ bỏ qua chúng.

Không chạy `prisma migrate reset`, không xóa migration cũ và không sửa nội dung migration đã chạy trên Neon.

## 1. Tạo điểm khôi phục Git

Chạy ở thư mục gốc dự án đang hoạt động:

```powershell
git status
git add .
git commit -m "chore: checkpoint before v1.6.0"
git tag flowpos-v1.5.2-backup
git branch backup/v1.5.2
git switch -c upgrade/v1.6.0
```

Nếu Git báo không có thay đổi, vẫn có thể tạo tag và branch backup.

## 2. Sao lưu Neon

Trước khi deploy API:

1. Mở Neon Console và chọn đúng project/branch đang dùng.
2. Tạo một branch mới từ branch production, đặt tên `backup-before-v1.6.0`.
3. Xác nhận `DATABASE_URL` và `DIRECT_URL` trên Render vẫn trỏ về cùng branch production.

Không dán chuỗi kết nối Neon vào GitHub hoặc tệp `.env` được commit.

## 3. Kiểm tra cục bộ

```powershell
npm ci
npm run build
cd server
npm ci
npm run db:generate
npm test
cd ..
```

Không chạy `npm run db:migrate` với URL Neon production. Lệnh đó dùng cho môi trường phát triển.

## 4. Đưa mã lên GitHub

```powershell
git add .
git commit -m "feat: upgrade FlowPOS to v1.6.0"
git push -u origin upgrade/v1.6.0
```

Kiểm tra thay đổi trên GitHub, sau đó hợp nhất vào `main`:

```powershell
git switch main
git pull
git merge --no-ff upgrade/v1.6.0
git push origin main
```

Không dùng `git push --force`.

## 5. Deploy API trước

Render Web Service API phải có:

```text
Root Directory: server
Build Command: npm ci && npm run db:generate && npm test && npm run db:deploy
Start Command: npm start
Health Check Path: /api/health
```

Chọn `Manual Deploy > Clear build cache & deploy`. Trong log cần thấy migration:

```text
20260818000000_feature_upgrade
```

Kiểm tra:

```text
https://<api-cua-ban>.onrender.com/api/health
```

Kết quả đúng:

```json
{
  "status": "ok",
  "database": "connected",
  "schema": "ready",
  "migration": "20260818000000_feature_upgrade"
}
```

## 6. Deploy frontend sau

Sau khi API healthy, deploy Static Site. Biến môi trường:

```text
VITE_API_URL=https://<api-cua-ban>.onrender.com
```

Chọn `Manual Deploy > Clear build cache & deploy`, sau đó tải lại bằng `Ctrl + F5`.

## 7. Kiểm tra sau cập nhật

1. Đăng nhập bằng tài khoản Owner hiện tại.
2. Mở Kho & vật tư, kiểm tra phân trang và chi tiết nhà phân phối.
3. Thử xóa một sản phẩm thử nghiệm rồi bấm Hoàn tác.
4. Nhập một file Excel nhỏ trước khi nhập file lớn.
5. Tạo khách hàng, sửa, xóa và hoàn tác.
6. Tạo đơn Tiền mặt và QR; kiểm tra nút Làm mới QR.
7. Mở hóa đơn; QR phải ẩn đến khi bấm Hiện QR.
8. Mở Báo cáo > Tạo báo cáo và xuất Excel.
9. Lưu bản nháp HĐĐT và xuất JSON thử nghiệm.

## 8. Khôi phục khi frontend/API có lỗi

Có thể rollback mã Render/Git về tag cũ mà **không rollback database**:

```powershell
git switch -c hotfix/rollback-v1.5.2 flowpos-v1.5.2-backup
git push -u origin hotfix/rollback-v1.5.2
```

Các cột mới là bổ sung tương thích ngược, vì vậy giữ migration đã áp dụng an toàn hơn việc xóa cột. Sau khi sửa lỗi, deploy lại v1.6.0.

## Lưu ý về hóa đơn điện tử

FlowPOS v1.6.0 chỉ tạo **bản nháp dữ liệu HĐĐT**. Tệp JSON chưa có mã cơ quan thuế, chưa ký số và không tự trở thành hóa đơn điện tử hợp pháp. Để phát hành thật cần tài khoản, chứng thư/cấu hình và API của tổ chức cung cấp giải pháp HĐĐT phù hợp quy định hiện hành.
