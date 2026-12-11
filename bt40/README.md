# ClinicCare - Đặt lịch khám & Tra cứu

Mở `index.html` bằng trình duyệt để chạy (không cần cài đặt).

## Giao diện 3: Bảng điều khiển thống kê (tự đề xuất)
Mục đích: giúp quản trị viên nắm nhanh tình hình để sắp xếp bác sĩ.
- Thẻ tổng hợp: tổng lịch, chờ xác nhận, đã xác nhận, đã hủy.
- Biểu đồ cột lượt đặt theo khoa (không tính lịch đã hủy), làm bằng CSS thuần.
- Danh sách lịch khám trong 7 ngày tới.
- Xuất danh sách ra CSV (mở được bằng Excel, đúng tiếng Việt).
- Thêm dữ liệu mẫu để demo.

## Chức năng bổ sung khác
- Giới hạn 10 lượt mỗi khoa/buổi, hiển thị số lượt còn lại.
- Chặn đặt trùng SĐT trong cùng khung giờ, chặn khung giờ đã qua trong ngày.
- Lọc theo trạng thái, hộp xác nhận trước khi hủy.

## Triển khai
- Netlify: vào app.netlify.com/drop, kéo thả thư mục đã giải nén.
- GitHub Pages: đẩy các file lên repository, vào Settings > Pages > Deploy from a branch > main / root.

Lưu ý: dữ liệu nằm trong localStorage của từng trình duyệt, trang quản trị chưa có đăng nhập.

## Cấu trúc thư mục
- `index.html`: bản gộp sẵn CSS và JS, mở là chạy.
- `tach-file/`: HTML, CSS, JS viết riêng (giải nén trước khi mở). Nếu sửa code ở đây thì `index.html` bên ngoài không tự cập nhật.
