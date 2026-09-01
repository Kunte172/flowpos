# FlowPOS v2.2.3 — vùng in an toàn và chữ đậm

## Thay đổi

- Tăng lề A4 từ 10 mm lên 12 mm; vùng nội dung an toàn rộng 186 mm.
- Tăng lề A5 từ 5 mm lên 8 mm; vùng nội dung an toàn rộng 132 mm.
- Chữ trên hóa đơn khi in luôn có opacity 100%.
- Nội dung dùng độ đậm tối thiểu 600; tiêu đề, giá trị quan trọng và tổng cộng dùng 800.
- Đường viền bảng dày và đậm hơn.
- Hàng tiêu đề và tổng cộng dùng nền cam đậm hơn.
- Các dòng chẵn trong bảng có nền xám để dễ theo dõi.
- Bảng nhiều mặt hàng được phép sang trang; hàng tiêu đề tự lặp lại ở trang tiếp theo.
- Khối tiêu đề, thông tin hóa đơn, thành tiền bằng chữ, QR và chữ ký không bị tách đôi giữa hai trang.

## Khi in

Trong hộp thoại in của Chrome/Edge:

1. Chọn đúng A4 hoặc A5.
2. Đặt tỷ lệ `100%`.
3. Chọn lề `Default/Mặc định`.
4. Bật `Background graphics/Đồ họa nền` để in màu nền bảng.
5. Tắt `Headers and footers/Đầu trang và chân trang`.

## Tương thích

- Không có migration mới.
- Không thay đổi dữ liệu Neon, thanh toán, QR hoặc nội dung hóa đơn.
- Chỉ cần deploy frontend nếu repository đã có đầy đủ v2.2.2.
