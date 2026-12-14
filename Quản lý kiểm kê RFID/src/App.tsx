import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Archive,
  ArrowDownToLine,
  ArrowUpFromLine,
  BarChart3,
  Banknote,
  Box,
  Boxes,
  Building2,
  Calculator,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CirclePause,
  CirclePlay,
  ClipboardCheck,
  Clock3,
  Download,
  FileSpreadsheet,
  Filter,
  History,
  LayoutDashboard,
  Menu,
  MoreHorizontal,
  PackageCheck,
  PackageSearch,
  PencilLine,
  Play,
  Plus,
  Printer,
  Radio,
  RefreshCw,
  Search,
  Settings,
  Signal,
  Square,
  Tag,
  TrendingDown,
  TrendingUp,
  Upload,
  UserRound,
  Warehouse,
  X,
  XCircle,
} from "lucide-react";

type Status = "VALID" | "INVALID" | "UNEXPECTED" | "NOT_SCANNED";
type SessionState = "ACTIVE" | "PAUSED" | "COMPLETED";
type View = "dashboard" | "warehouse" | "products" | "prices" | "price-audit" | "tags" | "inventory" | "lists" | "reports" | "reader-test";
type PriceAuditStatus = "MATCHED" | "MISMATCH" | "PENDING";

type Product = {
  sku: string;
  name: string;
  category: string;
  unit: string;
  location: string;
  stock: number;
  warehouseStock: number;
  displayStock: number;
  quarantineStock: number;
  minStock: number;
  cost: number;
  price: number;
  previousPrice: number;
};

type PriceAuditRow = {
  sku: string;
  shelfPrice?: number;
  status: PriceAuditStatus;
  checkedAt?: string;
};

type CatalogTag = {
  epc: string;
  sku: string;
  name: string;
  serial: string;
  active: boolean;
  site: "WAREHOUSE" | "SHOWROOM";
};

type ScanRow = {
  epc: string;
  sku: string;
  name: string;
  status: Status;
  time?: string;
  scans: number;
};

const catalog: CatalogTag[] = [
  { epc: "E200341201A01901", sku: "VT-00128", name: "Van bi inox 304 DN25", serial: "SN-VB-0218", active: true, site: "WAREHOUSE" },
  { epc: "E200341201A01902", sku: "VT-00142", name: "Khớp nối mềm DN50", serial: "SN-KN-1042", active: true, site: "WAREHOUSE" },
  { epc: "E200341201A01903", sku: "TB-00312", name: "Máy khoan pin Bosch 18V", serial: "SN-MK-0312", active: true, site: "WAREHOUSE" },
  { epc: "E200341201A01904", sku: "VT-00087", name: "Vòng bi SKF 6205", serial: "SN-SKF-873", active: true, site: "WAREHOUSE" },
  { epc: "E200341201A01905", sku: "TB-00196", name: "Đồng hồ áp suất 0-10 bar", serial: "SN-DH-1962", active: true, site: "WAREHOUSE" },
  { epc: "E200341201A01906", sku: "VT-00201", name: "Dây curoa B-68", serial: "SN-CR-6831", active: true, site: "WAREHOUSE" },
  { epc: "E200341201A01907", sku: "VT-00155", name: "Phớt cơ khí 35 mm", serial: "SN-PK-1554", active: true, site: "WAREHOUSE" },
  { epc: "E200341201A01908", sku: "NG-00041", name: "Bộ lọc khí SMC", serial: "SN-SMC-041", active: true, site: "WAREHOUSE" },
  { epc: "E200341201A01909", sku: "NG-00058", name: "Cảm biến tiệm cận", serial: "SN-CB-0588", active: true, site: "WAREHOUSE" },
  { epc: "E200341201A01910", sku: "VT-00304", name: "Bu lông M12x50", serial: "SN-BL-3045", active: false, site: "WAREHOUSE" },
  { epc: "E200341201A01920", sku: "TB-00921", name: "Bơm ly tâm 2HP", serial: "SN-BLT-921", active: true, site: "WAREHOUSE" },
  { epc: "E200341201S00001", sku: "VT-00128", name: "Van bi inox 304 DN25", serial: "SR-VB-001", active: true, site: "SHOWROOM" },
  { epc: "E200341201S00002", sku: "VT-00142", name: "Khớp nối mềm DN50", serial: "SR-KN-002", active: true, site: "SHOWROOM" },
  { epc: "E200341201S00003", sku: "TB-00312", name: "Máy khoan pin Bosch 18V", serial: "SR-MK-003", active: true, site: "SHOWROOM" },
  { epc: "E200341201S00004", sku: "VT-00087", name: "Vòng bi SKF 6205", serial: "SR-SKF-004", active: true, site: "SHOWROOM" },
  { epc: "E200341201S00005", sku: "NG-00041", name: "Bộ lọc khí SMC", serial: "SR-SMC-005", active: true, site: "SHOWROOM" },
];

const initialProducts: Product[] = [
  { sku: "VT-00128", name: "Van bi inox 304 DN25", category: "Vật tư cơ khí", unit: "Cái", location: "A-01-03", stock: 148, warehouseStock: 143, displayStock: 4, quarantineStock: 1, minStock: 40, cost: 185000, price: 259000, previousPrice: 249000 },
  { sku: "VT-00142", name: "Khớp nối mềm DN50", category: "Vật tư cơ khí", unit: "Cái", location: "A-02-01", stock: 72, warehouseStock: 69, displayStock: 3, quarantineStock: 0, minStock: 25, cost: 320000, price: 445000, previousPrice: 445000 },
  { sku: "TB-00312", name: "Máy khoan pin Bosch 18V", category: "Thiết bị", unit: "Bộ", location: "B-01-02", stock: 18, warehouseStock: 14, displayStock: 3, quarantineStock: 1, minStock: 8, cost: 2350000, price: 2890000, previousPrice: 2750000 },
  { sku: "VT-00087", name: "Vòng bi SKF 6205", category: "Vật tư cơ khí", unit: "Cái", location: "A-03-04", stock: 215, warehouseStock: 209, displayStock: 6, quarantineStock: 0, minStock: 60, cost: 92000, price: 135000, previousPrice: 129000 },
  { sku: "TB-00196", name: "Đồng hồ áp suất 0-10 bar", category: "Thiết bị đo", unit: "Cái", location: "B-03-01", stock: 9, warehouseStock: 7, displayStock: 2, quarantineStock: 0, minStock: 12, cost: 410000, price: 575000, previousPrice: 575000 },
  { sku: "VT-00201", name: "Dây curoa B-68", category: "Truyền động", unit: "Sợi", location: "A-04-02", stock: 36, warehouseStock: 34, displayStock: 2, quarantineStock: 0, minStock: 20, cost: 128000, price: 179000, previousPrice: 169000 },
  { sku: "NG-00041", name: "Bộ lọc khí SMC", category: "Khí nén", unit: "Bộ", location: "C-02-01", stock: 7, warehouseStock: 5, displayStock: 1, quarantineStock: 1, minStock: 10, cost: 780000, price: 1050000, previousPrice: 990000 },
  { sku: "NG-00058", name: "Cảm biến tiệm cận", category: "Điện tự động", unit: "Cái", location: "C-03-02", stock: 54, warehouseStock: 51, displayStock: 3, quarantineStock: 0, minStock: 15, cost: 265000, price: 369000, previousPrice: 369000 },
];

const initialPriceAudits: PriceAuditRow[] = [
  { sku: "VT-00128", shelfPrice: 249000, status: "MISMATCH", checkedAt: "10:18" },
  { sku: "VT-00142", shelfPrice: 445000, status: "MATCHED", checkedAt: "10:15" },
  { sku: "TB-00312", shelfPrice: 2750000, status: "MISMATCH", checkedAt: "10:11" },
  { sku: "VT-00087", shelfPrice: 135000, status: "MATCHED", checkedAt: "10:08" },
  { sku: "TB-00196", status: "PENDING" },
  { sku: "VT-00201", status: "PENDING" },
  { sku: "NG-00041", status: "PENDING" },
  { sku: "NG-00058", status: "PENDING" },
];

const formatMoney = (value: number) => new Intl.NumberFormat("vi-VN").format(value) + " ₫";

const expectedEpcs = catalog.filter((item) => item.site === "WAREHOUSE" && item.active && item.sku !== "TB-00921").map((item) => item.epc);
const initialScans: ScanRow[] = [
  { epc: "E200341201A01901", sku: "VT-00128", name: "Van bi inox 304 DN25", status: "VALID", time: "09:42:16", scans: 1 },
  { epc: "E200341201A01902", sku: "VT-00142", name: "Khớp nối mềm DN50", status: "VALID", time: "09:41:53", scans: 1 },
  { epc: "E200341201A01903", sku: "TB-00312", name: "Máy khoan pin Bosch 18V", status: "VALID", time: "09:40:28", scans: 2 },
  { epc: "E200341201A01920", sku: "TB-00921", name: "Bơm ly tâm 2HP", status: "UNEXPECTED", time: "09:38:11", scans: 1 },
  { epc: "E200341201A01910", sku: "VT-00304", name: "Bu lông M12x50", status: "INVALID", time: "09:36:47", scans: 1 },
  { epc: "300833B2DDD9014000000999", sku: "—", name: "Thẻ chưa đăng ký", status: "INVALID", time: "09:35:02", scans: 1 },
  { epc: "E200341201A01904", sku: "VT-00087", name: "Vòng bi SKF 6205", status: "VALID", time: "09:32:18", scans: 1 },
];

