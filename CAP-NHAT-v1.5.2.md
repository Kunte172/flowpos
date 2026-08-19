# FlowPOS v1.5.2 — Sửa Render Blueprint

Menu trái hiển thị **v1.5.2** và dòng **Render Blueprint fix**.

## Sửa lỗi

Render báo:

```text
services[1].plan no such plan free for service type web
```

`services[1]` là `flowpos-app` với `runtime: static`. Static Site của Render không nhận trường instance `plan: free`; Static Site vốn được triển khai miễn phí theo loại dịch vụ. Bản này đã xóa `plan` riêng khỏi `flowpos-app`.

`flowpos-api` vẫn giữ:

```yaml
plan: free
```

vì API là Node Web Service và có sử dụng instance plan.

Sau khi push bản này lên GitHub, vào Render Blueprint và chọn **Retry** hoặc tạo lại Blueprint từ repository.
