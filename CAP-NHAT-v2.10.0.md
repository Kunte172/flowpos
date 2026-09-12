# FlowPOS v2.10.0 – Nhóm cập nhật dễ

## Đã triển khai

| STT | Yêu cầu | Kết quả |
|---:|---|---|
| 1 | Mặc định chọn tiền mặt khi thanh toán | Đã đặt `Tiền mặt` làm lựa chọn mặc định và tự trở về tiền mặt sau mỗi giao dịch thành công. |
| 2 | Bỏ báo cáo lượng tồn thấp | Đã bỏ khối “Sản phẩm có lượng tồn thấp” khỏi trang Báo cáo. Cảnh báo tồn kho ở Tổng quan vẫn hoạt động. |
| 3 | Lọc và sắp xếp Kho | Đã thêm lọc theo nhóm hàng, sắp xếp mã A–Z, mã Z–A và tên A–Z. |
| 4 | Bỏ nhà phân phối và số điện thoại | Đã bỏ khỏi giao diện nhập kho, thêm/sửa hàng và mẫu nhập/xuất Excel. Cột dữ liệu cũ trong Neon được giữ để tránh migration phá dữ liệu. |
| 5 | Tinh giản giao diện | Sidebar chỉ còn FlowPOS và `v2.10.0`; bỏ dòng phụ dưới bốn thẻ Tổng quan và dưới cảnh báo tồn kho. |
| 6 | Tinh giản hộp thoại in | Chỉ giữ tiêu đề, hai lựa chọn A4/A5 và các nút thao tác. Thông báo lỗi khi tạo/in file vẫn được giữ để chẩn đoán. |
| 7 | Cập nhật mẫu Excel | Mẫu mới còn 11 cột, không còn nhà phân phối/số điện thoại và giữ quy tắc tự tạo mã `SP000001`. |

## Bảng yêu cầu xử lý sau

| STT | Mức độ | Yêu cầu | Lý do chưa làm trong v2.10.0 | Hướng xử lý đề xuất |
|---:|---|---|---|---|
| 1 | Trung bình | Tăng/giảm giá theo phần trăm dựa trên giá niêm yết hoặc giá bán | Cần chốt giá gốc tham chiếu, quy tắc làm tròn và quyền được sửa giá để không làm sai lợi nhuận. | Tạo hộp thoại điều chỉnh hàng loạt, có bản xem trước và nhật ký thay đổi. |
| 2 | Trung bình | Thêm tên ngân hàng vào hóa đơn | Cần bổ sung cấu hình cửa hàng, API và đồng bộ cả bản in A4/A5. | Thêm trường tùy chọn, chỉ hiện khi có dữ liệu; migration cộng thêm, không phá dữ liệu cũ. |
| 3 | Trung bình | Tìm kiếm viết tắt và tìm theo mã hàng | Tìm mã đã có ở một số màn hình, nhưng viết tắt cần bộ tách từ và quy tắc xếp hạng để tránh kết quả sai. | Dùng chỉ mục tìm kiếm chung gồm tên không dấu, chữ cái đầu, mã và nhóm hàng. |
| 4 | Trung bình | Chọn khoảng từ ngày đến ngày khi tạo báo cáo | Cần sửa API thống kê, múi giờ, truy vấn tổng hợp và trạng thái bộ lọc trên giao diện. | Dùng ngày bắt đầu/kết thúc theo múi giờ cửa hàng, đặt giới hạn khoảng thời gian và kiểm thử cuối ngày. |
| 5 | Trung bình | Xóa nhật ký hoạt động | Nhật ký là dữ liệu kiểm soát; xóa tùy ý làm mất khả năng truy vết. | Chỉ OWNER được dọn các bản ghi quá hạn, ghi lại chính thao tác dọn nhật ký và có xác nhận hai bước. |
| 6 | Khó | Bán theo nhiều đơn vị và số lượng thập phân, ví dụ `1 cây = 4 m`, bán `4,5 m` | Ảnh hưởng cấu trúc sản phẩm, tồn kho, giá, giỏ hàng, hóa đơn, Excel, báo cáo và hoàn tác. Dùng số thực thông thường có thể gây sai số tồn kho. | Tạo đơn vị cơ sở + hệ số quy đổi; lưu tồn/số lượng bằng `Decimal`; chọn đơn vị tại POS; quy đổi mọi giao dịch về đơn vị cơ sở. Nên phát hành riêng ở v3.0 và chạy migration có kiểm thử dữ liệu. |
| 7 | Khó/không nên làm toàn bộ | Hoàn tác mọi loại hoạt động trong nhật ký | Nhiều sự kiện không có đủ trạng thái trước khi thay đổi; hoàn tác tài chính hoặc quyền tài khoản có thể tạo dữ liệu mâu thuẫn. | Chỉ cho hoàn tác danh sách hành động an toàn, mỗi loại có kiểm tra điều kiện; các hành động còn lại dùng thao tác bù trừ thay vì đảo ngược trực tiếp. |

## Kiểm tra kỹ thuật

- 23/23 kiểm thử đạt.
- Production build thành công.
- Prisma schema hợp lệ.
- Không có migration mới và không thay đổi dữ liệu Neon.

## Cập nhật GitHub và Render

Sau khi chép nội dung bản v2.10.0 vào repository:

```powershell
npm ci
npm run build

cd server
npm ci
npm test
cd ..

git add .
git commit -m "feat: release FlowPOS v2.10.0 easy updates"
git push origin main
```

Render triển khai lại frontend và API theo cấu hình hiện tại. Vì bản này không có migration mới nên không cần thao tác thủ công với Neon.