const statusMeta: Record<Status, { label: string; short: string; className: string; dot: string }> = {
  VALID: { label: "Hợp lệ", short: "Hợp lệ", className: "status-valid", dot: "bg-emerald-500" },
  INVALID: { label: "Không hợp lệ", short: "Không hợp lệ", className: "status-invalid", dot: "bg-red-500" },
  UNEXPECTED: { label: "Ngoài danh sách", short: "Ngoài danh sách", className: "status-unexpected", dot: "bg-orange-500" },
  NOT_SCANNED: { label: "Chưa quét", short: "Chưa quét", className: "status-not-scanned", dot: "bg-slate-400" },
};

const navGroups: { label: string; items: { id: View; label: string; icon: typeof LayoutDashboard; badge?: string }[] }[] = [
  { label: "TỔNG QUAN", items: [{ id: "dashboard", label: "Trung tâm điều hành", icon: LayoutDashboard }] },
  {
    label: "QUẢN LÝ KHO",
    items: [
      { id: "warehouse", label: "Kho & showroom", icon: Warehouse },
      { id: "products", label: "Danh mục hàng hóa", icon: Boxes },
      { id: "tags", label: "Quản lý thẻ RFID", icon: Tag },
    ],
  },
  {
    label: "GIÁ HÀNG",
    items: [
      { id: "prices", label: "Quản lý giá hàng", icon: Banknote },
      { id: "price-audit", label: "Kiểm kê giá hàng", icon: Calculator, badge: "NEW" },
    ],
  },
  {
    label: "KIỂM KÊ RFID",
    items: [
      { id: "inventory", label: "Quét kiểm kê", icon: Radio, badge: "LIVE" },
      { id: "lists", label: "Danh sách kiểm kê", icon: ClipboardCheck },
      { id: "reports", label: "Báo cáo kiểm kê", icon: BarChart3 },
    ],
  },
  {
    label: "THIẾT BỊ",
    items: [{ id: "reader-test", label: "Test RFID / NFC", icon: Radio, badge: "C5" }],
  },
];

function StatusBadge({ status }: { status: Status }) {
  const meta = statusMeta[status];
  return (
    <span className={`status-badge ${meta.className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

function Sidebar({ view, setView, open, setOpen }: { view: View; setView: (view: View) => void; open: boolean; setOpen: (open: boolean) => void }) {
  return (
    <>
      {open && <button aria-label="Đóng menu" className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col bg-[#0b2447] text-white transition-transform lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-[76px] items-center gap-3 border-b border-white/10 px-5">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-blue-500 shadow-lg shadow-blue-950/30">
            <Radio className="h-5 w-5" strokeWidth={2.2} />
          </div>
          <div>
            <p className="text-[13px] font-bold tracking-[0.08em]">RFID WAREHOUSE</p>
            <p className="mt-0.5 text-[10px] font-medium tracking-[0.18em] text-blue-200">MANAGEMENT</p>
          </div>
        </div>
        <nav className="sidebar-scroll flex-1 overflow-y-auto px-3 py-4">
          <div className="space-y-4">
            {navGroups.map((group) => <div key={group.label}>
              <p className="mb-1.5 px-3 text-[9px] font-semibold tracking-[0.16em] text-blue-200/45">{group.label}</p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = item.id === view;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setView(item.id);
                        setOpen(false);
                      }}
                      className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[12px] font-medium transition-colors ${active ? "bg-blue-500 text-white shadow-sm" : "text-blue-100/80 hover:bg-white/7 hover:text-white"}`}
                    >
                      <Icon className={`h-[17px] w-[17px] ${active ? "text-white" : "text-blue-200/70"}`} />
                      {item.label}
                      {item.badge && <span className={`ml-auto rounded px-1.5 py-0.5 text-[8px] font-bold ${active ? "bg-white/20" : "bg-blue-500/20 text-blue-200"}`}>{item.badge}</span>}
                    </button>
                  );
                })}
              </div>
            </div>)}
          </div>
        </nav>
        <div className="m-3 rounded-xl border border-white/10 bg-white/5 p-3.5">
          <div className="flex items-center gap-2.5">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-400/15 text-emerald-300"><Signal className="h-4 w-4" /></div>
            <div>
              <p className="text-[11px] text-blue-100/60">Đầu đọc RFID</p>
              <p className="mt-0.5 text-xs font-semibold text-emerald-300">Đã kết nối</p>
            </div>
          </div>
          <div className="mt-3 border-t border-white/10 pt-3 text-[10px] text-blue-100/50">RFID Reader XR-200 · USB</div>
        </div>
        <button className="flex items-center gap-3 border-t border-white/10 px-5 py-4 text-xs text-blue-100/70 hover:text-white">
          <Settings className="h-4 w-4" /> Cài đặt hệ thống
        </button>
      </aside>
    </>
  );
}

function Topbar({ onMenu, view }: { onMenu: () => void; view: View }) {
  const currentLabel = navGroups.flatMap((group) => group.items).find((item) => item.id === view)?.label;
  return (
    <header className="sticky top-0 z-20 flex h-[64px] items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-7">
      <div className="flex items-center gap-3">
        <button onClick={onMenu} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu className="h-5 w-5" /></button>
        <div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex">
          <Warehouse className="h-4 w-4" />
          <span>Kho trung tâm</span>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-slate-700">{currentLabel}</span>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="hidden items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 sm:flex">
          <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" /><span className="relative h-2 w-2 rounded-full bg-emerald-500" /></span>
          Hệ thống ổn định
        </div>
        <div className="h-7 w-px bg-slate-200" />
        <button className="flex items-center gap-2.5">
          <div className="grid h-8 w-8 place-items-center rounded-full bg-[#dbeafe] text-blue-700"><UserRound className="h-4 w-4" /></div>
          <div className="hidden text-left sm:block">
            <p className="text-xs font-semibold text-slate-800">Nguyễn Minh Anh</p>
            <p className="text-[10px] text-slate-400">Nhân viên kiểm kê</p>
          </div>
          <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:block" />
        </button>
      </div>
    </header>
  );
}

