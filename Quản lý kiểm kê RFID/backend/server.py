#!/usr/bin/env python3
"""Small LAN backend for the RFID inventory system.

The service deliberately uses Python's standard HTTP server and SQLite so it can
be installed on a Windows warehouse PC without Docker or a separate database
server. Optional openpyxl/xlrd packages add complete Excel import support.
"""
from __future__ import annotations

import cgi
import csv
import hashlib
import json
import os
import re
import sqlite3
import sys
import tempfile
import unicodedata
import zipfile
from datetime import datetime, timezone
from email.parser import BytesParser
from email.policy import default
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parent
DB_PATH = Path(os.environ.get("RFID_DB_PATH", ROOT / "rfid_inventory.sqlite3"))
HOST = os.environ.get("RFID_HOST", "0.0.0.0")
PORT = int(os.environ.get("RFID_PORT", "8000"))
DEVICE_TOKEN = os.environ.get("RFID_DEVICE_TOKEN", "dev-rfid-token")
SCHEMA = (ROOT / "schema.sql").read_text(encoding="utf-8")


def now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def db() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, timeout=15)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA journal_mode = WAL")
    return conn


def init_db() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with db() as conn:
        conn.executescript(SCHEMA)


def row_dict(row: sqlite3.Row | None) -> dict | None:
    return dict(row) if row else None


def json_response(handler: BaseHTTPRequestHandler, payload: object, status: int = 200) -> None:
    raw = json.dumps(payload, ensure_ascii=False, default=str).encode("utf-8")
    handler.send_response(status)
    handler.send_header("Content-Type", "application/json; charset=utf-8")
    handler.send_header("Content-Length", str(len(raw)))
    handler.send_header("Access-Control-Allow-Origin", "*")
    handler.send_header("Access-Control-Allow-Headers", "Content-Type, X-Device-Token")
    handler.send_header("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS")
    handler.end_headers()
    handler.wfile.write(raw)


def error(handler: BaseHTTPRequestHandler, message: str, status: int = 400, details=None) -> None:
    body = {"ok": False, "error": message}
    if details is not None:
        body["details"] = details
    json_response(handler, body, status)


def clean(value) -> str:
    return str(value or "").strip()


def query(handler: BaseHTTPRequestHandler) -> dict[str, str]:
    return {key: values[-1] for key, values in parse_qs(urlparse(handler.path).query).items()}


def path_parts(handler: BaseHTTPRequestHandler) -> list[str]:
    return [p for p in urlparse(handler.path).path.split("/") if p]


def read_json(handler: BaseHTTPRequestHandler) -> dict:
    length = int(handler.headers.get("Content-Length", "0"))
    if length <= 0:
        return {}
    return json.loads(handler.rfile.read(length).decode("utf-8"))


def authorized(handler: BaseHTTPRequestHandler) -> bool:
    token = handler.headers.get("X-Device-Token", "")
    return token == DEVICE_TOKEN or (not token and DEVICE_TOKEN == "")


def require_auth(handler: BaseHTTPRequestHandler) -> bool:
    if authorized(handler):
        return True
    error(handler, "Thiếu hoặc sai X-Device-Token", 401)
    return False


def page_params(q: dict[str, str]) -> tuple[int, int, int]:
    page = max(1, int(q.get("page", "1") or 1))
    page_size = min(200, max(1, int(q.get("pageSize", q.get("limit", "20")) or 20)))
    return page, page_size, (page - 1) * page_size


def normalize_header(value: object) -> str:
    text = clean(value).lower()
    text = text.replace("đ", "d")
    text = "".join(ch for ch in unicodedata.normalize("NFKD", text) if not unicodedata.combining(ch))
    return re.sub(r"[^a-z0-9]", "", text)


