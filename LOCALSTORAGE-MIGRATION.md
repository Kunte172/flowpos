# Chuyển dữ liệu localStorage lên Neon

Dữ liệu của phiên bản FlowPOS cũ nằm trong trình duyệt theo các khóa:

- `flowpos.<storeId>.products`
- `flowpos.<storeId>.orders`
- `flowpos.<storeId>.customers`

`localStorage` bị giới hạn theo tên miền. Trang đã triển khai trên Render không thể tự đọc dữ liệu của `http://localhost:5173`, vì vậy sử dụng một trong hai cách dưới đây.

## Cách 1: Chạy bản mới tại đúng localhost cũ

1. Không xóa dữ liệu trang web trong trình duyệt.
2. Chạy bản cập nhật bằng `npm run dev` để vẫn mở tại `http://localhost:5173`.
3. Ngay trên màn hình đăng nhập, chọn **Tải dữ liệu cũ thành JSON**. Bước này không cần kết nối backend.
4. Đăng nhập FlowPOS trên Render bằng tài khoản Chủ cửa hàng.
5. Mở **Nhân viên & phân quyền**, chọn tệp JSON vừa tải và kiểm tra số lượng.
6. Chọn **Đưa dữ liệu lên Neon**.

## Cách 2: Chuyển bằng tệp JSON

1. Tại localhost cũ, dùng nút **Sao lưu JSON** để tải tệp.
2. Mở FlowPOS trên Render và đăng nhập tài khoản Chủ cửa hàng.
3. Vào **Nhân viên & phân quyền**, chọn **Chọn tệp JSON**.
4. Kiểm tra số lượng và chọn **Đưa dữ liệu lên Neon**.

## Quy tắc nhập dữ liệu

- Chỉ vai trò `OWNER` được phép nhập.
- Sản phẩm trùng SKU được cập nhật theo dữ liệu local.
- Khách hàng trùng tên được cập nhật theo dữ liệu local.
- Đơn hàng trùng mã trong cùng cửa hàng được bỏ qua, nên có thể chạy lại an toàn.
- Đơn hàng cũ không làm trừ tồn kho lần nữa.
- Dòng đơn hàng không tìm thấy sản phẩm tương ứng được bỏ qua, nhưng tổng tiền và thông tin đơn vẫn được giữ.
- Dữ liệu của cửa hàng được xác định từ phiên đăng nhập; frontend không được tự gửi `storeId` đích.

Sau khi kiểm tra dữ liệu trên Neon đầy đủ, có thể xóa localStorage cũ trong trình duyệt. Nên giữ tệp JSON sao lưu ít nhất vài ngày trước khi xóa.
