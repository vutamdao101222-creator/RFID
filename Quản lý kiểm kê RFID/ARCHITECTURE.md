# ARCHITECTURE – RFID M830 Reader

Tài liệu này ghi nhận trạng thái thực tế của project sau Giai đoạn 1. Chưa thay đổi mã nguồn nghiệp vụ, chưa thay SDK RFID và chưa ghi dữ liệu vào database từ xa.

## 1. Kết luận khảo sát

| Thành phần | Công nghệ thực tế | Trạng thái |
|---|---|---|
| Android đang build | Native Android Java/XML | Đang dùng cho APK trên Chainway C5P |
| SDK RFID | Chainway DeviceAPI_V2.0.3_20260313.aar | Đang dùng; AAR cũ chỉ giữ tham chiếu |
| Kết nối đầu đọc | RFIDWithUHFUART.getInstance() + reader.init(context) | Đã chạy trên C5P |
| Nhận EPC | startInventoryTag() → readTagFromBuffer() → UHFTAGInfo | Đang hoạt động |
| Backend | Python standard library http.server + SQLite | Đang có, LAN port 8000 |
| Website | React 19 + Vite + TypeScript + Tailwind v4 | Đang có, gọi Backend REST |
| Database Backend | SQLite file backend/rfid_inventory.sqlite3 | Schema hiện tại dùng tên tiếng Anh |
| Database Android | SQLite rfid_m830.db | Có history, session, item và sync queue |

## 2. Cấu trúc thực tế

~~~
Quản lý kiểm kê RFID/
├─ src/                         # Web Admin React
│  ├─ App.tsx                   # Dashboard, import, products, EPC, sessions, logs, settings
│  ├─ index.css                 # Tailwind v4 và style dùng chung
│  └─ main.tsx                  # Điểm mount React
├─ backend/                     # Backend LAN hiện tại
│  ├─ server.py                 # HTTP API, import, validation, SQLite
│  ├─ schema.sql                # Schema SQLite hiện tại
│  └─ requirements.txt
├─ mobile/android/              # Android native đang build APK
│  ├─ app/libs/                 # Chainway DeviceAPI AAR
│  ├─ app/src/main/java/...     # Java RFID/UI/database/API
│  ├─ app/src/main/res/         # XML layout và resources
│  └─ app/build.gradle
├─ mobile/App.tsx               # React Native scaffold legacy
├─ mobile/ios/                  # Scaffold iOS legacy
├─ docs/                        # Hướng dẫn hiện có
└─ ARCHITECTURE.md
~~~

## 3. Android native đang hoạt động

### 3.1 Build

- Module: mobile/android/app.
- Package: com.rfidm830reader; debug package com.rfidm830reader.debug.
- compileSdk 35, minSdk 23, targetSdk 30.
- Java source/target compatibility 11; build thực tế dùng JDK 17.
- Gradle wrapper 8.10.2, Android Gradle Plugin 8.8.0.
- Dependency RFID: libs/DeviceAPI_V2.0.3_20260313.aar.
- APK: mobile/android/app/build/outputs/apk/debug/app-debug.apk.

DeviceAPI_ver20230301_release.aar vẫn nằm trong libs để tham chiếu nhưng không tham gia build. Không thay SDK hiện tại khi chưa có yêu cầu và kiểm thử lại trên C5.

### 3.2 Luồng kết nối và nhận EPC

~~~
MainActivity
  └─ RFIDManager
       ├─ RFIDWithUHFUART.getInstance()
       ├─ reader.init(context)
       ├─ reader.setEPCMode()
       ├─ reader.startInventoryTag()
       ├─ reader.readTagFromBuffer()
       └─ UHFTAGInfo → RFIDTag → Listener.onTag()
~~~

RFIDManager khởi tạo đầu đọc qua Chainway SDK, gọi init, đặt EPC mode, bắt đầu inventory trên executor riêng và polling buffer. EPC/TID/USER được chuẩn hóa bằng RFIDReaderHelper, sau đó MainActivity cập nhật map EPC, RSSI và số lần đọc. Đọc memory có filter EPC qua reader.readData overload; MemoryReader và RFIDDetailActivity dùng cho TID/USER/RESERVED.

Các thành phần tái sử dụng trực tiếp:

- RFIDManager.java: giữ nguyên cơ chế Chainway inventory.
- RFIDTag.java, RFIDReaderHelper.java: model và chuẩn hóa EPC/thời gian.
- MemoryReader.java, RFIDDataParser.java: đọc/parse memory.
- RFIDTagAdapter.java và XML layout: danh sách RFID.
- ExportManager.java, HistoryActivity.java, RFIDDetailActivity.java: history/detail/export.

