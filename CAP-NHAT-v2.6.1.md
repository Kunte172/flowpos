# Cập nhật FlowPOS v2.6.1

## Lỗi đã sửa

Trên Chrome Android, thao tác xuất hóa đơn A5 có thể báo:

`Failed to execute 'toBlob' on 'HTMLCanvasElement': Tainted canvases may not be exported.`

Nguyên nhân là cách cũ chụp HTML qua SVG `foreignObject`. Chrome Android có thể đánh dấu canvas không an toàn khi hóa đơn chứa QR từ máy chủ ngoài.

Bản v2.6.1 bỏ hoàn toàn `foreignObject`. Hóa đơn được vẽ trực tiếp bằng Canvas 2D ở kích thước A5 300 DPI (`1748 × 2480 px`). QR được tải thành blob nội bộ trước khi vẽ, vì vậy ảnh hóa đơn có thể xuất và chia sẻ sang Canon PRINT.

## Cách cập nhật

```powershell
npm run build
git add .
git commit -m "fix: export safe A5 invoice canvas on Android"
git push origin main
```

Không có migration Prisma. Sau khi Render triển khai, đóng hoàn toàn Chrome/PWA rồi mở lại. Kiểm tra sidebar hiển thị `v2.6.1` trước khi thử in.

## Cách in

Chọn **In hóa đơn** → **A5** → **In hóa đơn** → chọn **Canon PRINT** trong bảng chia sẻ → chọn Output Size A5 → in trên giấy A5 thật.
