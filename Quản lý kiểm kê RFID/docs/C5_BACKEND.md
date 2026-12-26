# Kết nối Chainway C5 với Backend

## Cấu hình C5

Trong ứng dụng `RFID M830 Reader` mở tab `CÀI ĐẶT`:

- Backend URL: `http://<IP-máy-Windows>:8000`
- Device token: giá trị của `RFID_DEVICE_TOKEN` khi chạy Backend
- Bấm `LƯU CÀI ĐẶT`, sau đó `KIỂM TRA BACKEND`

Ứng dụng dùng SDK Chainway `DeviceAPI_V2.0.3_20260313.aar` để đọc UHF. Dữ liệu EPC không được giả lập. Mỗi phiếu sinh mã `PK-RFID-YYYYMMDD-XXX`, đếm EPC duy nhất và lưu trạng thái `CHƯA XÁC ĐỊNH` nếu Backend chưa có EPC trong danh mục.

## Quy tắc đồng bộ

- C5 lưu `scan_sessions`, `scan_items` và `sync_queue` cục bộ trước khi gửi mạng.
- Backend nhận từng EPC kèm `client_event_id`, chống gửi trùng bằng khóa idempotency.
- Backend tra EPC và trả mã hàng/tên hàng; C5 cập nhật lại số đã biết/chưa xác định.
- Kết thúc phiếu gửi trạng thái `completed`; hủy phiếu gửi `cancelled`.

Nếu Backend tạm dừng, màn hình hiển thị `offline, lưu cục bộ`; không mất kết quả quét. Khi kết nối lại, kiểm tra Backend hoặc tạo/tiếp tục thao tác quét để hàng đợi đồng bộ.