## 4. Android local database

DatabaseHelper.java dùng SQLiteOpenHelper, database rfid_m830.db, DB_VERSION = 3.

Bảng hiện tại:

- rfid_history: EPC duy nhất, TID, USER_MEMORY, RSSI, READ_COUNT, CREATED_DATE.
- products: cache danh mục.
- scan_sessions: mã phiếu, operator, backend id, trạng thái, counters.
- scan_items: UNIQUE(SESSION_ID, EPC).
- sync_queue: outbox với EVENT_ID, attempts và SYNCED.

Luồng offline:

~~~
RFIDTag → recordScan()
        → scan_items UNIQUE(SESSION_ID,EPC)
        → sync_queue
        → BackendApi.createSession()/sendItem()
        → applyRecognition()
        → markSynced()
~~~

Hiện tại local schema còn dùng tên tiếng Anh, thiếu Users/ImportBatches/ImportErrors và việc tra cứu danh mục offline cần được hoàn thiện ở Giai đoạn 5. Migration phải dùng onUpgrade, không xóa database cũ.

## 5. Backend hiện tại

Backend không dùng framework web. backend/server.py dùng ThreadingHTTPServer, sqlite3, schema.sql và header X-Device-Token cho request ghi.

Cấu hình qua environment variables:

- RFID_HOST, mặc định 0.0.0.0.
- RFID_PORT, mặc định 8000.
- RFID_DB_PATH, mặc định backend/rfid_inventory.sqlite3.
- RFID_DEVICE_TOKEN, mặc định dev-rfid-token.

API hiện có:

| Method | Endpoint | Mục đích |
|---|---|---|
| GET | /api/health | Kiểm tra service/database |
| GET | /api/dashboard | Counters và recent sessions |
| GET/POST/PATCH/DELETE | /api/products | Danh mục |
| GET/POST | /api/rfid-tags | EPC |
| POST | /api/import | Import Excel/CSV theo transaction |
| GET/POST | /api/scan-sessions | Danh sách/tạo phiếu |
| GET | /api/scan-sessions/{id} | Chi tiết phiếu |
| POST | /api/scan-sessions/{id}/items | Nhận EPC và dedup item |
| POST | /api/scan-sessions/{id}/complete | Hoàn tất |
| POST | /api/scan-sessions/{id}/cancel | Hủy |
| GET | /api/scan-logs | Lịch sử đọc |
| GET/POST | /api/devices | Thiết bị |

schema.sql hiện có products, rfid_tags, devices, scan_sessions, scan_items, scan_logs, import_history. EPC unique toàn hệ thống; item unique theo session + EPC; client_event_id unique để chống sự kiện trùng.

Excel hiện hỗ trợ xlsx/xls/csv, auto-detect tiêu đề và mapping JSON tùy chọn. Chưa có preview sheet trực quan và chưa có endpoint xuất file Excel lỗi.

## 6. Website hiện tại

Website root là React/Vite/TypeScript/Tailwind v4. src/App.tsx gọi fetch trực tiếp đến Backend URL trong localStorage:

- rfid_api_url, mặc định http://localhost:8000.
- rfid_api_token, mặc định dev-rfid-token.

Sidebar đang có:

- Tổng quan.
- Import Excel.
- Quản lý hàng hóa.
- Quản lý EPC.
- Phiếu quét.
- Lịch sử quét.
- Cài đặt hệ thống.

Thành phần có thể tái sử dụng:

- PageTitle, Badge, Notice, Empty, StatCard, Pagination.
- Style .panel, .data-table, .btn-primary, .btn-secondary trong src/index.css.
- API helper api() trong src/App.tsx.

Khoảng trống hiện tại: chưa có UI quản lý thiết bị đầy đủ; import chưa có chọn sheet/preview trực quan; chưa xuất báo cáo lỗi Excel; CRUD hàng hóa trên UI mới có thêm/xem; chưa có đăng nhập người dùng.

## 7. React Native scaffold legacy

mobile/package.json, mobile/App.tsx, mobile/index.js và mobile/ios là scaffold React Native cũ. mobile/android/settings.gradle hiện là Android project thuần, chỉ include :app và không include React Native Gradle plugin.

Vì vậy:

- Không dùng mobile/App.tsx để phát triển APK hiện tại.
- Không xóa scaffold legacy trong Giai đoạn 1.
- Không chuyển APK sang React Native; tiếp tục Java/XML như bản đang chạy trên C5.