function SessionInfo({ state, setState, scope, onScopeChange }: { state: SessionState; setState: (state: SessionState) => void; scope: "WAREHOUSE" | "SHOWROOM"; onScopeChange: (scope: "WAREHOUSE" | "SHOWROOM") => void }) {
  const info = [
    ["Mã phiên", "KK-2025-0608-001"],
    ["Địa điểm", scope === "WAREHOUSE" ? "Kho trung tâm Hà Nội" : "Showroom Hà Nội"],
    ["Khu vực", scope === "WAREHOUSE" ? "Khu A · Vật tư cơ khí" : "Tầng 1 · Khu trưng bày"],
    ["Ngày kiểm kê", "08/06/2025"],
    ["Người thực hiện", "Nguyễn Minh Anh"],
  ];
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2 className="section-title"><ClipboardCheck className="section-icon" /> Thông tin phiên kiểm kê</h2>
          <p className="section-subtitle">Phiên đang được thực hiện tại kho</p>
        </div>
        <div className="flex items-center gap-2">
          <select value={scope} onChange={(event) => onScopeChange(event.target.value as "WAREHOUSE" | "SHOWROOM")} className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-[10px] font-semibold text-slate-600 outline-none">
            <option value="WAREHOUSE">Kho trung tâm</option>
            <option value="SHOWROOM">Showroom Hà Nội</option>
          </select>
          <span className={`rounded-full px-3 py-1 text-[10px] font-bold ${state === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : state === "PAUSED" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}`}>
            {state === "ACTIVE" ? "● ĐANG KIỂM KÊ" : state === "PAUSED" ? "● ĐANG TẠM DỪNG" : "ĐÃ KẾT THÚC"}
          </span>
        </div>
      </div>
      <div className="grid gap-x-7 gap-y-4 border-t border-slate-100 px-5 py-4 sm:grid-cols-2 lg:grid-cols-5">
        {info.map(([label, value]) => (
          <div key={label}>
            <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">{label}</p>
            <p className="mt-1.5 truncate text-xs font-semibold text-slate-750">{value}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3">
        <button onClick={() => setState("ACTIVE")} disabled={state === "ACTIVE"} className="btn-primary disabled:cursor-not-allowed disabled:opacity-45"><CirclePlay className="h-4 w-4" /> Bắt đầu</button>
        <button onClick={() => setState("PAUSED")} disabled={state !== "ACTIVE"} className="btn-secondary disabled:cursor-not-allowed disabled:opacity-45"><CirclePause className="h-4 w-4" /> Tạm dừng</button>
        <button onClick={() => setState("COMPLETED")} disabled={state === "COMPLETED"} className="btn-secondary text-red-600 disabled:cursor-not-allowed disabled:opacity-45"><Square className="h-3.5 w-3.5 fill-current" /> Kết thúc</button>
        <span className="ml-auto hidden text-[10px] text-slate-400 md:block">Cập nhật lần cuối: 08/06/2025, 09:42</span>
      </div>
    </section>
  );
}

function ScanConsole({
  state,
  latest,
  onScan,
  scanAttempts,
}: {
  state: SessionState;
  latest?: ScanRow;
  onScan: (epc: string) => void;
  scanAttempts: number;
}) {
  const [input, setInput] = useState("");
  const [hint, setHint] = useState("");
  const submit = () => {
    const epc = input.trim().toUpperCase();
    if (!epc) return;
    onScan(epc);
    setInput("");
  };
  const simulate = () => {
    const pool = [...catalog.map((item) => item.epc), "300833B2DDD9014000001702"];
    const epc = pool[Math.floor(Math.random() * pool.length)];
    onScan(epc);
    setHint(epc);
    window.setTimeout(() => setHint(""), 1800);
  };
  return (
    <section className="panel overflow-hidden">
      <div className="panel-heading">
        <div>
          <h2 className="section-title"><Radio className="section-icon" /> Quét thẻ RFID</h2>
          <p className="section-subtitle">Nhập EPC hoặc sử dụng dữ liệu mô phỏng</p>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-semibold text-emerald-700"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Đầu đọc đã kết nối</div>
      </div>
      <div className="grid gap-5 border-t border-slate-100 p-5 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="rounded-xl border border-blue-100 bg-gradient-to-br from-blue-50/80 to-white p-4">
          <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Mã EPC / RFID</label>
          <div className="mt-2 flex gap-2">
            <div className="relative min-w-0 flex-1">
              <Radio className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-500" />
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => event.key === "Enter" && submit()}
                disabled={state !== "ACTIVE"}
                className="h-11 w-full rounded-lg border border-blue-200 bg-white pl-10 pr-3 font-mono text-xs font-semibold tracking-wide text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                placeholder="Nhập hoặc quét mã EPC..."
              />
            </div>
            <button onClick={submit} disabled={state !== "ACTIVE" || !input.trim()} className="btn-primary px-4 disabled:opacity-45"><Search className="h-4 w-4" /> Đối chiếu</button>
          </div>
          <div className="my-3 flex items-center gap-3 text-[9px] font-medium uppercase tracking-wider text-slate-300"><span className="h-px flex-1 bg-slate-200" /> hoặc <span className="h-px flex-1 bg-slate-200" /></div>
          <button onClick={simulate} disabled={state !== "ACTIVE"} className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-blue-300 bg-white text-xs font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-45">
            <Play className="h-3.5 w-3.5 fill-current" /> Mô phỏng quét ngẫu nhiên
          </button>
          <div className="mt-3 flex items-center justify-between text-[10px] text-slate-400">
            <span>{hint ? `Đã mô phỏng: ${hint}` : "Thiết bị XR-200 sẵn sàng nhận dữ liệu"}</span>
            <span>{scanAttempts} lượt quét</span>
          </div>
        </div>
        <div className="relative rounded-xl bg-[#0d2d57] p-4 text-white">
          <div className="absolute right-4 top-4"><span className="flex h-7 items-center gap-1.5 rounded-full bg-white/10 px-2.5 text-[9px] font-semibold text-blue-100"><Signal className="h-3 w-3" /> LIVE</span></div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-blue-200/70">Thẻ quét gần nhất</p>
          {latest ? (
            <>
              <p className="mt-3 max-w-[78%] truncate font-mono text-base font-semibold tracking-wide">{latest.epc}</p>
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-3">
                <div><p className="text-[9px] text-blue-200/60">Mã hàng</p><p className="mt-1 text-xs font-semibold">{latest.sku}</p></div>
                <div><p className="text-[9px] text-blue-200/60">Thời gian</p><p className="mt-1 text-xs font-semibold">{latest.time}</p></div>
                <div className="col-span-2"><p className="text-[9px] text-blue-200/60">Tên hàng</p><p className="mt-1 truncate text-xs font-semibold">{latest.name}</p></div>
              </div>
              <div className={`mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-[11px] font-bold ${latest.status === "VALID" ? "bg-emerald-400/15 text-emerald-300" : latest.status === "UNEXPECTED" ? "bg-orange-400/15 text-orange-300" : "bg-red-400/15 text-red-300"}`}>
                {latest.status === "VALID" ? <Check className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                {statusMeta[latest.status].label.toUpperCase()}
              </div>
            </>
          ) : <p className="mt-8 text-sm text-blue-100/50">Chưa có dữ liệu quét</p>}
        </div>
      </div>
    </section>
  );
}

function StatStrip({ rows, attempts, expectedCount }: { rows: ScanRow[]; attempts: number; expectedCount: number }) {
  const stats = [
    { label: "Danh sách kiểm kê", value: expectedCount, icon: Archive, color: "text-blue-600", bg: "bg-blue-50" },
    { label: "Thẻ duy nhất đã quét", value: rows.filter((r) => r.status !== "NOT_SCANNED").length, sub: `${attempts} lượt đọc`, icon: Radio, color: "text-indigo-600", bg: "bg-indigo-50" },
    { label: "Hợp lệ", value: rows.filter((r) => r.status === "VALID").length, icon: PackageCheck, color: "text-emerald-600", bg: "bg-emerald-50" },
    { label: "Không hợp lệ", value: rows.filter((r) => r.status === "INVALID").length, icon: XCircle, color: "text-red-600", bg: "bg-red-50" },
    { label: "Ngoài danh sách", value: rows.filter((r) => r.status === "UNEXPECTED").length, icon: AlertTriangle, color: "text-orange-600", bg: "bg-orange-50" },
    { label: "Chưa quét", value: rows.filter((r) => r.status === "NOT_SCANNED").length, icon: Clock3, color: "text-slate-500", bg: "bg-slate-100" },
  ];
  return (
    <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm md:grid-cols-3 xl:grid-cols-6">
      {stats.map((stat, index) => {
        const Icon = stat.icon;
        return (
          <div key={stat.label} className={`flex min-h-[82px] items-center gap-3 p-4 ${index !== stats.length - 1 ? "border-b border-r border-slate-100 xl:border-b-0" : ""}`}>
            <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${stat.bg} ${stat.color}`}><Icon className="h-[18px] w-[18px]" /></div>
            <div className="min-w-0">
              <p className="truncate text-[9px] font-semibold uppercase tracking-wide text-slate-400">{stat.label}</p>
              <div className="mt-1 flex items-baseline gap-1.5"><span className="text-xl font-bold text-slate-800">{stat.value}</span>{stat.sub && <span className="text-[9px] text-slate-400">{stat.sub}</span>}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ResultsTable({ rows }: { rows: ScanRow[] }) {
  const [filter, setFilter] = useState<Status | "ALL">("ALL");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 6;
  const filtered = rows.filter((row) => (filter === "ALL" || row.status === filter) && `${row.epc} ${row.sku} ${row.name}`.toLowerCase().includes(query.toLowerCase()));
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const filters: { value: Status | "ALL"; label: string }[] = [
    { value: "ALL", label: "Tất cả" },
    { value: "VALID", label: "Hợp lệ" },
    { value: "INVALID", label: "Không hợp lệ" },
    { value: "UNEXPECTED", label: "Ngoài danh sách" },
    { value: "NOT_SCANNED", label: "Chưa quét" },
  ];
  return (
    <section className="panel overflow-hidden">
      <div className="flex flex-col gap-4 px-5 py-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h2 className="section-title"><FileSpreadsheet className="section-icon" /> Kết quả đối chiếu</h2>
          <p className="section-subtitle">Theo dõi kết quả kiểm kê theo thời gian thực</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => window.print()} className="btn-secondary"><Printer className="h-3.5 w-3.5" /> In</button>
          <button onClick={() => alert("Đã tạo tệp báo cáo kiểm kê mẫu.")} className="btn-secondary"><Download className="h-3.5 w-3.5" /> Xuất Excel</button>
        </div>
      </div>
      <div className="flex flex-col gap-3 border-y border-slate-100 bg-slate-50/50 px-5 py-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex gap-1 overflow-x-auto">
          {filters.map((item) => {
            const count = item.value === "ALL" ? rows.length : rows.filter((row) => row.status === item.value).length;
            return <button key={item.value} onClick={() => { setFilter(item.value); setPage(1); }} className={`filter-chip ${filter === item.value ? "filter-chip-active" : ""}`}>{item.label}<span>{count}</span></button>;
          })}
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Tìm EPC, mã hàng..." className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-[11px] outline-none focus:border-blue-400 sm:w-56" />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="data-table">
          <thead><tr><th className="w-14">STT</th><th>Mã EPC / RFID</th><th>Mã hàng</th><th>Tên hàng</th><th>Kết quả đối chiếu</th><th>Quét gần nhất</th><th className="w-12" /></tr></thead>
          <tbody>
            {visible.map((row, index) => (
              <tr key={row.epc}>
                <td className="text-slate-400">{(currentPage - 1) * pageSize + index + 1}</td>
                <td className="font-mono text-[11px] font-semibold text-slate-700">{row.epc}</td>
                <td><span className="rounded bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700">{row.sku}</span></td>
                <td className="min-w-52 font-medium text-slate-700">{row.name}</td>
                <td><StatusBadge status={row.status} /></td>
                <td><span className="flex items-center gap-1.5 text-slate-500"><Clock3 className="h-3 w-3" />{row.time || "—"}</span>{row.scans > 1 && <span className="ml-1 text-[9px] text-blue-500">({row.scans} lượt)</span>}</td>
                <td><button className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><MoreHorizontal className="h-4 w-4" /></button></td>
              </tr>
            ))}
            {visible.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-slate-400">Không tìm thấy kết quả phù hợp.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
        <p className="text-[10px] text-slate-400">Hiển thị {visible.length} / {filtered.length} kết quả</p>
        <div className="flex items-center gap-1">
          <button onClick={() => setPage(Math.max(1, currentPage - 1))} className="page-btn"><ChevronLeft className="h-3.5 w-3.5" /></button>
          {Array.from({ length: totalPages }, (_, index) => index + 1).map((item) => <button key={item} onClick={() => setPage(item)} className={`page-btn ${item === currentPage ? "page-active" : ""}`}>{item}</button>)}
          <button onClick={() => setPage(Math.min(totalPages, currentPage + 1))} className="page-btn"><ChevronRight className="h-3.5 w-3.5" /></button>
        </div>
      </div>
    </section>
  );
}

function InventoryPage() {
  const [sessionState, setSessionState] = useState<SessionState>("ACTIVE");
  const [scope, setScope] = useState<"WAREHOUSE" | "SHOWROOM">("WAREHOUSE");
  const [scans, setScans] = useState<ScanRow[]>(initialScans);
  const [latest, setLatest] = useState<ScanRow | undefined>(initialScans[0]);
  const [attempts, setAttempts] = useState(initialScans.reduce((sum, item) => sum + item.scans, 0));
  const sessionExpectedEpcs = useMemo(() => catalog.filter((item) => item.site === scope && item.active && item.sku !== "TB-00921").map((item) => item.epc), [scope]);
  const rows = useMemo(() => {
    const scannedEpcs = new Set(scans.map((item) => item.epc));
    const missing = catalog
      .filter((item) => sessionExpectedEpcs.includes(item.epc) && !scannedEpcs.has(item.epc))
      .map<ScanRow>((item) => ({ epc: item.epc, sku: item.sku, name: item.name, status: "NOT_SCANNED", scans: 0 }));
    return [...scans, ...missing];
  }, [scans, sessionExpectedEpcs]);

  const changeScope = (nextScope: "WAREHOUSE" | "SHOWROOM") => {
    setScope(nextScope);
    setScans([]);
    setLatest(undefined);
    setAttempts(0);
    setSessionState("ACTIVE");
  };

  const scan = (epc: string) => {
    if (sessionState !== "ACTIVE") return;
    const now = new Date().toLocaleTimeString("vi-VN", { hour12: false });
    const existing = scans.find((item) => item.epc === epc);
    if (existing) {
      const updated = { ...existing, time: now, scans: existing.scans + 1 };
      setScans((items) => [updated, ...items.filter((item) => item.epc !== epc)]);
      setLatest(updated);
      setAttempts((value) => value + 1);
      return;
    }
    const tag = catalog.find((item) => item.epc === epc);
    let row: ScanRow;
    if (!tag) row = { epc, sku: "—", name: "Thẻ chưa đăng ký", status: "INVALID", time: now, scans: 1 };
    else if (!tag.active) row = { epc, sku: tag.sku, name: tag.name, status: "INVALID", time: now, scans: 1 };
    else if (!sessionExpectedEpcs.includes(epc)) row = { epc, sku: tag.sku, name: `${tag.name} · Sai vị trí (${tag.site === "WAREHOUSE" ? "Kho" : "Showroom"})`, status: "UNEXPECTED", time: now, scans: 1 };
    else row = { epc, sku: tag.sku, name: tag.name, status: "VALID", time: now, scans: 1 };
    setScans((items) => [row, ...items]);
    setLatest(row);
    setAttempts((value) => value + 1);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div><h1 className="page-title">Kiểm kê RFID</h1><p className="page-subtitle">Quét và đối chiếu hàng hóa theo đúng phạm vi kho hoặc showroom</p></div>
        <div className="flex items-center gap-1.5 text-[10px] text-slate-400"><RefreshCw className="h-3 w-3" /> Dữ liệu cập nhật theo thời gian thực</div>
      </div>
      <StatStrip rows={rows} attempts={attempts} expectedCount={sessionExpectedEpcs.length} />
      <div className="grid gap-4 xl:grid-cols-[0.86fr_1.14fr]"><SessionInfo state={sessionState} setState={setSessionState} scope={scope} onScopeChange={changeScope} /><ScanConsole state={sessionState} latest={latest} onScan={scan} scanAttempts={attempts} /></div>
      <ResultsTable rows={rows} />
    </div>
  );
}

type ReaderTag = { id: string; reads: number; lastSeen: string; rssi: number };

function ReaderTestPage() {
  const [mode, setMode] = useState<"UHF RFID" | "NFC">("UHF RFID");
  const [running, setRunning] = useState(false);
  const [tags, setTags] = useState<ReaderTag[]>([]);
  const [totalReads, setTotalReads] = useState(0);
  const [input, setInput] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  useEffect(() => {
    if (!running || startedAt === null) return;
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 500);
    return () => window.clearInterval(timer);
  }, [running, startedAt]);

  const recordRead = (rawId: string) => {
    const id = rawId.trim().replace(/\s+/g, "").toUpperCase();
    if (!id) return;
    const lastSeen = new Date().toLocaleTimeString("vi-VN", { hour12: false });
    const rssi = -35 - Math.floor(Math.random() * 48);
    setTags((current) => {
      const found = current.find((tag) => tag.id === id);
      return found
        ? [{ ...found, reads: found.reads + 1, lastSeen, rssi }, ...current.filter((tag) => tag.id !== id)]
        : [{ id, reads: 1, lastSeen, rssi }, ...current];
    });
    setTotalReads((count) => count + 1);
  };
  const submit = () => { recordRead(input); setInput(""); };
  const simulateBurst = () => {
    if (!running) setRunning(true);
    if (startedAt === null) setStartedAt(Date.now() - elapsed * 1000);
    ["E200341201A01901", "E200341201A01902", "E200341201A01903", "E200341201A01901", "E200341201A01904", "E200341201A01905", "E200341201A01902"].forEach((id, index) => {
      window.setTimeout(() => recordRead(id), index * 90);
    });
  };
  const toggleRunning = () => {
    if (running) setRunning(false);
    else {
      setStartedAt(Date.now() - elapsed * 1000);
      setRunning(true);
    }
  };
  const reset = () => { setRunning(false); setTags([]); setTotalReads(0); setElapsed(0); setStartedAt(null); setInput(""); };
  const formatElapsed = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;
  const summary: { label: string; value: string | number; icon: typeof Tag }[] = [
    { label: "Thẻ duy nhất", value: tags.length, icon: Tag },
    { label: "Tổng lượt đọc", value: totalReads, icon: Radio },
    { label: "Đọc trùng", value: Math.max(0, totalReads - tags.length), icon: RefreshCw },
    { label: "Thời gian", value: formatElapsed, icon: Clock3 },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-600">Chainway C5 · Device lab</p><h1 className="page-title">Kiểm tra đầu đọc RFID / NFC</h1><p className="page-subtitle">Đọc thử thẻ, xem số thẻ duy nhất và số lượt nhận được từ đầu đọc.</p></div>
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] font-semibold text-amber-800"><span className="h-2 w-2 rounded-full bg-amber-500" /> Chưa kết nối SDK Chainway</div>
      </div>

      <section className="overflow-hidden rounded-2xl bg-[#0b2447] text-white shadow-lg shadow-blue-950/10">
        <div className="flex flex-col gap-5 p-5 sm:p-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-blue-500/20 text-blue-200"><Radio className="h-6 w-6" /></div><div><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-blue-200/70">Chế độ đọc</p><div className="mt-2 flex rounded-lg bg-white/10 p-1">
            {(["UHF RFID", "NFC"] as const).map((item) => <button key={item} onClick={() => setMode(item)} className={`rounded-md px-4 py-2 text-xs font-bold transition ${mode === item ? "bg-white text-blue-900 shadow" : "text-blue-100 hover:bg-white/10"}`}>{item}</button>)}
          </div></div></div>
          <div className="flex flex-wrap gap-2">
            <button onClick={toggleRunning} className={`flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-bold transition ${running ? "bg-amber-400 text-amber-950 hover:bg-amber-300" : "bg-emerald-400 text-emerald-950 hover:bg-emerald-300"}`}>{running ? <CirclePause className="h-4 w-4" /> : <CirclePlay className="h-4 w-4" />}{running ? "Tạm dừng" : "Bắt đầu đọc"}</button>
            <button onClick={simulateBurst} className="flex h-10 items-center gap-2 rounded-lg border border-white/20 px-4 text-xs font-semibold text-white hover:bg-white/10"><Play className="h-3.5 w-3.5 fill-current" /> Đọc thử 7 lượt</button>
            <button onClick={reset} className="flex h-10 items-center gap-2 rounded-lg border border-white/20 px-3 text-xs font-semibold text-blue-100 hover:bg-white/10"><RefreshCw className="h-3.5 w-3.5" /> Làm mới</button>
          </div>
        </div>
        <div className="grid grid-cols-2 border-t border-white/10 sm:grid-cols-4">
          {summary.map(({ label, value, icon: Icon }) => <div key={label} className="flex items-center gap-3 border-b border-r border-white/10 px-5 py-4 sm:border-b-0"><div className="grid h-9 w-9 place-items-center rounded-lg bg-white/10 text-blue-200"><Icon className="h-4 w-4" /></div><div><p className="text-[9px] font-semibold uppercase tracking-wide text-blue-100/60">{label}</p><p className="mt-0.5 text-xl font-bold tabular-nums">{value}</p></div></div>)}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
        <section className="panel p-5">
          <h2 className="section-title"><Tag className="section-icon" /> Nhận mã thẻ</h2>
          <p className="section-subtitle">Thử nhập mã hoặc dùng bàn phím giả lập của đầu đọc (mã + Enter).</p>
          <form onSubmit={(event) => { event.preventDefault(); submit(); }} className="mt-5 space-y-3">
            <label htmlFor="reader-tag-input" className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{mode === "UHF RFID" ? "EPC / mã RFID" : "UID / mã NFC"}</label>
            <input id="reader-tag-input" value={input} onChange={(event) => setInput(event.target.value)} placeholder={mode === "UHF RFID" ? "Ví dụ: E200341201A01901" : "Ví dụ: 04A1B2C3D4"} className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs font-semibold outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
            <button disabled={!input.trim()} className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-40"><Plus className="h-4 w-4" /> Ghi nhận lượt đọc</button>
          </form>
          <div className="mt-5 rounded-lg border border-blue-100 bg-blue-50/70 p-3.5"><p className="text-[10px] font-bold text-blue-900">Đang chờ dữ liệu từ thiết bị</p><p className="mt-1 text-[10px] leading-5 text-blue-800/70">Màn hình này nhận được mã khi C5 gửi qua bàn phím giả lập. Để đọc UHF/NFC trực tiếp cần nối Android với SDK hoặc broadcast của Chainway.</p></div>
        </section>

        <section className="panel overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4"><div><h2 className="section-title"><FileSpreadsheet className="section-icon" /> Thẻ đã đọc</h2><p className="section-subtitle">{tags.length} mã khác nhau · sắp xếp theo lần đọc gần nhất</p></div><span className={`rounded-full px-2.5 py-1 text-[9px] font-bold ${running ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{running ? "ĐANG ĐỌC" : "ĐÃ DỪNG"}</span></div>
          <div className="max-h-[390px] overflow-auto">
            {tags.length ? <table className="data-table"><thead className="sticky top-0"><tr><th>Mã thẻ</th><th>Lượt</th><th>RSSI</th><th>Lần cuối</th></tr></thead><tbody>{tags.map((tag) => <tr key={tag.id}><td className="font-mono text-[10px] font-bold text-slate-700">{tag.id}</td><td><span className="rounded-md bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700">{tag.reads}</span></td><td className="text-slate-500">{tag.rssi} dBm</td><td className="text-slate-500">{tag.lastSeen}</td></tr>)}</tbody></table> : <div className="grid min-h-56 place-items-center px-6 text-center"><div><div className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-slate-50 text-slate-300"><Radio className="h-5 w-5" /></div><p className="mt-3 text-xs font-semibold text-slate-600">Chưa nhận được thẻ nào</p><p className="mt-1 text-[10px] text-slate-400">Bắt đầu đọc hoặc nhấn “Đọc thử 7 lượt”.</p></div></div>}
          </div>
        </section>
      </div>
    </div>
  );
}

function WarehousePage({ products, onTransfer }: { products: Product[]; onTransfer: (sku: string, from: "warehouseStock" | "displayStock", to: "warehouseStock" | "displayStock", quantity: number) => boolean }) {
  const [query, setQuery] = useState("");
  const [movement, setMovement] = useState<"ALL" | "IN" | "OUT">("ALL");
  const [stockScope, setStockScope] = useState<"ALL" | "WAREHOUSE" | "SHOWROOM">("ALL");
  const [transferOpen, setTransferOpen] = useState(false);
  const [transferSku, setTransferSku] = useState(products[0].sku);
  const [transferFrom, setTransferFrom] = useState<"warehouseStock" | "displayStock">("warehouseStock");
  const [transferQuantity, setTransferQuantity] = useState("1");
  const [transferError, setTransferError] = useState("");
  const filtered = products.filter((item) => `${item.sku} ${item.name} ${item.location}`.toLowerCase().includes(query.toLowerCase()));
  const lowStock = products.filter((item) => item.warehouseStock < item.minStock).length;
  const submitTransfer = () => {
    const quantity = Number(transferQuantity);
    if (!Number.isInteger(quantity) || quantity <= 0) return setTransferError("Số lượng điều chuyển không hợp lệ.");
    const success = onTransfer(transferSku, transferFrom, transferFrom === "warehouseStock" ? "displayStock" : "warehouseStock", quantity);
    if (!success) return setTransferError("Số lượng nguồn không đủ để điều chuyển.");
    setTransferError("");
    setTransferOpen(false);
  };
  const movements = [
    { id: "NK-240608-018", type: "IN", time: "10:32", sku: "VT-00128", name: "Van bi inox 304 DN25", quantity: 40, source: "Nhà cung cấp Minh Phát" },
    { id: "XK-240608-027", type: "OUT", time: "10:08", sku: "TB-00312", name: "Máy khoan pin Bosch 18V", quantity: 3, source: "Xưởng bảo trì số 2" },
    { id: "NK-240608-017", type: "IN", time: "09:46", sku: "NG-00058", name: "Cảm biến tiệm cận", quantity: 25, source: "Kho chi nhánh Đà Nẵng" },
    { id: "XK-240608-026", type: "OUT", time: "09:21", sku: "VT-00087", name: "Vòng bi SKF 6205", quantity: 12, source: "Xưởng sản xuất A" },
  ].filter((item) => movement === "ALL" || item.type === movement);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div><h1 className="page-title">Kho & showroom</h1><p className="page-subtitle">Theo dõi tồn kho, hàng trưng bày và luân chuyển giữa các địa điểm</p></div>
        <div className="flex flex-wrap gap-2"><button onClick={() => setTransferOpen(true)} className="btn-secondary"><RefreshCw className="h-4 w-4 text-indigo-600" /> Điều chuyển</button><button onClick={() => alert("Đã mở phiếu nhập kho mới.")} className="btn-secondary"><ArrowDownToLine className="h-4 w-4 text-emerald-600" /> Nhập kho</button><button onClick={() => alert("Đã mở phiếu xuất kho mới.")} className="btn-primary"><ArrowUpFromLine className="h-4 w-4" /> Xuất kho</button></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Tồn kho khả dụng", products.reduce((sum, item) => sum + item.warehouseStock, 0).toLocaleString("vi-VN"), "đơn vị trong kho", Boxes, "text-blue-600", "bg-blue-50"],
          ["Hàng trưng bày", products.reduce((sum, item) => sum + item.displayStock, 0).toLocaleString("vi-VN"), "đơn vị tại showroom", Building2, "text-indigo-600", "bg-indigo-50"],
          ["Giá trị tồn kho", formatMoney(products.reduce((sum, item) => sum + item.stock * item.cost, 0)), "theo giá vốn", Banknote, "text-indigo-600", "bg-indigo-50"],
          ["Cần bổ sung", String(lowStock), "mã dưới tồn tối thiểu", AlertTriangle, "text-red-600", "bg-red-50"],
        ].map(([label, value, sub, Icon, color, bg]) => <div key={String(label)} className="panel p-5"><div className="flex items-start justify-between"><div><p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{String(label)}</p><p className="mt-2 text-xl font-bold text-slate-900">{String(value)}</p><p className="mt-1 text-[10px] text-slate-400">{String(sub)}</p></div><div className={`grid h-10 w-10 place-items-center rounded-xl ${String(bg)} ${String(color)}`}><Icon className="h-5 w-5" /></div></div></div>)}
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.45fr_0.75fr]">
        <section className="panel overflow-hidden">
          <div className="panel-heading">
            <div><h2 className="section-title"><PackageSearch className="section-icon" /> Tồn hàng theo địa điểm</h2><p className="section-subtitle">Phân biệt tồn khả dụng, hàng trưng bày và hàng cách ly</p></div>
            <div className="flex items-center gap-2"><select value={stockScope} onChange={(event) => setStockScope(event.target.value as "ALL" | "WAREHOUSE" | "SHOWROOM")} className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-[10px] font-semibold outline-none"><option value="ALL">Tất cả địa điểm</option><option value="WAREHOUSE">Kho trung tâm</option><option value="SHOWROOM">Showroom Hà Nội</option></select><div className="relative"><Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} className="h-9 w-48 rounded-lg border border-slate-200 pl-9 pr-3 text-[11px] outline-none focus:border-blue-400" placeholder="Tìm hàng..." /></div></div>
          </div>
          <div className="overflow-x-auto"><table className="data-table"><thead><tr><th>Mã hàng</th><th>Tên hàng</th><th>Vị trí kho</th>{stockScope !== "SHOWROOM" && <th>Trong kho</th>}{stockScope !== "WAREHOUSE" && <th>Trưng bày</th>}<th>Cách ly</th><th>Tổng tồn</th><th>Trạng thái</th></tr></thead><tbody>{filtered.map((item) => {
            const low = item.warehouseStock < item.minStock;
            return <tr key={item.sku}><td className="font-bold text-blue-700">{item.sku}</td><td className="min-w-52 font-medium text-slate-700">{item.name}</td><td><span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-[10px] font-semibold">{item.location}</span></td>{stockScope !== "SHOWROOM" && <td><span className="text-sm font-bold text-slate-800">{item.warehouseStock}</span> <span className="text-[9px] text-slate-400">{item.unit}</span></td>}{stockScope !== "WAREHOUSE" && <td><span className="text-sm font-bold text-indigo-700">{item.displayStock}</span> <span className="text-[9px] text-slate-400">{item.unit}</span></td>}<td className={item.quarantineStock ? "font-bold text-orange-600" : "text-slate-400"}>{item.quarantineStock}</td><td className="font-bold">{item.stock}</td><td><span className={`status-badge ${low ? "status-invalid" : "status-valid"}`}><span className={`h-1.5 w-1.5 rounded-full ${low ? "bg-red-500" : "bg-emerald-500"}`} />{low ? "Cần bổ sung" : "Đủ tồn"}</span></td></tr>;
          })}</tbody></table></div>
        </section>
        <section className="panel">
          <div className="panel-heading"><div><h2 className="section-title"><History className="section-icon" /> Luân chuyển gần đây</h2><p className="section-subtitle">Phiếu nhập xuất trong ngày</p></div></div>
          <div className="flex gap-1 border-y border-slate-100 bg-slate-50/60 px-4 py-2">{(["ALL", "IN", "OUT"] as const).map((value) => <button key={value} onClick={() => setMovement(value)} className={`filter-chip ${movement === value ? "filter-chip-active" : ""}`}>{value === "ALL" ? "Tất cả" : value === "IN" ? "Nhập kho" : "Xuất kho"}</button>)}</div>
          <div className="divide-y divide-slate-100">{movements.map((item) => <div key={item.id} className="flex gap-3 p-4"><div className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${item.type === "IN" ? "bg-emerald-50 text-emerald-600" : "bg-blue-50 text-blue-600"}`}>{item.type === "IN" ? <ArrowDownToLine className="h-4 w-4" /> : <ArrowUpFromLine className="h-4 w-4" />}</div><div className="min-w-0 flex-1"><div className="flex justify-between"><p className="truncate text-[11px] font-bold text-slate-700">{item.name}</p><span className="ml-2 text-[9px] text-slate-400">{item.time}</span></div><p className="mt-1 text-[9px] text-slate-400">{item.id} · {item.source}</p></div><span className={`text-xs font-bold ${item.type === "IN" ? "text-emerald-600" : "text-blue-600"}`}>{item.type === "IN" ? "+" : "−"}{item.quantity}</span></div>)}</div>
        </section>
      </div>
      {transferOpen && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4" onMouseDown={() => setTransferOpen(false)}><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" onMouseDown={(event) => event.stopPropagation()}><div className="flex items-start justify-between"><div><p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">Phiếu điều chuyển nội bộ</p><h3 className="mt-1 text-base font-bold text-slate-900">Kho trung tâm ↔ Showroom</h3></div><button onClick={() => setTransferOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X className="h-4 w-4" /></button></div><label className="mt-5 block text-[10px] font-bold uppercase text-slate-500">Hàng hóa</label><select value={transferSku} onChange={(event) => { setTransferSku(event.target.value); setTransferError(""); }} className="mt-2 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold outline-none">{products.map((item) => <option key={item.sku} value={item.sku}>{item.sku} — {item.name}</option>)}</select><label className="mt-4 block text-[10px] font-bold uppercase text-slate-500">Chiều điều chuyển</label><div className="mt-2 grid grid-cols-2 gap-2"><button onClick={() => { setTransferFrom("warehouseStock"); setTransferError(""); }} className={`rounded-lg border p-3 text-left ${transferFrom === "warehouseStock" ? "border-blue-500 bg-blue-50 ring-1 ring-blue-500" : "border-slate-200"}`}><p className="text-[10px] font-bold text-slate-700">Kho → Showroom</p><p className="mt-1 text-[9px] text-slate-400">Bổ sung hàng trưng bày</p></button><button onClick={() => { setTransferFrom("displayStock"); setTransferError(""); }} className={`rounded-lg border p-3 text-left ${transferFrom === "displayStock" ? "border-blue-500 bg-blue-50 ring-1 ring-blue-500" : "border-slate-200"}`}><p className="text-[10px] font-bold text-slate-700">Showroom → Kho</p><p className="mt-1 text-[9px] text-slate-400">Thu hồi hàng trưng bày</p></button></div><label className="mt-4 block text-[10px] font-bold uppercase text-slate-500">Số lượng</label><input value={transferQuantity} onChange={(event) => { setTransferQuantity(event.target.value.replace(/\D/g, "")); setTransferError(""); }} className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm font-bold outline-none focus:border-blue-500" /><div className="mt-3 rounded-lg bg-slate-50 p-3 text-[10px] text-slate-500">Khả dụng: <b>{products.find((item) => item.sku === transferSku)?.[transferFrom]}</b> đơn vị tại nguồn</div>{transferError && <p className="mt-2 text-[10px] font-semibold text-red-600">{transferError}</p>}<div className="mt-5 flex justify-end gap-2"><button onClick={() => setTransferOpen(false)} className="btn-secondary">Hủy</button><button onClick={submitTransfer} className="btn-primary"><RefreshCw className="h-4 w-4" /> Xác nhận điều chuyển</button></div></div></div>}
    </div>
  );
}

function ProductsPage({ products }: { products: Product[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Tất cả");
  const categories = ["Tất cả", ...Array.from(new Set(products.map((item) => item.category)))];
  const filtered = products.filter((item) => (category === "Tất cả" || item.category === category) && `${item.sku} ${item.name}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><h1 className="page-title">Danh mục hàng hóa</h1><p className="page-subtitle">Dữ liệu hàng hóa dùng chung cho quản lý kho, giá và kiểm kê RFID</p></div><button onClick={() => alert("Biểu mẫu tạo hàng hóa mới đã sẵn sàng.")} className="btn-primary"><Plus className="h-4 w-4" /> Thêm hàng hóa</button></div>
      <section className="panel overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 md:flex-row md:items-center md:justify-between">
          <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} className="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-xs outline-none focus:border-blue-400 sm:w-80" placeholder="Tìm mã hoặc tên hàng..." /></div>
          <div className="flex items-center gap-2"><span className="text-[10px] text-slate-400">Nhóm hàng</span><select value={category} onChange={(event) => setCategory(event.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-[11px] font-medium text-slate-600 outline-none">{categories.map((item) => <option key={item}>{item}</option>)}</select><button className="btn-secondary"><Download className="h-3.5 w-3.5" /> Xuất dữ liệu</button></div>
        </div>
        <div className="overflow-x-auto"><table className="data-table"><thead><tr><th>STT</th><th>Mã hàng</th><th>Tên hàng</th><th>Nhóm hàng</th><th>ĐVT</th><th>Vị trí</th><th>Giá bán</th><th>Trong kho</th><th>Trưng bày</th><th>Tổng tồn</th><th /></tr></thead><tbody>{filtered.map((item, index) => <tr key={item.sku}><td className="text-slate-400">{index + 1}</td><td><span className="rounded bg-blue-50 px-2 py-1 font-bold text-blue-700">{item.sku}</span></td><td className="min-w-60 font-semibold text-slate-700">{item.name}</td><td>{item.category}</td><td>{item.unit}</td><td className="font-mono text-[10px]">{item.location}</td><td className="font-bold text-slate-700">{formatMoney(item.price)}</td><td className="font-bold text-slate-700">{item.warehouseStock}</td><td className="font-bold text-indigo-700">{item.displayStock}</td><td><span className={`font-bold ${item.warehouseStock < item.minStock ? "text-red-600" : "text-slate-700"}`}>{item.stock}</span></td><td><button className="rounded p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-600"><PencilLine className="h-4 w-4" /></button></td></tr>)}</tbody></table></div>
        <div className="border-t border-slate-100 px-5 py-3 text-[10px] text-slate-400">Hiển thị {filtered.length} / {products.length} hàng hóa</div>
      </section>
    </div>
  );
}

function PricesPage({ products, onUpdatePrice }: { products: Product[]; onUpdatePrice: (sku: string, price: number) => void }) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);
  const [newPrice, setNewPrice] = useState("");
  const filtered = products.filter((item) => `${item.sku} ${item.name}`.toLowerCase().includes(query.toLowerCase()));
  const changed = products.filter((item) => item.price !== item.previousPrice).length;
  const openEdit = (item: Product) => { setEditing(item); setNewPrice(String(item.price)); };
  const save = () => {
    const value = Number(newPrice);
    if (!editing || !Number.isFinite(value) || value <= 0) return;
    onUpdatePrice(editing.sku, value);
    setEditing(null);
  };
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><h1 className="page-title">Quản lý giá hàng</h1><p className="page-subtitle">Thiết lập giá bán, theo dõi biên lợi nhuận và lịch sử thay đổi</p></div><div className="flex gap-2"><button className="btn-secondary"><Upload className="h-3.5 w-3.5" /> Import bảng giá</button><button onClick={() => alert("Đã tạo bản nháp bảng giá mới.")} className="btn-primary"><Plus className="h-4 w-4" /> Tạo bảng giá</button></div></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Hàng hóa có giá", products.length, "100% danh mục", Banknote, "text-blue-600"],
          ["Giá vừa thay đổi", changed, "trong kỳ hiện tại", TrendingUp, "text-emerald-600"],
          ["Biên lợi nhuận TB", `${Math.round(products.reduce((sum, item) => sum + ((item.price - item.cost) / item.price) * 100, 0) / products.length)}%`, "theo giá bán hiện tại", BarChart3, "text-indigo-600"],
          ["Chờ kiểm kê giá", initialPriceAudits.filter((item) => item.status === "PENDING").length, "nhãn chưa đối chiếu", Clock3, "text-orange-600"],
        ].map(([label, value, sub, Icon, color]) => <div key={String(label)} className="panel flex items-center justify-between p-5"><div><p className="text-[10px] text-slate-400">{String(label)}</p><p className="mt-1.5 text-2xl font-bold text-slate-800">{String(value)}</p><p className="mt-1 text-[9px] text-slate-400">{String(sub)}</p></div><Icon className={`h-6 w-6 ${String(color)}`} /></div>)}
      </div>
      <section className="panel overflow-hidden">
        <div className="panel-heading"><div><h2 className="section-title"><Banknote className="section-icon" /> Bảng giá bán chuẩn</h2><p className="section-subtitle">Áp dụng tại Kho trung tâm · Hiệu lực từ 08/06/2025</p></div><div className="relative"><Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} className="h-9 w-60 rounded-lg border border-slate-200 pl-9 pr-3 text-[11px] outline-none focus:border-blue-400" placeholder="Tìm mã hoặc tên hàng..." /></div></div>
        <div className="overflow-x-auto"><table className="data-table"><thead><tr><th>Mã hàng</th><th>Tên hàng</th><th>Giá vốn</th><th>Giá trước</th><th>Giá hiện tại</th><th>Thay đổi</th><th>Biên LN</th><th>Cập nhật</th></tr></thead><tbody>{filtered.map((item) => {
          const delta = ((item.price - item.previousPrice) / item.previousPrice) * 100;
          const margin = ((item.price - item.cost) / item.price) * 100;
          return <tr key={item.sku}><td className="font-bold text-blue-700">{item.sku}</td><td className="min-w-56 font-semibold text-slate-700">{item.name}</td><td>{formatMoney(item.cost)}</td><td className="text-slate-400">{formatMoney(item.previousPrice)}</td><td className="text-xs font-bold text-slate-900">{formatMoney(item.price)}</td><td>{delta === 0 ? <span className="text-slate-400">—</span> : <span className={`inline-flex items-center gap-1 font-bold ${delta > 0 ? "text-emerald-600" : "text-red-600"}`}>{delta > 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}{Math.abs(delta).toFixed(1)}%</span>}</td><td><span className={`font-bold ${margin >= 25 ? "text-emerald-600" : "text-orange-600"}`}>{margin.toFixed(1)}%</span></td><td><button onClick={() => openEdit(item)} className="btn-secondary h-8"><PencilLine className="h-3.5 w-3.5" /> Sửa giá</button></td></tr>;
        })}</tbody></table></div>
      </section>
      {editing && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4" onMouseDown={() => setEditing(null)}><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" onMouseDown={(event) => event.stopPropagation()}><div className="flex items-start justify-between"><div><p className="text-[10px] font-bold uppercase tracking-wider text-blue-600">Điều chỉnh giá bán</p><h3 className="mt-1 text-base font-bold text-slate-900">{editing.name}</h3><p className="mt-1 text-[11px] text-slate-400">{editing.sku}</p></div><button onClick={() => setEditing(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X className="h-4 w-4" /></button></div><div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4"><div><p className="text-[9px] uppercase text-slate-400">Giá vốn</p><p className="mt-1 text-xs font-bold">{formatMoney(editing.cost)}</p></div><div><p className="text-[9px] uppercase text-slate-400">Giá đang áp dụng</p><p className="mt-1 text-xs font-bold">{formatMoney(editing.price)}</p></div></div><label className="mt-5 block text-[10px] font-bold uppercase tracking-wide text-slate-500">Giá bán mới</label><div className="relative mt-2"><input autoFocus value={newPrice} onChange={(event) => setNewPrice(event.target.value.replace(/\D/g, ""))} className="h-12 w-full rounded-lg border border-slate-200 px-4 pr-10 text-base font-bold outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /><span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-slate-400">₫</span></div><div className="mt-5 flex justify-end gap-2"><button onClick={() => setEditing(null)} className="btn-secondary">Hủy</button><button onClick={save} className="btn-primary"><Check className="h-4 w-4" /> Lưu & áp dụng</button></div></div></div>}
    </div>
  );
}

function PriceAuditPage({ products }: { products: Product[] }) {
  const [rows, setRows] = useState(initialPriceAudits);
  const [selectedSku, setSelectedSku] = useState(products.find((item) => initialPriceAudits.some((row) => row.sku === item.sku && row.status === "PENDING"))?.sku || products[0].sku);
  const [shelfPrice, setShelfPrice] = useState("");
  const selected = products.find((item) => item.sku === selectedSku)!;
  const checked = rows.filter((item) => item.status !== "PENDING").length;
  const mismatches = rows.filter((item) => item.status === "MISMATCH").length;
  const checkPrice = () => {
    const price = Number(shelfPrice);
    if (!Number.isFinite(price) || price <= 0) return;
    setRows((items) => items.map((item) => item.sku === selectedSku ? { ...item, shelfPrice: price, status: price === selected.price ? "MATCHED" : "MISMATCH", checkedAt: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) } : item));
    setShelfPrice("");
  };
  const syncLabel = (sku: string) => setRows((items) => items.map((item) => {
    const product = products.find((productItem) => productItem.sku === sku);
    return item.sku === sku && product ? { ...item, shelfPrice: product.price, status: "MATCHED", checkedAt: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) } : item;
  }));
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between"><div><h1 className="page-title">Kiểm kê giá hàng</h1><p className="page-subtitle">Đối chiếu giá niêm yết trên kệ với bảng giá đang áp dụng trên hệ thống</p></div><span className="inline-flex items-center gap-2 text-[10px] text-slate-400"><RefreshCw className="h-3.5 w-3.5" /> Phiên KG-2025-0608-001 · Kho trung tâm</span></div>
      <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:grid-cols-4">
        {[["Danh sách kiểm kê", rows.length, Archive, "text-blue-600", "bg-blue-50"], ["Đã đối chiếu", checked, ClipboardCheck, "text-indigo-600", "bg-indigo-50"], ["Giá khớp", rows.filter((item) => item.status === "MATCHED").length, Check, "text-emerald-600", "bg-emerald-50"], ["Sai lệch giá", mismatches, AlertTriangle, "text-red-600", "bg-red-50"]].map(([label, value, Icon, color, bg]) => <div key={String(label)} className="flex min-h-24 items-center gap-3 border-b border-r border-slate-100 p-4 lg:border-b-0"><div className={`grid h-10 w-10 place-items-center rounded-xl ${String(bg)} ${String(color)}`}><Icon className="h-5 w-5" /></div><div><p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">{String(label)}</p><p className="mt-1 text-xl font-bold text-slate-800">{String(value)}</p></div></div>)}
      </div>
      <div className="grid gap-4 xl:grid-cols-[0.72fr_1.28fr]">
        <section className="panel overflow-hidden">
          <div className="bg-[#0d2d57] p-5 text-white"><div className="flex items-center justify-between"><div><p className="text-[9px] font-bold uppercase tracking-[0.15em] text-blue-200/70">Trạm kiểm kê giá</p><h2 className="mt-1 text-sm font-bold">Quét mã hàng & nhập giá kệ</h2></div><span className="rounded-full bg-emerald-400/15 px-2.5 py-1 text-[9px] font-bold text-emerald-300">● ĐANG HOẠT ĐỘNG</span></div></div>
          <div className="p-5"><label className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Mã hàng / Barcode</label><select value={selectedSku} onChange={(event) => setSelectedSku(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold outline-none focus:border-blue-500">{products.map((item) => <option key={item.sku} value={item.sku}>{item.sku} — {item.name}</option>)}</select><div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/60 p-4"><p className="text-[10px] text-slate-400">Giá trên hệ thống</p><p className="mt-1 text-2xl font-extrabold text-blue-700">{formatMoney(selected.price)}</p><p className="mt-2 text-[10px] text-slate-500">{selected.name}</p></div><label className="mt-4 block text-[10px] font-bold uppercase tracking-wide text-slate-500">Giá niêm yết thực tế</label><div className="relative mt-2"><input value={shelfPrice} onChange={(event) => setShelfPrice(event.target.value.replace(/\D/g, ""))} onKeyDown={(event) => event.key === "Enter" && checkPrice()} className="h-12 w-full rounded-lg border border-slate-200 px-4 pr-10 text-base font-bold outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" placeholder="Nhập giá trên nhãn..." /><span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-slate-400">₫</span></div><button onClick={checkPrice} disabled={!shelfPrice} className="btn-primary mt-3 h-11 w-full disabled:opacity-40"><Calculator className="h-4 w-4" /> Đối chiếu giá</button><p className="mt-3 text-center text-[9px] leading-4 text-slate-400">Giá nhập được so sánh chính xác với bảng giá hiệu lực. Quét lại không tạo thêm dòng kiểm kê.</p></div>
        </section>
        <section className="panel overflow-hidden">
          <div className="panel-heading"><div><h2 className="section-title"><FileSpreadsheet className="section-icon" /> Kết quả kiểm kê giá</h2><p className="section-subtitle">Danh sách hàng hóa riêng của phiên KG-2025-0608-001</p></div><button onClick={() => alert("Đã tạo báo cáo sai lệch giá mẫu.")} className="btn-secondary"><Download className="h-3.5 w-3.5" /> Xuất báo cáo</button></div>
          <div className="overflow-x-auto"><table className="data-table"><thead><tr><th>Mã hàng</th><th>Tên hàng</th><th>Giá hệ thống</th><th>Giá tại kệ</th><th>Chênh lệch</th><th>Kết quả</th><th>Xử lý</th></tr></thead><tbody>{rows.map((row) => {
            const product = products.find((item) => item.sku === row.sku)!;
            const difference = row.shelfPrice === undefined ? undefined : row.shelfPrice - product.price;
            return <tr key={row.sku}><td className="font-bold text-blue-700">{row.sku}</td><td className="min-w-52 font-semibold text-slate-700">{product.name}</td><td className="font-bold">{formatMoney(product.price)}</td><td>{row.shelfPrice === undefined ? "—" : formatMoney(row.shelfPrice)}</td><td className={difference === undefined || difference === 0 ? "text-slate-400" : difference > 0 ? "font-bold text-orange-600" : "font-bold text-red-600"}>{difference === undefined ? "—" : difference === 0 ? "0 ₫" : `${difference > 0 ? "+" : "−"}${formatMoney(Math.abs(difference))}`}</td><td>{row.status === "MATCHED" ? <span className="status-badge status-valid"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Khớp giá</span> : row.status === "MISMATCH" ? <span className="status-badge status-invalid"><span className="h-1.5 w-1.5 rounded-full bg-red-500" />Sai lệch</span> : <span className="status-badge status-not-scanned"><span className="h-1.5 w-1.5 rounded-full bg-slate-400" />Chưa kiểm</span>}</td><td>{row.status === "MISMATCH" ? <button onClick={() => syncLabel(row.sku)} className="btn-secondary h-8 text-blue-600">In lại nhãn</button> : <span className="text-[9px] text-slate-400">{row.checkedAt || "—"}</span>}</td></tr>;
          })}</tbody></table></div>
        </section>
      </div>
    </div>
  );
}

function DashboardPage({ products, onNavigate }: { products: Product[]; onNavigate: (view: View) => void }) {
  const valid = initialScans.filter((item) => item.status === "VALID").length;
  const progress = Math.round((valid / expectedEpcs.length) * 100);
  const stockValue = products.reduce((sum, item) => sum + item.stock * item.cost, 0);
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><h1 className="page-title">Trung tâm điều hành kho</h1><p className="page-subtitle">Tổng hợp tồn kho, giá hàng và hoạt động kiểm kê hôm nay</p></div><div className="text-right"><p className="text-[10px] font-semibold text-slate-500">Chủ nhật, 08/06/2025</p><p className="mt-1 text-[9px] text-slate-400">Dữ liệu cập nhật lúc 10:42</p></div></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[["Giá trị tồn kho", formatMoney(stockValue), "text-blue-600", Banknote, "Theo giá vốn"], ["Tổng tồn hàng", products.reduce((sum, item) => sum + item.stock, 0).toLocaleString("vi-VN"), "text-indigo-600", Boxes, `${products.length} mã hàng`], ["Cảnh báo cần xử lý", "04", "text-red-600", AlertTriangle, "2 tồn kho · 2 sai giá"], ["Tiến độ kiểm kê", `${progress}%`, "text-emerald-600", PackageCheck, "Phiên RFID hiện tại"]].map(([label, value, color, Icon, sub]) => (
          <div key={String(label)} className="panel flex items-center justify-between p-5"><div><p className="text-[10px] text-slate-400">{String(label)}</p><p className="mt-2 text-xl font-bold text-slate-800">{String(value)}</p><p className="mt-1 text-[9px] text-slate-400">{String(sub)}</p></div><div className={`grid h-11 w-11 place-items-center rounded-xl bg-slate-50 ${String(color)}`}><Icon className="h-5 w-5" /></div></div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="panel p-5"><h2 className="section-title">Tiến độ kiểm kê theo khu vực</h2><div className="mt-7 space-y-6">{[["Khu A · Vật tư cơ khí", 72], ["Khu B · Thiết bị điện", 54], ["Khu C · Hàng tiêu hao", 88], ["Khu D · Thành phẩm", 36]].map(([name, value]) => <div key={String(name)}><div className="mb-2 flex justify-between text-xs"><span className="font-medium text-slate-600">{name}</span><span className="font-bold text-slate-700">{value}%</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-500" style={{ width: `${value}%` }} /></div></div>)}</div></div>
        <div className="panel overflow-hidden"><div className="panel-heading"><div><h2 className="section-title">Cảnh báo vận hành</h2><p className="section-subtitle">Các việc cần ưu tiên xử lý</p></div></div><div className="divide-y divide-slate-100">{[["TB-00196", "Tồn dưới mức tối thiểu", "9 / 12 Cái", "stock"], ["NG-00041", "Tồn dưới mức tối thiểu", "7 / 10 Bộ", "stock"], ["VT-00128", "Giá kệ chưa đồng bộ", "−10.000 ₫", "price"], ["TB-00312", "Giá kệ chưa đồng bộ", "−140.000 ₫", "price"]].map(([sku, label, detail, type]) => <button key={sku} onClick={() => onNavigate(type === "stock" ? "warehouse" : "price-audit")} className="flex w-full items-center gap-3 p-4 text-left hover:bg-slate-50"><div className={`grid h-9 w-9 place-items-center rounded-lg ${type === "stock" ? "bg-orange-50 text-orange-600" : "bg-red-50 text-red-600"}`}>{type === "stock" ? <Archive className="h-4 w-4" /> : <Banknote className="h-4 w-4" />}</div><div className="flex-1"><p className="text-[11px] font-bold text-slate-700">{sku}</p><p className="mt-0.5 text-[9px] text-slate-400">{label}</p></div><span className="text-[10px] font-semibold text-slate-500">{detail}</span><ChevronRight className="h-3.5 w-3.5 text-slate-300" /></button>)}</div></div>
      </div>
      <div className="grid gap-4 md:grid-cols-3">{[["Quản lý tồn kho", "Theo dõi vị trí và tạo phiếu nhập xuất", Warehouse, "warehouse"], ["Cập nhật bảng giá", "Điều chỉnh giá bán và biên lợi nhuận", Banknote, "prices"], ["Tiếp tục kiểm kê", "Quét RFID và đối chiếu danh sách", Radio, "inventory"]].map(([title, text, Icon, target]) => <button key={String(title)} onClick={() => onNavigate(target as View)} className="panel group flex items-center gap-4 p-4 text-left transition hover:border-blue-200 hover:shadow-md"><div className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white"><Icon className="h-5 w-5" /></div><div className="flex-1"><p className="text-xs font-bold text-slate-800">{String(title)}</p><p className="mt-1 text-[9px] text-slate-400">{String(text)}</p></div><ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-blue-500" /></button>)}</div>
    </div>
  );
}

function TagsPage() {
  const [query, setQuery] = useState("");
  const [tags, setTags] = useState(catalog);
  const filtered = tags.filter((item) => `${item.epc} ${item.sku} ${item.name}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><h1 className="page-title">Quản lý thẻ RFID</h1><p className="page-subtitle">Quản lý liên kết giữa thẻ EPC và mã hàng hóa</p></div><div className="flex gap-2"><button className="btn-secondary" onClick={() => alert("Chọn tệp Excel để nhập danh sách RFID.")}><Upload className="h-3.5 w-3.5" /> Import</button><button className="btn-primary" onClick={() => alert("Biểu mẫu thêm liên kết RFID sẽ được mở.")}><Plus className="h-4 w-4" /> Thêm liên kết</button></div></div>
      <section className="panel overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} className="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-xs outline-none focus:border-blue-400 sm:w-80" placeholder="Tìm RFID, mã hoặc tên hàng..." /></div>
          <div className="flex gap-2"><button className="btn-secondary"><Filter className="h-3.5 w-3.5" /> Bộ lọc</button><button className="btn-secondary"><History className="h-3.5 w-3.5" /> Lịch sử</button></div>
        </div>
        <div className="overflow-x-auto"><table className="data-table"><thead><tr><th>STT</th><th>Mã EPC / RFID</th><th>Mã hàng</th><th>Tên hàng</th><th>Serial</th><th>Địa điểm</th><th>Trạng thái</th><th /></tr></thead><tbody>{filtered.map((tag, index) => <tr key={tag.epc}><td>{index + 1}</td><td className="font-mono text-[11px] font-semibold">{tag.epc}</td><td className="font-semibold text-blue-700">{tag.sku}</td><td>{tag.name}</td><td className="text-slate-500">{tag.serial}</td><td><span className={`rounded-md px-2 py-1 text-[9px] font-bold ${tag.site === "SHOWROOM" ? "bg-indigo-50 text-indigo-700" : "bg-blue-50 text-blue-700"}`}>{tag.site === "SHOWROOM" ? "Showroom Hà Nội" : "Kho trung tâm"}</span></td><td><span className={`status-badge ${tag.active ? "status-valid" : "status-invalid"}`}><span className={`h-1.5 w-1.5 rounded-full ${tag.active ? "bg-emerald-500" : "bg-red-500"}`} />{tag.active ? "Hoạt động" : "Vô hiệu hóa"}</span></td><td><button onClick={() => { if (confirm("Xóa liên kết RFID này?")) setTags((items) => items.filter((item) => item.epc !== tag.epc)); }} className="text-slate-400 hover:text-red-500"><X className="h-4 w-4" /></button></td></tr>)}</tbody></table></div>
      </section>
    </div>
  );
}

function SimplePage({ view, goInventory }: { view: View; goInventory: () => void }) {
  const isReport = view === "reports";
  return (
    <div className="space-y-5">
      <div><h1 className="page-title">{isReport ? "Báo cáo kiểm kê" : "Danh sách kiểm kê"}</h1><p className="page-subtitle">{isReport ? "Phân tích và xuất dữ liệu kết quả kiểm kê" : "Quản lý các phiên và phạm vi hàng hóa cần kiểm kê"}</p></div>
      <div className="grid gap-4 sm:grid-cols-3">{[["Tổng mã hàng", "128"], ["Đã kiểm kê", "94"], ["Chưa kiểm kê", "34"]].map(([label, value]) => <div className="panel p-5" key={label}><p className="text-[11px] text-slate-400">{label}</p><p className="mt-2 text-2xl font-bold text-slate-800">{value}</p></div>)}</div>
      <section className="panel p-8 text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-blue-600">{isReport ? <BarChart3 className="h-6 w-6" /> : <ClipboardCheck className="h-6 w-6" />}</div><h2 className="mt-4 text-base font-bold text-slate-800">{isReport ? "Báo cáo phiên KK-2025-0608-001" : "Phiên kiểm kê đang hoạt động"}</h2><p className="mx-auto mt-2 max-w-md text-xs leading-5 text-slate-500">Dữ liệu được đồng bộ trực tiếp từ màn hình kiểm kê RFID. Tiếp tục kiểm kê để hoàn thiện số liệu và báo cáo.</p><button onClick={goInventory} className="btn-primary mx-auto mt-5"><Radio className="h-4 w-4" /> Mở màn hình kiểm kê</button></section>
    </div>
  );
}

export default function App() {
  const [view, setView] = useState<View>("dashboard");
  const [menuOpen, setMenuOpen] = useState(false);
  const [products, setProducts] = useState(initialProducts);
  const updatePrice = (sku: string, price: number) => {
    setProducts((items) => items.map((item) => item.sku === sku ? { ...item, previousPrice: item.price, price } : item));
  };
  const transferStock = (sku: string, from: "warehouseStock" | "displayStock", to: "warehouseStock" | "displayStock", quantity: number) => {
    const product = products.find((item) => item.sku === sku);
    if (!product || product[from] < quantity) return false;
    setProducts((items) => items.map((item) => item.sku === sku ? { ...item, [from]: item[from] - quantity, [to]: item[to] + quantity } : item));
    return true;
  };
  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-800">
      <Sidebar view={view} setView={setView} open={menuOpen} setOpen={setMenuOpen} />
      <div className="lg:pl-[248px]">
        <Topbar onMenu={() => setMenuOpen(true)} view={view} />
        <main className="mx-auto max-w-[1680px] p-4 sm:p-6 lg:p-7">
          {view === "inventory" && <InventoryPage />}
          {view === "reader-test" && <ReaderTestPage />}
          {view === "dashboard" && <DashboardPage products={products} onNavigate={setView} />}
          {view === "warehouse" && <WarehousePage products={products} onTransfer={transferStock} />}
          {view === "products" && <ProductsPage products={products} />}
          {view === "prices" && <PricesPage products={products} onUpdatePrice={updatePrice} />}
          {view === "price-audit" && <PriceAuditPage products={products} />}
          {view === "tags" && <TagsPage />}
          {(view === "lists" || view === "reports") && <SimplePage view={view} goInventory={() => setView("inventory")} />}
        </main>
      </div>
    </div>
  );
}
