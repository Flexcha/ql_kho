# Sprint 2 Quản lý đơn hàng

Sprint 2 mở rộng quản lý sản phẩm bằng chức năng tạo, tra cứu, xem chi tiết và xử lý đơn hàng.

## Chạy dự án

1. Trong thư mục backend, chạy `npm install`. Nếu chưa có `.env`, sao chép từ `.env.example`. Đặt `SPRINT_VERSION=2`, sau đó chạy `npm start`.
2. Trong thư mục frontend, chạy `npm install`. Nếu chưa có `.env`, sao chép từ `.env.example`. Đặt `VITE_SPRINT_VERSION=2`, sau đó chạy `npm run dev`.
3. Mở địa chỉ Vite hiển thị, đăng nhập và chọn **Đơn hàng**. Backend Sprint 2 dùng cổng 3001. Giữ `PORT` trong backend và `VITE_API_PORT` trong frontend giống nhau, sau đó khởi động lại cả hai khi đổi cổng. Khi chạy Vite, frontend gọi API qua đường dẫn `/api` trên cùng địa chỉ và Vite chuyển tiếp đến backend.

## Chức năng

- Tạo đơn với thông tin khách hàng, địa chỉ giao hàng và nhiều sản phẩm. Giá được lấy từ dữ liệu sản phẩm khi lưu. Mỗi dòng lưu tên và giá tại thời điểm đặt hàng.
- Tìm theo mã đơn, tên hoặc số điện thoại, lọc trạng thái và chuyển trang.
- Xem chi tiết, sửa thông tin giao hàng khi đơn đang chờ xử lý hoặc đã thanh toán.
- Chuyển trạng thái sang đã thanh toán, đang giao, hoàn thành hoặc hủy theo tiến trình. Đơn hoàn thành và đã hủy không thể chuyển trạng thái.
- Tạo đơn và lưu các dòng hàng trong một giao dịch. Khi mở chức năng lần đầu, hệ thống bổ sung cột tên sản phẩm cho dữ liệu đơn cũ nếu cần.

Đơn hàng chưa tự động xuất hoặc hoàn tồn kho. Việc xuất kho vẫn cần được xử lý trong quy trình kho tương ứng.

## API đơn hàng

Các đường dẫn nằm dưới `/api/v1/orders`.

| Phương thức | Đường dẫn | Chức năng |
| --- | --- | --- |
| GET | `/` | Danh sách với `search`, `status`, `page`, `limit` |
| GET | `/:id` | Chi tiết và các dòng hàng |
| POST | `/` | Tạo đơn với `customer_name`, `phone`, `email`, `address`, `items` |
| PUT | `/:id` | Cập nhật thông tin giao hàng |
| PUT | `/:id/status` | Cập nhật `status` |

Mỗi phần tử trong `items` gồm `product_id` và `quantity`.

## Kiểm tra

Chạy `npm test` trong backend để kiểm tra API và dữ liệu đơn hàng trên cơ sở dữ liệu tạm. Chạy `npm run build` trong frontend để kiểm tra bản dựng.