## 8. Quy ước database đích

Source hiện tại chưa áp dụng tên tiếng Việt không dấu. Theo yêu cầu mới, schema/DTO mở rộng sẽ dùng PascalCase tiếng Việt không dấu:

| Hiện tại | Tên đích |
|---|---|
| products | HangHoa |
| rfid_tags | TheRFID |
| scan_sessions | PhieuQuetRFID |
| scan_items | ChiTietPhieuQuetRFID |
| scan_logs | LichSuQuetRFID |
| devices | ThietBi |
| users mới | NguoiDung |
| import_history | LichSuImportExcel |
| import_errors mới | ChiTietLoiImport |

Quy ước: khóa chính Id; khóa ngoại [TenBang]Id; NgayTao/NgayCapNhat; TrangThai; EPC unique toàn hệ thống; (PhieuQuetId, EPC) unique trong chi tiết phiếu.

Việc đổi tên sẽ thực hiện bằng migration/adapter ở Giai đoạn 2, không sửa trực tiếp làm mất SQLite hiện tại.

## 9. Database từ xa được cung cấp

Người dùng đã cung cấp host/database/user/password cho database RFID. Trong Giai đoạn 1:

- Chưa kết nối và chưa chạy CREATE DATABASE.
- Mật khẩu không được ghi vào source, tài liệu hoặc commit.
- Engine, port và driver chưa được xác nhận. BIGINT IDENTITY, NVARCHAR, DATETIME2 gợi ý SQL Server nhưng chưa đủ để kết luận.
- Trước Giai đoạn 2 cần xác nhận engine, port, quyền tạo database và quyền truy cập mạng.

Sau khi xác nhận, Backend Python hiện tại sẽ được mở rộng bằng adapter tương thích; không tạo Backend công nghệ khác thay thế.

## 10. Kế hoạch chỉnh sửa file

### Giai đoạn 1 – khảo sát

Đã thực hiện:

- Đọc cấu trúc root, Android, Backend và Web.
- Xác định Android build là Java/XML native.
- Xác định Chainway AAR và luồng inventory.
- Xác định API, schema, SQLite local và build.
- Tạo tài liệu này.

Chưa sửa code nghiệp vụ, chưa tạo database từ xa.

### Giai đoạn 2 – database

File dự kiến:

- database/RFID.sql hoặc migration tương ứng engine sau khi xác nhận.
- backend/schema.sql/adapter: thêm NguoiDung, LichSuImportExcel, ChiTietLoiImport, read events và constraint/index.
- mobile/android/.../DatabaseHelper.java: migration cục bộ, giữ dữ liệu cũ, thêm cache danh mục và outbox.
- Lớp DTO/API mapping để UI không phụ thuộc trực tiếp tên bảng.

### Giai đoạn 3 – Import Excel

File dự kiến:

- backend/server.py hoặc importer.py: preview sheet, mapping, kiểm tra tên hàng không nhất quán, batch/error report và endpoint tải báo cáo lỗi.
- src/App.tsx: chọn sheet, preview, mapping trực quan, hiển thị lỗi và tải báo cáo.

### Giai đoạn 4 – Website

Giữ src/App.tsx và src/index.css; chỉ tách thành src/api, src/types, src/pages, src/components khi cần. Bổ sung device management, CRUD đầy đủ, filter/pagination, export và authentication.

### Giai đoạn 5 – Android C5

Giữ nguyên RFIDManager.java và SDK. Mở rộng cache HangHoa/TheRFID, nhóm theo MaHang, nhóm EPC chưa xác định, session history/detail, retry/backoff cho sync_queue và đồng bộ danh mục/trạng thái.

### Giai đoạn 6 – kiểm thử

Chạy fixture 1.000 EPC và test trên C5 thật theo 14 bước yêu cầu. Kết quả phải đối chiếu được giữa import, database, Android và Website; không dùng dữ liệu giả để báo hoàn thành.

## 11. Baseline build/test

Baseline hiện tại:

- py -3 -m py_compile backend/server.py thành công.
- npm run build thành công.
- mobile/android/gradlew.bat :app:assembleDebug --no-daemon thành công với JDK 17.
- APK đã cài và mở trên Chainway C5P thật.
- Kết nối UHF, inventory EPC và đồng bộ phiếu/EPC qua API đã được kiểm tra trên thiết bị.

Các kiểm tra này là baseline của code hiện tại, chưa thay thế cho bộ kiểm thử Giai đoạn 6.