HEADER_ALIASES = {
    "code": {"code", "productcode", "sku", "mahang", "mathang", "mahanghoa", "masp", "productid"},
    "name": {"name", "productname", "tenhang", "tenhanghoa", "tensanpham", "sanpham"},
    "epc": {"epc", "epccode", "rfidepc", "tag", "tagepc"},
    "tid": {"tid", "tidcode", "mahid", "thetid"},
    "description": {"description", "mota", "ghichu", "note"},
    "unit": {"unit", "donvi", "dvt"},
}


def map_headers(headers: list[str], requested: dict | None = None) -> dict[str, int]:
    result: dict[str, int] = {}
    if requested:
        for key, value in requested.items():
            if isinstance(value, int) and 0 <= value < len(headers):
                result[key] = value
            elif isinstance(value, str) and value in headers:
                result[key] = headers.index(value)
    for index, header in enumerate(headers):
        normalized = normalize_header(header)
        for target, aliases in HEADER_ALIASES.items():
            if target not in result and normalized in aliases:
                result[target] = index
    return result


def parse_xlsx(path: Path, sheet_name: str = "") -> tuple[str, list[list[str]]]:
    with zipfile.ZipFile(path) as archive:
        shared: list[str] = []
        if "xl/sharedStrings.xml" in archive.namelist():
            root = ET.fromstring(archive.read("xl/sharedStrings.xml"))
            ns = {"x": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
            for item in root.findall("x:si", ns):
                shared.append("".join(t.text or "" for t in item.findall(".//x:t", ns)))
        workbook = ET.fromstring(archive.read("xl/workbook.xml"))
        rels = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))
        rel_ns = {"r": "http://schemas.openxmlformats.org/package/2006/relationships"}
        relationship = {x.attrib["Id"]: x.attrib["Target"] for x in rels.findall("r:Relationship", rel_ns)}
        main_ns = {"x": "http://schemas.openxmlformats.org/spreadsheetml/2006/main", "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships"}
        sheets = workbook.findall("x:sheets/x:sheet", main_ns)
        selected = next((s for s in sheets if s.attrib.get("name") == sheet_name), sheets[0] if sheets else None)
        if selected is None:
            raise ValueError("Workbook không có sheet")
        target = relationship.get(selected.attrib.get("{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"), "")
        target = target.lstrip("/")
        if not target.startswith("xl/"):
            target = "xl/" + target
        root = ET.fromstring(archive.read(target))
        rows: list[list[str]] = []
        ns = {"x": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
        for row in root.findall(".//x:sheetData/x:row", ns):
            values: dict[int, str] = {}
            max_col = -1
            for cell in row.findall("x:c", ns):
                ref = cell.attrib.get("r", "A1")
                letters = re.match(r"[A-Z]+", ref)
                col = 0
                for char in letters.group(0) if letters else "A":
                    col = col * 26 + ord(char) - 64
                col -= 1
                max_col = max(max_col, col)
                value = cell.find("x:v", ns)
                text = value.text if value is not None and value.text is not None else ""
                if cell.attrib.get("t") == "s" and text.isdigit() and int(text) < len(shared):
                    text = shared[int(text)]
                values[col] = text
            rows.append([values.get(i, "") for i in range(max_col + 1)])
        return selected.attrib.get("name", "Sheet1"), rows


def parse_spreadsheet(path: Path, sheet_name: str = "") -> tuple[str, list[list[str]]]:
    suffix = path.suffix.lower()
    if suffix == ".csv":
        with path.open("r", encoding="utf-8-sig", newline="") as fh:
            rows = list(csv.reader(fh))
        return "CSV", rows
    if suffix == ".xlsx":
        try:
            from openpyxl import load_workbook
            workbook = load_workbook(path, read_only=True, data_only=True)
            sheet = workbook[sheet_name] if sheet_name and sheet_name in workbook.sheetnames else workbook.active
            rows = [["" if value is None else str(value) for value in row] for row in sheet.iter_rows(values_only=True)]
            return sheet.title, rows
        except ImportError:
            return parse_xlsx(path, sheet_name)
    if suffix == ".xls":
        try:
            import xlrd
            workbook = xlrd.open_workbook(path)
            sheet = workbook.sheet_by_name(sheet_name) if sheet_name and sheet_name in workbook.sheet_names() else workbook.sheet_by_index(0)
            return sheet.name, [["" if value is None else str(value) for value in sheet.row_values(i)] for i in range(sheet.nrows)]
        except ImportError as exc:
            raise ValueError("Cần cài xlrd để import file .xls: py -3 -m pip install -r backend/requirements.txt") from exc
    raise ValueError("Chỉ hỗ trợ .xlsx, .xls hoặc .csv")


def product_payload(conn: sqlite3.Connection, product_id: int) -> dict:
    row = conn.execute("""SELECT p.*, COUNT(DISTINCT t.id) AS registered_epc_count,
      COUNT(DISTINCT CASE WHEN si.id IS NOT NULL THEN t.id END) AS recorded_epc_count
      FROM products p LEFT JOIN rfid_tags t ON t.product_id=p.id
      LEFT JOIN scan_items si ON si.tag_id=t.id WHERE p.id=? GROUP BY p.id""", (product_id,)).fetchone()
    return row_dict(row) or {}


def update_session_totals(conn: sqlite3.Connection, session_id: int) -> None:
    counts = conn.execute("SELECT COUNT(*), SUM(CASE WHEN status='unknown' THEN 1 ELSE 0 END) FROM scan_items WHERE session_id=?", (session_id,)).fetchone()
    total = counts[0] or 0
    unknown = counts[1] or 0
    conn.execute("UPDATE scan_sessions SET total_epc=?, unknown_epc=?, known_epc=?, updated_at=? WHERE id=?", (total, unknown, total - unknown, now_iso(), session_id))


def make_session_code(conn: sqlite3.Connection) -> str:
    date = datetime.now().strftime("%Y%m%d")
    prefix = f"PK-RFID-{date}-"
    row = conn.execute("SELECT session_code FROM scan_sessions WHERE session_code LIKE ? ORDER BY session_code DESC LIMIT 1", (prefix + "%",)).fetchone()
    seq = int(row[0][-3:]) + 1 if row else 1
    return f"{prefix}{seq:03d}"


def import_rows(conn: sqlite3.Connection, rows: list[list[str]], file_name: str, mode: str, sheet_name: str, requested_mapping: dict | None = None) -> dict:
    if not rows:
        raise ValueError("File không có dữ liệu")
    headers = [clean(v) for v in rows[0]]
    mapping = map_headers(headers, requested_mapping)
    if "code" not in mapping or "name" not in mapping or "epc" not in mapping:
        raise ValueError("Thiếu cột bắt buộc. Cần mã hàng, tên hàng và EPC; tiêu đề hiện có: " + ", ".join(headers))
    errors: list[dict] = []
    success = new_products = updated_products = new_tags = updated_tags = 0
    seen_epc: set[str] = set()
    seen_code: set[str] = set()
    conn.execute("BEGIN")
    try:
        for row_number, raw in enumerate(rows[1:], 2):
            values = [clean(v) for v in raw]
            def val(key: str) -> str:
                index = mapping.get(key, -1)
                return values[index] if 0 <= index < len(values) else ""
            code, name, epc = val("code"), val("name"), val("epc").upper()
            if not any(values):
                continue
            row_errors: list[str] = []
            if not code: row_errors.append("Thiếu mã hàng")
            if not name: row_errors.append("Thiếu tên hàng")
            if not epc: row_errors.append("Thiếu EPC")
            if epc in seen_epc: row_errors.append("EPC trùng trong file")
            if code in seen_code: row_errors.append("Mã hàng trùng trong file")
            if row_errors:
                errors.append({"row": row_number, "epc": epc, "messages": row_errors})
                continue
            seen_epc.add(epc); seen_code.add(code)
            existing_product = conn.execute("SELECT * FROM products WHERE code=?", (code,)).fetchone()
            if existing_product:
                if mode == "new":
                    errors.append({"row": row_number, "epc": epc, "messages": ["Mã hàng đã tồn tại"]}); continue
                conn.execute("UPDATE products SET name=?, description=?, unit=?, updated_at=? WHERE id=?", (val("name"), val("description"), val("unit"), now_iso(), existing_product["id"]))
                product_id = existing_product["id"]; updated_products += 1
            else:
                cur = conn.execute("INSERT INTO products(code,name,description,unit,extra_json,updated_at) VALUES(?,?,?,?,?,?)", (code, name, val("description"), val("unit"), json.dumps({}, ensure_ascii=False), now_iso()))
                product_id = cur.lastrowid; new_products += 1
            existing_tag = conn.execute("SELECT * FROM rfid_tags WHERE epc=?", (epc,)).fetchone()
            if existing_tag and existing_tag["product_id"] not in (None, product_id):
                errors.append({"row": row_number, "epc": epc, "messages": ["EPC đã gán cho mã hàng khác"]}); continue
            if existing_tag:
                conn.execute("UPDATE rfid_tags SET product_id=?, tid=COALESCE(NULLIF(?,''),tid), updated_at=? WHERE id=?", (product_id, val("tid"), now_iso(), existing_tag["id"]))
                updated_tags += 1
            else:
                conn.execute("INSERT INTO rfid_tags(epc,product_id,tid,updated_at) VALUES(?,?,?,?)", (epc, product_id, val("tid"), now_iso()))
                new_tags += 1
            success += 1
        conn.execute("INSERT INTO import_history(file_name,mode,sheet_name,total_rows,success_rows,error_rows,new_products,updated_products,new_tags,updated_tags,error_json) VALUES(?,?,?,?,?,?,?,?,?,?,?)", (file_name, mode, sheet_name, len(rows)-1, success, len(errors), new_products, updated_products, new_tags, updated_tags, json.dumps(errors, ensure_ascii=False)))
        conn.commit()
    except Exception:
        conn.rollback(); raise
    return {"total_rows": len(rows)-1, "success_rows": success, "error_rows": len(errors), "new_products": new_products, "updated_products": updated_products, "new_tags": new_tags, "updated_tags": updated_tags, "errors": errors, "mapping": mapping, "headers": headers}


class Handler(BaseHTTPRequestHandler):
    server_version = "RFIDInventory/1.0"

    def log_message(self, fmt, *args):
        sys.stdout.write("[%s] %s\n" % (datetime.now().strftime("%H:%M:%S"), fmt % args))

    def do_OPTIONS(self):
        json_response(self, {"ok": True})

    def do_GET(self):
        try:
            self.get_route()
        except Exception as exc:
            error(self, str(exc), 500)

    def do_POST(self):
        if not require_auth(self): return
        try:
            self.post_route()
        except json.JSONDecodeError:
            error(self, "JSON không hợp lệ", 400)
        except sqlite3.IntegrityError as exc:
            error(self, "Dữ liệu bị trùng hoặc vi phạm liên kết", 409, str(exc))
        except Exception as exc:
            error(self, str(exc), 500)

    def do_PATCH(self):
        if not require_auth(self): return
        try:
            self.patch_route()
        except Exception as exc:
            error(self, str(exc), 500)

    def do_DELETE(self):
        if not require_auth(self): return
        try:
            self.delete_route()
        except Exception as exc:
            error(self, str(exc), 500)

    def get_route(self):
        parts, q = path_parts(self), query(self)
        if parts == ["api", "health"]:
            json_response(self, {"ok": True, "service": "rfid-inventory-backend", "database": str(DB_PATH), "time": now_iso()}); return
        if parts == ["api", "dashboard"]:
            with db() as conn:
                metrics = {
                    "products": conn.execute("SELECT COUNT(*) FROM products WHERE active=1").fetchone()[0],
                    "registered_epc": conn.execute("SELECT COUNT(*) FROM rfid_tags WHERE status='active'").fetchone()[0],
                    "sessions": conn.execute("SELECT COUNT(*) FROM scan_sessions").fetchone()[0],
                    "scanned_epc": conn.execute("SELECT COUNT(DISTINCT epc) FROM scan_logs").fetchone()[0],
                    "unknown_epc": conn.execute("SELECT COUNT(*) FROM scan_items WHERE status='unknown'").fetchone()[0],
                    "active_sessions": conn.execute("SELECT COUNT(*) FROM scan_sessions WHERE status='active'").fetchone()[0],
                }
                daily = [dict(row) for row in conn.execute("SELECT substr(scanned_at,1,10) AS day, COUNT(DISTINCT epc) AS epc_count FROM scan_logs WHERE scanned_at >= date('now','-6 day') GROUP BY day ORDER BY day")]
                recent = [dict(row) for row in conn.execute("SELECT session_code,started_at,operator_name,total_epc,status FROM scan_sessions ORDER BY id DESC LIMIT 5")]
            json_response(self, {"ok": True, "metrics": metrics, "daily": daily, "recent_sessions": recent}); return
        if parts == ["api", "products"]:
            page, size, offset = page_params(q); where = "WHERE p.active=1"; args: list = []
            if q.get("q"): where += " AND (p.code LIKE ? OR p.name LIKE ?)"; args += [f"%{q['q']}%"] * 2
            with db() as conn:
                total = conn.execute(f"SELECT COUNT(*) FROM products p {where}", args).fetchone()[0]
                rows = conn.execute(f"""SELECT p.*, COUNT(DISTINCT t.id) registered_epc_count,
                  COUNT(DISTINCT si.id) recorded_epc_count FROM products p
                  LEFT JOIN rfid_tags t ON t.product_id=p.id LEFT JOIN scan_items si ON si.tag_id=t.id
                  {where} GROUP BY p.id ORDER BY p.code LIMIT ? OFFSET ?""", args + [size, offset]).fetchall()
            json_response(self, {"ok": True, "items": [dict(x) for x in rows], "page": page, "pageSize": size, "total": total}); return
        if parts == ["api", "rfid-tags"]:
            page, size, offset = page_params(q); where = "WHERE 1=1"; args: list = []
            if q.get("q"): where += " AND (t.epc LIKE ? OR p.code LIKE ? OR p.name LIKE ?)"; args += [f"%{q['q']}%"] * 3
            if q.get("status"): where += " AND t.status=?"; args.append(q["status"])
            with db() as conn:
                total = conn.execute(f"SELECT COUNT(*) FROM rfid_tags t LEFT JOIN products p ON p.id=t.product_id {where}", args).fetchone()[0]
                rows = conn.execute(f"SELECT t.*,p.code product_code,p.name product_name FROM rfid_tags t LEFT JOIN products p ON p.id=t.product_id {where} ORDER BY t.epc LIMIT ? OFFSET ?", args+[size,offset]).fetchall()
            json_response(self, {"ok": True,"items":[dict(x) for x in rows],"page":page,"pageSize":size,"total":total}); return
        if parts[:2] == ["api", "products"] and len(parts) == 3:
            with db() as conn:
                product = product_payload(conn, int(parts[2]));
                tags = [dict(x) for x in conn.execute("SELECT * FROM rfid_tags WHERE product_id=? ORDER BY epc", (int(parts[2]),))]
            json_response(self, {"ok": True, "product": product, "tags": tags}); return
        if parts == ["api", "scan-sessions"]:
            page,size,offset=page_params(q); where="WHERE 1=1"; args=[]
            if q.get("q"): where += " AND (session_code LIKE ? OR operator_name LIKE ?)"; args += [f"%{q['q']}%"]*2
            if q.get("status"): where += " AND status=?"; args.append(q["status"])
            with db() as conn:
                total=conn.execute(f"SELECT COUNT(*) FROM scan_sessions {where}",args).fetchone()[0]
                rows=conn.execute(f"SELECT * FROM scan_sessions {where} ORDER BY id DESC LIMIT ? OFFSET ?",args+[size,offset]).fetchall()
            json_response(self,{"ok":True,"items":[dict(x) for x in rows],"page":page,"pageSize":size,"total":total}); return
        if parts[:2] == ["api", "scan-sessions"] and len(parts) == 3:
            with db() as conn:
                session=conn.execute("SELECT s.*,d.device_code,d.name device_name FROM scan_sessions s LEFT JOIN devices d ON d.id=s.device_id WHERE s.id=? OR s.session_code=?",(int(parts[2]) if parts[2].isdigit() else -1,parts[2])).fetchone()
                if not session: error(self,"Không tìm thấy phiếu quét",404); return
                sid=session["id"]; items=[dict(x) for x in conn.execute("SELECT * FROM scan_items WHERE session_id=? ORDER BY last_seen_at DESC",(sid,))]
            json_response(self,{"ok":True,"session":dict(session),"items":items}); return
        if parts == ["api", "scan-logs"]:
            page,size,offset=page_params(q); where="WHERE 1=1"; args=[]
            if q.get("q"): where += " AND (l.epc LIKE ? OR p.code LIKE ? OR s.session_code LIKE ?)"; args += [f"%{q['q']}%"]*3
            with db() as conn:
                total=conn.execute(f"SELECT COUNT(*) FROM scan_logs l LEFT JOIN products p ON p.id=l.product_id LEFT JOIN scan_sessions s ON s.id=l.session_id {where}",args).fetchone()[0]
                rows=conn.execute(f"SELECT l.*,p.code product_code,s.session_code FROM scan_logs l LEFT JOIN products p ON p.id=l.product_id LEFT JOIN scan_sessions s ON s.id=l.session_id {where} ORDER BY l.id DESC LIMIT ? OFFSET ?",args+[size,offset]).fetchall()
            json_response(self,{"ok":True,"items":[dict(x) for x in rows],"page":page,"pageSize":size,"total":total}); return
        if parts == ["api", "devices"]:
            with db() as conn: rows=[dict(x) for x in conn.execute("SELECT * FROM devices ORDER BY device_code")]
            json_response(self,{"ok":True,"items":rows}); return
        error(self,"Endpoint không tồn tại",404)

    def post_route(self):
        parts,q=path_parts(self),query(self)
        if parts == ["api","products"]:
            data=read_json(self); code=clean(data.get("code")); name=clean(data.get("name"))
            if not code or not name: error(self,"Mã hàng và tên hàng là bắt buộc",400); return
            with db() as conn:
                cur=conn.execute("INSERT INTO products(code,name,description,unit,extra_json,updated_at) VALUES(?,?,?,?,?,?)",(code,name,clean(data.get("description")),clean(data.get("unit")),json.dumps(data.get("extra",{}),ensure_ascii=False),now_iso()))
                json_response(self,{"ok":True,"product":product_payload(conn,cur.lastrowid)},201)
            return
        if parts == ["api","rfid-tags"]:
            data=read_json(self); epc=clean(data.get("epc")).upper()
            if not epc: error(self,"EPC là bắt buộc",400); return
            with db() as conn:
                product_id=data.get("product_id")
                if not product_id and data.get("product_code"):
                    row=conn.execute("SELECT id FROM products WHERE code=?",(clean(data["product_code"]),)).fetchone(); product_id=row[0] if row else None
                conn.execute("INSERT INTO rfid_tags(epc,product_id,tid,user_memory,updated_at) VALUES(?,?,?,?,?)",(epc,product_id,clean(data.get("tid")),clean(data.get("user_memory")),now_iso()))
                json_response(self,{"ok":True,"epc":epc},201)
            return
        if parts == ["api","devices"]:
            data=read_json(self); code=clean(data.get("device_code"))
            if not code: error(self,"device_code là bắt buộc",400); return
            with db() as conn:
                conn.execute("INSERT INTO devices(device_code,name,serial_number,ip_address,app_version,status,last_seen_at,updated_at) VALUES(?,?,?,?,?,?,?,?)",(code,clean(data.get("name")),clean(data.get("serial_number")),clean(data.get("ip_address")),clean(data.get("app_version")),"online",now_iso(),now_iso()))
            json_response(self,{"ok":True,"device_code":code},201); return
        if parts == ["api","scan-sessions"]:
            data=read_json(self)
            with db() as conn:
                code=clean(data.get("session_code")) or make_session_code(conn)
                device_id=data.get("device_id")
                cur=conn.execute("INSERT INTO scan_sessions(session_code,operator_name,device_id,started_at,status,notes,client_id) VALUES(?,?,?,?,?,?,?)",(code,clean(data.get("operator_name")),device_id,clean(data.get("started_at")) or now_iso(),"active",clean(data.get("notes")),clean(data.get("client_id")) or None))
                row=conn.execute("SELECT * FROM scan_sessions WHERE id=?",(cur.lastrowid,)).fetchone()
            json_response(self,{"ok":True,"session":dict(row)},201); return
        if len(parts)==4 and parts[:2]==["api","scan-sessions"] and parts[3]=="items":
            sid=int(parts[2]); data=read_json(self); incoming=data.get("items", data if isinstance(data,list) else [])
            if isinstance(incoming,dict): incoming=[incoming]
            accepted=[]
            with db() as conn:
                session=conn.execute("SELECT id,status FROM scan_sessions WHERE id=?",(sid,)).fetchone()
                if not session: error(self,"Không tìm thấy phiếu quét",404); return
                for item in incoming:
                    epc=clean(item.get("epc")).upper()
                    if not epc: continue
                    tag=conn.execute("SELECT t.*,p.code product_code,p.name product_name FROM rfid_tags t LEFT JOIN products p ON p.id=t.product_id WHERE t.epc=?",(epc,)).fetchone()
                    status="known" if tag and tag["product_id"] else "unknown"; product_id=tag["product_id"] if tag else None; tag_id=tag["id"] if tag else None
                    product_code=(tag["product_code"] or "") if tag else ""; product_name=(tag["product_name"] or "") if tag else ""
                    scanned=clean(item.get("scanned_at")) or now_iso(); rssi=item.get("rssi"); tid=clean(item.get("tid"))
                    old=conn.execute("SELECT id FROM scan_items WHERE session_id=? AND epc=?",(sid,epc)).fetchone()
                    if old:
                        conn.execute("UPDATE scan_items SET tag_id=?,product_id=?,product_code=?,product_name=?,tid=COALESCE(NULLIF(?,''),tid),rssi=?,last_seen_at=?,read_count=read_count+1,status=? WHERE id=?",(tag_id,product_id,product_code,product_name,tid,rssi,scanned,status,old[0]))
                    else:
                        conn.execute("INSERT INTO scan_items(session_id,epc,tag_id,product_id,product_code,product_name,tid,rssi,first_seen_at,last_seen_at,read_count,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",(sid,epc,tag_id,product_id,product_code,product_name,tid,rssi,scanned,scanned,1,status))
                    event_id=clean(item.get("client_event_id")) or hashlib.sha1(f"{sid}:{epc}:{scanned}".encode()).hexdigest()
                    conn.execute("INSERT OR IGNORE INTO scan_logs(session_id,epc,tag_id,product_id,rssi,scanned_at,source,client_event_id) VALUES(?,?,?,?,?,?,?,?)",(sid,epc,tag_id,product_id,rssi,scanned,clean(item.get("source")) or "android",event_id))
                    accepted.append({"epc":epc,"status":status,"product_code":product_code,"product_name":product_name})
                update_session_totals(conn,sid)
                session=conn.execute("SELECT * FROM scan_sessions WHERE id=?",(sid,)).fetchone()
            json_response(self,{"ok":True,"accepted":len(accepted),"items":accepted,"session":dict(session)}); return
        if len(parts)==4 and parts[:2]==["api","scan-sessions"] and parts[3] in ("complete","cancel"):
            sid=int(parts[2]); status="completed" if parts[3]=="complete" else "cancelled"
            with db() as conn:
                conn.execute("UPDATE scan_sessions SET status=?,ended_at=?,updated_at=? WHERE id=?",(status,now_iso(),now_iso(),sid)); row=conn.execute("SELECT * FROM scan_sessions WHERE id=?",(sid,)).fetchone()
            json_response(self,{"ok":True,"session":dict(row) if row else None}); return
        if parts == ["api","import"]:
            ctype=self.headers.get("Content-Type","")
            if "multipart/form-data" not in ctype: error(self,"Import cần multipart/form-data",400); return
            form=cgi.FieldStorage(fp=self.rfile,headers=self.headers,environ={"REQUEST_METHOD":"POST","CONTENT_TYPE":ctype})
            upload=form["file"] if "file" in form else None
            if upload is None or not getattr(upload,"filename",""): error(self,"Chưa chọn file",400); return
            suffix=Path(upload.filename).suffix.lower(); fd, tmp_name = tempfile.mkstemp(suffix=suffix); os.close(fd); tmp=Path(tmp_name)
            try:
                tmp.write_bytes(upload.file.read())
                try: upload.file.close()
                except Exception: pass
                sheet=clean(form.getfirst("sheet")); mode=clean(form.getfirst("mode")) or "update"; mapping_raw=clean(form.getfirst("mapping")); mapping=json.loads(mapping_raw) if mapping_raw else None
                sheet_name, rows=parse_spreadsheet(tmp,sheet)
                with db() as conn: report=import_rows(conn,rows,Path(upload.filename).name,mode,sheet_name,mapping)
                json_response(self,{"ok":True,"sheet":sheet_name,"report":report},201)
            finally:
                tmp.unlink(missing_ok=True)
            return
        error(self,"Endpoint không tồn tại",404)

    def patch_route(self):
        parts=path_parts(self); data=read_json(self)
        if parts[:2]==["api","products"] and len(parts)==3:
            fields=[]; values=[]
            for key in ("code","name","description","unit","active"):
                if key in data: fields.append(f"{key}=?"); values.append(data[key])
            if not fields: error(self,"Không có trường cần cập nhật",400); return
            fields.append("updated_at=?"); values.append(now_iso()); values.append(int(parts[2]))
            with db() as conn: conn.execute(f"UPDATE products SET {','.join(fields)} WHERE id=?",values); product=product_payload(conn,int(parts[2]))
            json_response(self,{"ok":True,"product":product}); return
        if parts[:2]==["api","scan-sessions"] and len(parts)==3:
            status=data.get("status"); allowed={"active","completed","cancelled"}
            if status not in allowed: error(self,"Trạng thái không hợp lệ",400); return
            with db() as conn: conn.execute("UPDATE scan_sessions SET status=?,ended_at=?,updated_at=? WHERE id=?",(status,now_iso() if status!="active" else None,now_iso(),int(parts[2]))); row=conn.execute("SELECT * FROM scan_sessions WHERE id=?",(int(parts[2]),)).fetchone()
            json_response(self,{"ok":True,"session":dict(row) if row else None}); return
        error(self,"Endpoint không tồn tại",404)

    def delete_route(self):
        parts=path_parts(self)
        if parts[:2]==["api","products"] and len(parts)==3:
            with db() as conn: conn.execute("UPDATE products SET active=0,updated_at=? WHERE id=?",(now_iso(),int(parts[2])))
            json_response(self,{"ok":True}); return
        error(self,"Endpoint không tồn tại",404)


if __name__ == "__main__":
    init_db()
    print(f"RFID backend listening on http://{HOST}:{PORT}")
    print(f"SQLite: {DB_PATH}")
    print("Device token:", DEVICE_TOKEN)
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
