# Cài đặt hệ thống RFID Inventory trên Windows

## 1. Chạy Backend API

Mở PowerShell tại thư mục project:

```powershell
py -3 -m pip install -r backend/requirements.txt
$env:RFID_DEVICE_TOKEN = "doi-token-thuc-te"
$env:RFID_PORT = "8000"
py -3 backend/server.py
```

Backend tạo SQLite tại `backend/rfid_inventory.sqlite3`. Hệ thống không tự tạo dữ liệu mẫu.

Kiểm tra trên máy chạy backend:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/api/health
```

Mở TCP port 8000 cho mạng nội bộ nếu Windows Firewall đang chặn:

```powershell
New-NetFirewallRule -DisplayName "RFID Inventory API 8000" -Direction Inbound -Protocol TCP -LocalPort 8000 -Action Allow
```

## 2. Build Web Admin

```powershell
npm install
npm run build
```

Chạy bản phát triển bằng `npm run dev`. Trong Web Admin vào `Cài đặt hệ thống`, đặt Backend URL, ví dụ `http://192.168.1.10:8000`, và nhập cùng Device token.

## 3. Build APK Android

Yêu cầu JDK 17 và Android SDK. Tại `mobile/android` chạy:

```powershell
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-17"
.\gradlew.bat :app:assembleDebug --no-daemon
```

APK nằm tại `mobile/android/app/build/outputs/apk/debug/app-debug.apk`.

## 4. Vận hành

1. Import danh mục trên Web Admin.
2. Trên C5 mở `Cài đặt`, nhập Backend URL và Device token, bấm `KIỂM TRA BACKEND`.
3. Vào tab `QUÉT`, bấm `PHIẾU MỚI`, sau đó `BẮT ĐẦU QUÉT`.
4. Khi mất mạng LAN, C5 vẫn lưu EPC vào SQLite cục bộ và tự đồng bộ khi Backend hoạt động lại.
