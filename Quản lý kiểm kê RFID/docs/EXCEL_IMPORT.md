# Hướng dẫn Import Excel

File `.xlsx`, `.xls` hoặc `.csv` cần có một dòng tiêu đề. Ba cột bắt buộc là mã hàng, tên hàng và EPC. Có thể dùng các tên sau:

| Dữ liệu | Tiêu đề tiếng Việt | Tiêu đề tiếng Anh |
|---|---|---|
| Mã hàng | Mã hàng, Mã sản phẩm | Code, SKU, Product Code |
| Tên hàng | Tên hàng, Tên sản phẩm | Name, Product Name |
| EPC | EPC, Mã EPC | EPC, RFID EPC |
| TID | TID, Mã TID | TID |
| Mô tả | Mô tả, Ghi chú | Description, Note |
| Đơn vị | Đơn vị, ĐVT | Unit |

Trong Web Admin chọn `Import Excel`:

- `Cập nhật / thêm mới`: tạo mã hàng/EPC mới hoặc cập nhật thông tin mã hàng hiện có.
- `Chỉ thêm mới`: từ chối mã hàng đã tồn tại.
- `Mapping tùy chọn`: dùng JSON khi tiêu đề file không theo tên tự nhận diện, ví dụ `{"code":"Item No","name":"Item Name","epc":"Tag EPC"}`.

Backend kiểm tra dòng trống, cột bắt buộc, EPC trùng trong file, EPC đã gán cho sản phẩm khác và lỗi trùng khóa. Toàn bộ file được ghi trong một transaction; EPC cũ không bị xóa khi cập nhật. Báo cáo sau import hiển thị dòng thành công/lỗi, sản phẩm mới/cập nhật và EPC mới/cập nhật.
