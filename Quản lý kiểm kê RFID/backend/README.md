# Backend RFID Inventory

Backend chạy trong mạng LAN, lưu SQLite tại `backend/rfid_inventory.sqlite3` và không tự tạo dữ liệu mẫu.

```powershell
py -3 -m pip install -r backend/requirements.txt
$env:RFID_DEVICE_TOKEN = "doi-token-cua-kho"
py -3 backend/server.py
```

Mặc định API chạy tại `http://0.0.0.0:8000`. Từ máy khác dùng IP máy Windows chạy backend, ví dụ `http://192.168.1.10:8000`.

Các endpoint chính: `/api/health`, `/api/dashboard`, `/api/products`, `/api/rfid-tags`, `/api/import`, `/api/scan-sessions`, `/api/scan-logs`, `/api/devices`. Request ghi dữ liệu cần header `X-Device-Token`.

Import Excel hỗ trợ tiêu đề tiếng Việt/Anh cho mã hàng, tên hàng, EPC, TID, mô tả và đơn vị. Backend từ chối dòng thiếu dữ liệu, EPC trùng trong file, EPC đã gán cho mã hàng khác và không xóa EPC cũ khi cập nhật.
