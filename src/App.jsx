import { useState, useEffect, useMemo } from 'react';
import {
  Activity,
  Clock,
  Calendar,
  CheckCircle,
  AlertCircle,
  Save,
  History,
  RefreshCw,
  Info,
  PieChart,
  Printer,
  Trash2,
  TrendingUp,
  TrendingDown,
  HeartPulse,
  Search,
  Database,
  PlusCircle
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

// === การตั้งค่า Google Apps Script URL ===
// หลังจาก Deploy Apps Script แล้ว ให้นำ URL มาใส่ที่นี่
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbw4o0tmw0Q8hwkxghoUgATNKM0iJ-2bfv-AtkHi4X7nxJxSHJEP625aL2qDfT-sUAn0/exec';

const DONUT_COLORS = {
  'เหมาะสม': '#52adb5',
  'ปกติ': '#86becd',
  'เริ่มสูง': '#686ba8',
  'สูง ระดับ 1': '#429299',
  'สูง ระดับ 2': '#2f6c86'
};

function App() {
  const [activeTab, setActiveTab] = useState('record'); // 'record', 'history', 'report'
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null); // { type: 'success' | 'error', message: '' }
  const [historyData, setHistoryData] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sessionFilter, setSessionFilter] = useState('all'); // 'all', 'เช้า', 'ก่อนนอน'
  const [hoveredDonut, setHoveredDonut] = useState(null);

  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('bp_dark_mode') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.body.classList.toggle('dark-mode', darkMode);
    try {
      localStorage.setItem('bp_dark_mode', String(darkMode));
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  // Form State
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    session: 'เช้า', // 'เช้า' หรือ 'ก่อนนอน'
    m1_sys: '', m1_dia: '', m1_pulse: '',
    m2_sys: '', m2_dia: '', m2_pulse: '',
    remarks: ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const fetchHistory = async () => {
    if (!SCRIPT_URL.includes('AKfyc')) return;
    setLoading(true);
    try {
      const res = await fetch(SCRIPT_URL);
      const data = await res.json();
      if (data.status === 'success') {
        setHistoryData(data.data);
      }
    } catch (error) {
      console.error('Fetch error', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!SCRIPT_URL.includes('AKfyc')) return;
    let cancelled = false;
    fetch(SCRIPT_URL)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data.status === 'success') {
          setHistoryData(data.data);
        }
      })
      .catch((error) => console.error('Fetch error', error));
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!SCRIPT_URL.includes('AKfyc')) {
      setStatus({ type: 'error', message: 'กรุณาใส่ URL ของ Google Apps Script ในไฟล์ App.jsx' });
      return;
    }

    const sys1 = parseInt(formData.m1_sys);
    const dia1 = parseInt(formData.m1_dia);
    const p1 = parseInt(formData.m1_pulse);

    const hasM2 = formData.m2_sys || formData.m2_dia || formData.m2_pulse;
    const sys2 = parseInt(formData.m2_sys);
    const dia2 = parseInt(formData.m2_dia);
    const p2 = parseInt(formData.m2_pulse);

    if (sys1 <= dia1) {
      setStatus({ type: 'error', message: 'ครั้งที่ 1: ค่าตัวบน (SYS) ต้องมากกว่าตัวล่าง (DIA)' });
      return;
    }
    if (sys1 < 70 || sys1 > 250 || dia1 < 40 || dia1 > 150 || p1 < 30 || p1 > 200) {
      setStatus({ type: 'error', message: 'ครั้งที่ 1: ค่าที่กรอกอยู่นอกเหนือช่วงปกติ' });
      return;
    }

    if (hasM2) {
      if (!formData.m2_sys || !formData.m2_dia || !formData.m2_pulse) {
        setStatus({ type: 'error', message: 'ครั้งที่ 2: กรุณากรอกข้อมูลให้ครบทุกช่อง (หากไม่ต้องการ ให้เว้นว่างไว้ทั้งหมด)' });
        return;
      }
      if (sys2 <= dia2) {
        setStatus({ type: 'error', message: 'ครั้งที่ 2: ค่าตัวบน (SYS) ต้องมากกว่าตัวล่าง (DIA)' });
        return;
      }
      if (sys2 < 70 || sys2 > 250 || dia2 < 40 || dia2 > 150 || p2 < 30 || p2 > 200) {
        setStatus({ type: 'error', message: 'ครั้งที่ 2: ค่าที่กรอกอยู่นอกเหนือช่วงปกติ' });
        return;
      }
    }

    setLoading(true);
    setStatus(null);

    try {
      await fetch(SCRIPT_URL, {
        method: 'POST',
        body: JSON.stringify({ ...formData, action: 'insert' }),
      });

      setStatus({ type: 'success', message: 'บันทึกข้อมูลเรียบร้อยแล้ว!' });
      setFormData(prev => ({
        ...prev,
        m1_sys: '', m1_dia: '', m1_pulse: '',
        m2_sys: '', m2_dia: '', m2_pulse: '',
        remarks: ''
      }));
      fetchHistory();
    } catch (error) {
      console.error(error);
      setStatus({ type: 'error', message: 'เกิดข้อผิดพลาดในการบันทึกข้อมูล กรุณาลองใหม่' });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (rowNumber) => {
    if (!window.confirm('คุณต้องการลบข้อมูลนี้ใช่หรือไม่?')) return;

    setLoading(true);
    setStatus(null);
    try {
      await fetch(SCRIPT_URL, {
        method: 'POST',
        body: JSON.stringify({ action: 'delete', rowNumber }),
      });
      setStatus({ type: 'success', message: 'ลบข้อมูลเรียบร้อยแล้ว' });
      fetchHistory();
    } catch {
      setStatus({ type: 'error', message: 'เกิดข้อผิดพลาดในการลบข้อมูล' });
    } finally {
      setLoading(false);
    }
  };

  // ฟังก์ชันประเมินระดับความดัน
  const getBPStatus = (sys, dia) => {
    if (!sys || !dia) return null;
    const s = parseInt(sys);
    const d = parseInt(dia);
    if (s >= 160 || d >= 100) return { label: 'สูง ระดับ 2', className: 'status-danger' };
    if (s >= 140 || d >= 90) return { label: 'สูง ระดับ 1', className: 'status-danger' };
    if (s >= 130 || d >= 85) return { label: 'เริ่มสูง', className: 'status-warning' };
    if (s >= 120 || d >= 80) return { label: 'ปกติ', className: 'status-normal' };
    return { label: 'เหมาะสม', className: 'status-normal' };
  };

  // เตรียมข้อมูลสำหรับ KPI, กราฟ และ Report
  const reportData = useMemo(() => {
    if (!historyData.length) {
      return {
        chartData: [],
        recentBars: [],
        donutSlices: [],
        avgSys: 0,
        avgDia: 0,
        avgPulse: 0,
        latest: null,
        trendMessage: null,
        trendType: 'neutral'
      };
    }

    const sortedData = [...historyData].reverse();

    const chartData = sortedData.map(row => {
      const dateObj = new Date(row['Timestamp']);
      const dateStr = !isNaN(dateObj)
        ? dateObj.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })
        : row['วันที่ (Date)'];

      const s1 = parseInt(row['ครั้งที่ 1 ตัวบน (M1 Systolic)']) || 0;
      const d1 = parseInt(row['ครั้งที่ 1 ตัวล่าง (M1 Diastolic)']) || 0;
      const p1 = parseInt(row['ครั้งที่ 1 ชีพจร (M1 Pulse)']) || 0;
      const s2 = parseInt(row['ครั้งที่ 2 ตัวบน (M2 Systolic)']) || 0;
      const d2 = parseInt(row['ครั้งที่ 2 ตัวล่าง (M2 Diastolic)']) || 0;
      const p2 = parseInt(row['ครั้งที่ 2 ชีพจร (M2 Pulse)']) || 0;

      const avgSysDay = (s1 && s2) ? (s1 + s2) / 2 : (s1 || s2);
      const avgDiaDay = (d1 && d2) ? (d1 + d2) / 2 : (d1 || d2);
      const avgPulseDay = (p1 && p2) ? (p1 + p2) / 2 : (p1 || p2);

      return {
        name: `${dateStr} ${row['ช่วงเวลา (Session)'] || ''}`.trim(),
        shortLabel: dateStr,
        SYS: Math.round(avgSysDay),
        DIA: Math.round(avgDiaDay),
        PULSE: Math.round(avgPulseDay)
      };
    }).filter(d => d.SYS > 0);

    let totalSys = 0;
    let totalDia = 0;
    let totalPulse = 0;
    let pulseCount = 0;
    const statusCounts = {
      'เหมาะสม': 0,
      'ปกติ': 0,
      'เริ่มสูง': 0,
      'สูง ระดับ 1': 0,
      'สูง ระดับ 2': 0
    };

    for (const item of chartData) {
      totalSys += item.SYS;
      totalDia += item.DIA;
      const st = getBPStatus(item.SYS, item.DIA);
      if (st && statusCounts[st.label] !== undefined) {
        statusCounts[st.label]++;
      }
      if (item.PULSE > 0) {
        totalPulse += item.PULSE;
        pulseCount++;
      }
    }
    const count = chartData.length;

    // Trend analysis
    let trendMessage = null;
    let trendType = 'neutral';
    if (chartData.length >= 4) {
      const mid = Math.floor(chartData.length / 2);
      const recentCount = Math.min(7, mid);
      const recent = chartData.slice(-recentCount);
      const previous = chartData.slice(-recentCount * 2, -recentCount);

      if (recent.length > 0 && previous.length > 0) {
        const avgRecent = recent.reduce((sum, d) => sum + d.SYS, 0) / recent.length;
        const avgPrev = previous.reduce((sum, d) => sum + d.SYS, 0) / previous.length;

        if (avgRecent > avgPrev + 3) {
          trendMessage = 'ช่วงนี้ความดันเฉลี่ยของคุณสูงขึ้น ควรพักผ่อนและดูแลตัวเองเป็นพิเศษ';
          trendType = 'up';
        } else if (avgRecent < avgPrev - 3) {
          trendMessage = 'ความดันเฉลี่ยของคุณลดลง ถือเป็นแนวโน้มที่ดี!';
          trendType = 'down';
        }
      }
    }

    // Donut slices
    const totalStatusCount = Object.values(statusCounts).reduce((a, b) => a + b, 0) || 1;
    const donutSlices = Object.entries(statusCounts)
      .filter(([, val]) => val > 0)
      .map(([label, value]) => ({
        label,
        value,
        pct: Math.round((value / totalStatusCount) * 100),
        color: DONUT_COLORS[label]
      }));

    // Latest reading (historyData[0] is newest)
    const latestRow = historyData[0];
    let latest = null;
    if (latestRow) {
      const s1 = parseInt(latestRow['ครั้งที่ 1 ตัวบน (M1 Systolic)']) || 0;
      const d1 = parseInt(latestRow['ครั้งที่ 1 ตัวล่าง (M1 Diastolic)']) || 0;
      const p1 = parseInt(latestRow['ครั้งที่ 1 ชีพจร (M1 Pulse)']) || 0;
      const dateObj = new Date(latestRow['Timestamp']);
      const dateStr = !isNaN(dateObj)
        ? dateObj.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })
        : latestRow['วันที่ (Date)'];
      latest = {
        sys: s1,
        dia: d1,
        pulse: p1,
        date: dateStr,
        session: latestRow['ช่วงเวลา (Session)'],
        status: getBPStatus(s1, d1)
      };
    }

    return {
      chartData,
      recentBars: chartData.slice(-7),
      donutSlices,
      avgSys: count ? Math.round(totalSys / count) : 0,
      avgDia: count ? Math.round(totalDia / count) : 0,
      avgPulse: pulseCount ? Math.round(totalPulse / pulseCount) : 0,
      latest,
      trendMessage,
      trendType
    };
  }, [historyData]);

  // Filtered history for table
  const filteredHistory = useMemo(() => {
    return historyData.filter(row => {
      const session = row['ช่วงเวลา (Session)'] || '';
      if (sessionFilter !== 'all' && session !== sessionFilter) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const dateObj = new Date(row['Timestamp']);
      const dateStr = !isNaN(dateObj)
        ? dateObj.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })
        : String(row['วันที่ (Date)'] || '');
      const remarks = String(row['หมายเหตุ (Remarks)'] || '');
      const s1 = String(row['ครั้งที่ 1 ตัวบน (M1 Systolic)'] || '');
      return (
        dateStr.toLowerCase().includes(q) ||
        session.toLowerCase().includes(q) ||
        remarks.toLowerCase().includes(q) ||
        s1.includes(q)
      );
    });
  }, [historyData, searchQuery, sessionFilter]);

  const navItems = [
    { id: 'record', label: 'บันทึกค่า', icon: Activity },
    { id: 'history', label: 'ประวัติการวัด', icon: History },
    { id: 'report', label: 'รายงาน & กราฟ', icon: PieChart }
  ];

  // SVG Donut Geometry helper
  const renderDonut = () => {
    const size = 176;
    const strokeWidth = 28;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const total = reportData.donutSlices.reduce((s, d) => s + d.value, 0) || 1;
    let offsetAcc = 0;

    return (
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ overflow: 'visible' }}>
        <defs>
          <filter id="bevelShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="2" dy="4" stdDeviation="4" floodColor="#101f2d" floodOpacity="0.32" />
          </filter>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.18)"
          strokeWidth={strokeWidth}
        />
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`} filter="url(#bevelShadow)">
          {reportData.donutSlices.map((slice) => {
            const dash = (slice.value / total) * circumference;
            const gap = Math.max(0, circumference - dash);
            const currentOffset = -offsetAcc;
            offsetAcc += dash;
            const isHovered = hoveredDonut === slice.label;

            return (
              <circle
                key={slice.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth={isHovered ? strokeWidth + 5 : strokeWidth}
                strokeDasharray={`${Math.max(0, dash - 2)} ${gap + 2}`}
                strokeDashoffset={currentOffset}
                strokeLinecap="round"
                style={{ cursor: 'pointer', transition: 'stroke-width 0.2s ease' }}
                onMouseEnter={() => setHoveredDonut(slice.label)}
                onMouseLeave={() => setHoveredDonut(null)}
              />
            );
          })}
        </g>
        <text
          x="50%"
          y="46%"
          textAnchor="middle"
          fill="var(--text-main)"
          fontSize="22"
          fontWeight="800"
        >
          {hoveredDonut
            ? `${reportData.donutSlices.find(s => s.label === hoveredDonut)?.pct ?? 0}%`
            : historyData.length}
        </text>
        <text
          x="50%"
          y="60%"
          textAnchor="middle"
          fill="var(--text-muted)"
          fontSize="11"
          fontWeight="600"
        >
          {hoveredDonut || 'ครั้งทั้งหมด'}
        </text>
      </svg>
    );
  };

  return (
    <div className="app-shell">
      {/* Left Deep Navy 3D Sidebar */}
      <aside className="sidebar">
        <div>
          <div className="sidebar-brand">
            <div className="brand-ring">
              <HeartPulse size={30} />
            </div>
            <div className="brand-title">BP Tracker</div>
            <div className="role-pill">
              <span className="status-dot" /> กรกฎ • Personal Health
            </div>
          </div>

          <nav className="sidebar-nav">
            {navItems.map(item => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(item.id)}
                >
                  <span className="nav-icon-box">
                    <Icon size={17} />
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-promo">
          <div className="sidebar-promo-title">ส่งออกรายงานแพทย์</div>
          <div className="sidebar-promo-sub">
            พิมพ์ประวัติความดันโลหิตเป็น PDF เพื่อใช้ปรึกษาแพทย์
          </div>
          <button
            type="button"
            className="btn-teal-pill"
            style={{ width: '100%' }}
            onClick={() => {
              if (activeTab !== 'history') setActiveTab('history');
              setTimeout(() => window.print(), 150);
            }}
            disabled={historyData.length === 0}
          >
            <Printer size={16} /> พิมพ์รายงาน PDF
          </button>
        </div>
      </aside>

      {/* Right Main Content Area */}
      <main className="main-content">
        {/* Top Header Bar */}
        <header className="top-header">
          <div className="header-left">
            <h1 className="page-title">บันทึกความดันของ กรกฎ</h1>
            <span className="status-chip">
              <span className="status-dot" />
              Google Sheets Sync
            </span>
          </div>

          <div className="header-right">
            <div className="search-pill">
              <Search size={15} color="var(--text-muted)" />
              <input
                type="text"
                placeholder="ค้นหาวันที่, ช่วงเวลา..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeTab !== 'history' && e.target.value.trim()) {
                    setActiveTab('history');
                  }
                }}
              />
            </div>

            <button
              type="button"
              className="icon-circle-btn"
              onClick={fetchHistory}
              disabled={loading}
              title="รีเฟรชข้อมูล"
            >
              <RefreshCw size={17} className={loading ? 'spinning' : ''} />
            </button>

            {/* Uiverse.io Day/Night Switch by RiccardoRapelli (MIT License) */}
            <label className="switch" title={darkMode ? 'สลับเป็นโหมดกลางวัน' : 'สลับเป็นโหมดกลางคืน'}>
              <input
                type="checkbox"
                checked={darkMode}
                onChange={(e) => setDarkMode(e.target.checked)}
              />
              <div className="slider">
                <div className="sun-moon">
                  <svg id="moon-dot-1" className="moon-dot" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="50" />
                  </svg>
                  <svg id="moon-dot-2" className="moon-dot" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="50" />
                  </svg>
                  <svg id="moon-dot-3" className="moon-dot" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="50" />
                  </svg>
                  <svg id="light-ray-1" className="light-ray" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="50" />
                  </svg>
                  <svg id="light-ray-2" className="light-ray" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="50" />
                  </svg>
                  <svg id="light-ray-3" className="light-ray" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="50" />
                  </svg>
                  <svg id="cloud-1" className="cloud-dark" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="50" />
                  </svg>
                  <svg id="cloud-2" className="cloud-dark" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="50" />
                  </svg>
                  <svg id="cloud-3" className="cloud-dark" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="50" />
                  </svg>
                  <svg id="cloud-4" className="cloud-light" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="50" />
                  </svg>
                  <svg id="cloud-5" className="cloud-light" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="50" />
                  </svg>
                  <svg id="cloud-6" className="cloud-light" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="50" />
                  </svg>
                </div>
                <div className="stars">
                  <svg id="star-1" className="star" viewBox="0 0 20 20">
                    <path d="M 0 10 C 10 10,10 10 ,0 10 C 10 10 , 10 10 , 10 20 C 10 10 , 10 10 , 20 10 C 10 10 , 10 10 , 10 0 C 10 10,10 10 ,0 10 Z" />
                  </svg>
                  <svg id="star-2" className="star" viewBox="0 0 20 20">
                    <path d="M 0 10 C 10 10,10 10 ,0 10 C 10 10 , 10 10 , 10 20 C 10 10 , 10 10 , 20 10 C 10 10 , 10 10 , 10 0 C 10 10,10 10 ,0 10 Z" />
                  </svg>
                  <svg id="star-3" className="star" viewBox="0 0 20 20">
                    <path d="M 0 10 C 10 10,10 10 ,0 10 C 10 10 , 10 10 , 10 20 C 10 10 , 10 10 , 20 10 C 10 10 , 10 10 , 10 0 C 10 10,10 10 ,0 10 Z" />
                  </svg>
                  <svg id="star-4" className="star" viewBox="0 0 20 20">
                    <path d="M 0 10 C 10 10,10 10 ,0 10 C 10 10 , 10 10 , 10 20 C 10 10 , 10 10 , 20 10 C 10 10 , 10 10 , 10 0 C 10 10,10 10 ,0 10 Z" />
                  </svg>
                </div>
              </div>
            </label>
          </div>
        </header>

        {/* Mobile Navigation (visible < 860px) */}
        <div className="mobile-nav">
          {navItems.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <span className="nav-icon-box">
                  <Icon size={15} />
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Row 1: Hero Welcome Banner */}
        <section className="hero-banner">
          <div className="hero-left">
            <div className="hero-emblem">
              <HeartPulse size={28} />
            </div>
            <div>
              <h2 className="hero-title">ดูแลสุขภาพความดันโลหิตของคุณ</h2>
              <p className="hero-sub">บันทึกค่าความดัน เช้า–ก่อนนอน พร้อมวิเคราะห์แนวโน้มและเกณฑ์มาตรฐาน</p>
              <div className="hero-actions">
                <button
                  type="button"
                  className="btn-teal-pill"
                  onClick={() => setActiveTab('record')}
                >
                  <PlusCircle size={16} /> บันทึกค่าใหม่
                </button>
                <button
                  type="button"
                  className="btn-clay-pill"
                  onClick={() => setActiveTab('report')}
                >
                  <PieChart size={15} /> ดูกราฟวิเคราะห์
                </button>
              </div>
            </div>
          </div>

          <div className="hero-status-box">
            <div className="hero-status-label">การวัดล่าสุด</div>
            {reportData.latest ? (
              <>
                <div className="hero-status-val">
                  {reportData.latest.sys}/{reportData.latest.dia} <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>mmHg</span>
                </div>
                <div className="hero-status-meta">
                  <span>♥ {reportData.latest.pulse} bpm • {reportData.latest.date}</span>
                  {reportData.latest.status && (
                    <span className={`status-badge ${reportData.latest.status.className}`}>
                      {reportData.latest.status.label}
                    </span>
                  )}
                </div>
              </>
            ) : (
              <div className="hero-status-val" style={{ fontSize: '1.05rem', color: '#9bb3c7' }}>
                {loading ? 'กำลังโหลดข้อมูล...' : 'ยังไม่มีข้อมูลล่าสุด'}
              </div>
            )}
          </div>
        </section>

        {/* Row 2: 4 Color-Tinted KPI Cards */}
        <section className="kpi-grid">
          <div className="kpi-card c-teal">
            <div>
              <div className="kpi-label">เฉลี่ยตัวบน (SYS)</div>
              <div className="kpi-value">
                {reportData.avgSys || '--'}
                <span className="kpi-unit">mmHg</span>
              </div>
              <div className="kpi-sub">เกณฑ์ปกติ &lt; 120</div>
            </div>
            <div className="kpi-icon-tile">
              <TrendingUp size={22} />
            </div>
          </div>

          <div className="kpi-card c-mist">
            <div>
              <div className="kpi-label">เฉลี่ยตัวล่าง (DIA)</div>
              <div className="kpi-value">
                {reportData.avgDia || '--'}
                <span className="kpi-unit">mmHg</span>
              </div>
              <div className="kpi-sub">เกณฑ์ปกติ &lt; 80</div>
            </div>
            <div className="kpi-icon-tile">
              <Activity size={22} />
            </div>
          </div>

          <div className="kpi-card c-ice">
            <div>
              <div className="kpi-label">ชีพจรเฉลี่ย (Pulse)</div>
              <div className="kpi-value">
                {reportData.avgPulse || '--'}
                <span className="kpi-unit">bpm</span>
              </div>
              <div className="kpi-sub">ปกติ 60–100 bpm</div>
            </div>
            <div className="kpi-icon-tile">
              <HeartPulse size={22} />
            </div>
          </div>

          <div className="kpi-card c-lavender">
            <div>
              <div className="kpi-label">บันทึกทั้งหมด</div>
              <div className="kpi-value">
                {historyData.length}
                <span className="kpi-unit">ครั้ง</span>
              </div>
              <div className="kpi-sub">
                {reportData.latest?.status ? `ล่าสุด: ${reportData.latest.status.label}` : 'รอข้อมูล'}
              </div>
            </div>
            <div className="kpi-icon-tile">
              <Database size={22} />
            </div>
          </div>
        </section>

        {/* Alert Status Message */}
        {status && (
          <div className={`alert ${status.type === 'success' ? 'alert-success' : 'alert-error'} no-print`}>
            {status.type === 'success' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
            <span>{status.message}</span>
          </div>
        )}

        {/* Tab Views */}
        {activeTab === 'record' ? (
          <div className="record-grid">
            {/* Left: Record Form Clay Card */}
            <section className="clay-card">
              <div className="clay-card-header">
                <h2 className="clay-card-title">
                  <Activity size={20} color="var(--accent-teal-solid)" />
                  บันทึกค่าความดันโลหิต
                </h2>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="form-row-2">
                  <div className="form-group">
                    <label><Calendar size={14} /> วันที่</label>
                    <input type="date" name="date" value={formData.date} onChange={handleChange} required />
                  </div>
                  <div className="form-group">
                    <label><Clock size={14} /> ช่วงเวลา</label>
                    <select name="session" value={formData.session} onChange={handleChange}>
                      <option value="เช้า">เช้า (หลังตื่นนอน)</option>
                      <option value="ก่อนนอน">ก่อนนอน</option>
                    </select>
                  </div>
                </div>

                <div className="measurement-inset">
                  <div className="measurement-header">
                    <Activity size={16} /> ครั้งที่ 1 (จำเป็น)
                  </div>
                  <div className="input-grid-3">
                    <div className="form-group">
                      <label>ตัวบน (SYS)</label>
                      <input type="number" name="m1_sys" placeholder="mmHg" value={formData.m1_sys} onChange={handleChange} required />
                    </div>
                    <div className="form-group">
                      <label>ตัวล่าง (DIA)</label>
                      <input type="number" name="m1_dia" placeholder="mmHg" value={formData.m1_dia} onChange={handleChange} required />
                    </div>
                    <div className="form-group">
                      <label>ชีพจร (Pulse)</label>
                      <input type="number" name="m1_pulse" placeholder="bpm" value={formData.m1_pulse} onChange={handleChange} required />
                    </div>
                  </div>
                </div>

                <div className="measurement-inset">
                  <div className="measurement-header">
                    <Activity size={16} /> ครั้งที่ 2
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                      (พัก 1 นาที • ไม่บังคับ)
                    </span>
                  </div>
                  <div className="input-grid-3">
                    <div className="form-group">
                      <label>ตัวบน (SYS)</label>
                      <input type="number" name="m2_sys" placeholder="mmHg" value={formData.m2_sys} onChange={handleChange} />
                    </div>
                    <div className="form-group">
                      <label>ตัวล่าง (DIA)</label>
                      <input type="number" name="m2_dia" placeholder="mmHg" value={formData.m2_dia} onChange={handleChange} />
                    </div>
                    <div className="form-group">
                      <label>ชีพจร (Pulse)</label>
                      <input type="number" name="m2_pulse" placeholder="bpm" value={formData.m2_pulse} onChange={handleChange} />
                    </div>
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: '18px' }}>
                  <label>หมายเหตุ / กิจกรรมขณะวัด</label>
                  <input
                    type="text"
                    name="remarks"
                    placeholder="เช่น เพิ่งดื่มกาแฟ, รู้สึกปวดหัว"
                    value={formData.remarks}
                    onChange={handleChange}
                  />
                </div>

                <button type="submit" className="btn-teal-pill" style={{ width: '100%', padding: '12px 20px' }} disabled={loading}>
                  {loading ? <div className="loader" /> : <><Save size={18} /> บันทึกข้อมูล</>}
                </button>
              </form>
            </section>

            {/* Right: Standard BP Guidelines Clay Card */}
            <aside className="clay-card">
              <div className="clay-card-header">
                <h2 className="clay-card-title">
                  <Info size={20} color="var(--accent-periwinkle)" />
                  เกณฑ์ความดันโลหิตมาตรฐาน
                </h2>
              </div>

              <div className="guide-list">
                <div className="guide-item">
                  <span className="status-badge status-normal" style={{ minWidth: '84px' }}>เหมาะสม</span>
                  <span>ตัวบน &lt; 120 <b>และ</b> ตัวล่าง &lt; 80</span>
                </div>
                <div className="guide-item">
                  <span className="status-badge status-normal" style={{ minWidth: '84px' }}>ปกติ</span>
                  <span>ตัวบน 120–129 <b>หรือ</b> ตัวล่าง 80–84</span>
                </div>
                <div className="guide-item">
                  <span className="status-badge status-warning" style={{ minWidth: '84px' }}>เริ่มสูง</span>
                  <span>ตัวบน 130–139 <b>หรือ</b> ตัวล่าง 85–89</span>
                </div>
                <div className="guide-item">
                  <span className="status-badge status-danger" style={{ minWidth: '84px' }}>สูง ระดับ 1</span>
                  <span>ตัวบน 140–159 <b>หรือ</b> ตัวล่าง 90–99</span>
                </div>
                <div className="guide-item">
                  <span className="status-badge status-danger" style={{ minWidth: '84px' }}>สูง ระดับ 2</span>
                  <span>ตัวบน &ge; 160 <b>หรือ</b> ตัวล่าง &ge; 100</span>
                </div>
              </div>

              <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '14px', lineHeight: 1.5 }}>
                * อ้างอิงตามเกณฑ์มาตรฐานทั่วไป แนะนำให้ปรึกษาแพทย์สำหรับเป้าหมายส่วนบุคคล
              </p>
            </aside>
          </div>
        ) : activeTab === 'history' ? (
          <section className="clay-card">
            <div className="clay-card-header">
              <h2 className="clay-card-title">
                <History size={20} color="var(--accent-teal-solid)" />
                ประวัติการวัดความดัน
              </h2>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }} className="no-print">
                {['all', 'เช้า', 'ก่อนนอน'].map(filterKey => (
                  <button
                    key={filterKey}
                    type="button"
                    className={sessionFilter === filterKey ? 'btn-teal-pill' : 'btn-clay-pill'}
                    style={{ padding: '6px 14px', fontSize: '0.8rem' }}
                    onClick={() => setSessionFilter(filterKey)}
                  >
                    {filterKey === 'all' ? 'ทั้งหมด' : filterKey}
                  </button>
                ))}

                <button
                  type="button"
                  className="btn-clay-pill"
                  onClick={() => window.print()}
                  disabled={loading || historyData.length === 0}
                >
                  <Printer size={14} /> พิมพ์ PDF
                </button>
                <button
                  type="button"
                  className="btn-clay-pill"
                  onClick={fetchHistory}
                  disabled={loading}
                >
                  <RefreshCw size={14} className={loading ? 'spinning' : ''} /> โหลดใหม่
                </button>
              </div>
            </div>

            <div className="table-recessed">
              {loading && historyData.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  กำลังโหลดข้อมูล...
                </div>
              ) : filteredHistory.length > 0 ? (
                <table className="clay-table">
                  <thead>
                    <tr>
                      <th>วันที่ / ช่วงเวลา</th>
                      <th>ครั้งที่ 1 (SYS/DIA)</th>
                      <th>ครั้งที่ 2 (SYS/DIA)</th>
                      <th>หมายเหตุ</th>
                      <th className="no-print" style={{ textAlign: 'center' }}>จัดการ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredHistory.map((row, idx) => {
                      const dateObj = new Date(row['Timestamp']);
                      const dateStr = !isNaN(dateObj)
                        ? dateObj.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' })
                        : row['วันที่ (Date)'];
                      const session = row['ช่วงเวลา (Session)'];

                      const s1 = row['ครั้งที่ 1 ตัวบน (M1 Systolic)'];
                      const d1 = row['ครั้งที่ 1 ตัวล่าง (M1 Diastolic)'];
                      const p1 = row['ครั้งที่ 1 ชีพจร (M1 Pulse)'];
                      const stat1 = getBPStatus(s1, d1);

                      const s2 = row['ครั้งที่ 2 ตัวบน (M2 Systolic)'];
                      const d2 = row['ครั้งที่ 2 ตัวล่าง (M2 Diastolic)'];
                      const p2 = row['ครั้งที่ 2 ชีพจร (M2 Pulse)'];
                      const stat2 = getBPStatus(s2, d2);

                      const remarks = row['หมายเหตุ (Remarks)'] || '-';

                      return (
                        <tr key={row.rowNumber || idx}>
                          <td>
                            <div style={{ fontWeight: 700 }}>{dateStr}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{session}</div>
                          </td>
                          <td>
                            <div style={{ fontWeight: 700 }}>
                              {s1}/{d1}{' '}
                              <span style={{ fontWeight: 500, fontSize: '0.8em', color: 'var(--text-muted)' }}>
                                (♥{p1})
                              </span>
                            </div>
                            {stat1 && (
                              <span className={`status-badge ${stat1.className}`} style={{ marginTop: '4px' }}>
                                {stat1.label}
                              </span>
                            )}
                          </td>
                          <td>
                            {s2 && d2 ? (
                              <>
                                <div style={{ fontWeight: 700 }}>
                                  {s2}/{d2}{' '}
                                  <span style={{ fontWeight: 500, fontSize: '0.8em', color: 'var(--text-muted)' }}>
                                    (♥{p2})
                                  </span>
                                </div>
                                {stat2 && (
                                  <span className={`status-badge ${stat2.className}`} style={{ marginTop: '4px' }}>
                                    {stat2.label}
                                  </span>
                                )}
                              </>
                            ) : (
                              <span style={{ color: 'var(--text-muted)' }}>-</span>
                            )}
                          </td>
                          <td style={{ maxWidth: '180px', whiteSpace: 'normal', fontSize: '0.82rem', color: 'var(--text-sub)' }}>
                            {remarks}
                          </td>
                          <td className="no-print" style={{ textAlign: 'center' }}>
                            {row.rowNumber && (
                              <button
                                type="button"
                                className="icon-circle-btn"
                                style={{ width: '34px', height: '34px' }}
                                onClick={() => handleDelete(row.rowNumber)}
                                title="ลบข้อมูล"
                              >
                                <Trash2 size={15} color="var(--danger)" />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  ไม่พบข้อมูลที่ตรงกับเงื่อนไข หรือยังไม่ได้ตั้งค่า Google Apps Script
                </div>
              )}
            </div>
          </section>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {/* Trend Alert */}
            {reportData.trendMessage && (
              <div
                className="clay-card"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '16px 20px',
                  borderLeft: `5px solid ${reportData.trendType === 'up' ? 'var(--danger)' : 'var(--success)'}`
                }}
              >
                {reportData.trendType === 'up'
                  ? <TrendingUp size={24} color="var(--danger)" style={{ flexShrink: 0 }} />
                  : <TrendingDown size={24} color="var(--success)" style={{ flexShrink: 0 }} />}
                <p style={{ fontSize: '0.94rem', fontWeight: 600, color: reportData.trendType === 'up' ? 'var(--danger)' : 'var(--success)' }}>
                  {reportData.trendMessage}
                </p>
              </div>
            )}

            {historyData.length === 0 ? (
              <section className="clay-card" style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
                {loading ? 'กำลังโหลดข้อมูล...' : 'ยังไม่มีข้อมูลสำหรับสร้างรายงาน'}
              </section>
            ) : (
              <>
                {/* Row 3: 2-Column 3D Charts */}
                <div className="charts-grid">
                  {/* Left: 3D Cylindrical Vertical Bar Chart */}
                  <section className="clay-card">
                    <div className="clay-card-header">
                      <h2 className="clay-card-title">
                        <Activity size={19} color="var(--accent-teal-solid)" />
                        ค่าความดัน 7 ครั้งล่าสุด (3D)
                      </h2>
                      <div style={{ display: 'flex', gap: '10px', fontSize: '0.75rem', fontWeight: 600 }}>
                        <span style={{ color: '#429299' }}>● SYS</span>
                        <span style={{ color: '#686ba8' }}>● DIA</span>
                      </div>
                    </div>

                    <div className="vbar-plot-area">
                      <div className="vbar-columns">
                        {reportData.recentBars.map((bar, i) => {
                          const maxVal = 200;
                          const sysH = Math.min(100, Math.max(15, (bar.SYS / maxVal) * 100));
                          const diaH = Math.min(100, Math.max(12, (bar.DIA / maxVal) * 100));
                          return (
                            <div key={i} className="vbar-col" title={`${bar.name}: ${bar.SYS}/${bar.DIA} mmHg`}>
                              <div className="vbar-val">{bar.SYS}/{bar.DIA}</div>
                              <div className="vbar-pair">
                                <div className="vbar-tube-wrap">
                                  <div className="vbar-tube sys" style={{ height: `${sysH}%` }} />
                                </div>
                                <div className="vbar-tube-wrap">
                                  <div className="vbar-tube dia" style={{ height: `${diaH}%` }} />
                                </div>
                              </div>
                              <div className="vbar-label">{bar.shortLabel}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </section>

                  {/* Right: 3D Beveled SVG Donut Chart */}
                  <section className="clay-card">
                    <div className="clay-card-header">
                      <h2 className="clay-card-title">
                        <PieChart size={19} color="var(--accent-periwinkle)" />
                        สัดส่วนระดับความดัน
                      </h2>
                    </div>

                    <div className="donut-wrap">
                      {renderDonut()}
                      <div className="legend-list">
                        {reportData.donutSlices.map(slice => (
                          <div
                            key={slice.label}
                            className="legend-pill"
                            onMouseEnter={() => setHoveredDonut(slice.label)}
                            onMouseLeave={() => setHoveredDonut(null)}
                            style={{ cursor: 'pointer' }}
                          >
                            <span>
                              <span className="legend-dot" style={{ background: slice.color }} />
                              {slice.label}
                            </span>
                            <span>{slice.value} ครั้ง ({slice.pct}%)</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>
                </div>

                {/* Full-Width Trend Line Chart */}
                <section className="clay-card">
                  <div className="clay-card-header">
                    <h2 className="clay-card-title">
                      <TrendingUp size={19} color="var(--accent-teal-solid)" />
                      กราฟแนวโน้มความดันโลหิตระยะยาว
                    </h2>
                    <button type="button" className="btn-clay-pill" onClick={fetchHistory} disabled={loading}>
                      <RefreshCw size={14} className={loading ? 'spinning' : ''} /> อัปเดต
                    </button>
                  </div>

                  <div style={{ width: '100%', height: 270 }}>
                    <ResponsiveContainer>
                      <LineChart data={reportData.chartData} margin={{ top: 8, right: 14, bottom: 5, left: -16 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(120, 145, 165, 0.22)" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                        <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                        <Tooltip
                          contentStyle={{
                            borderRadius: '14px',
                            border: 'none',
                            background: 'var(--card-bg-soft)',
                            color: 'var(--text-main)',
                            boxShadow: 'var(--clay-shadow-sm)'
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                        <Line
                          type="monotone"
                          name="ตัวบน (SYS)"
                          dataKey="SYS"
                          stroke="#489ca2"
                          strokeWidth={3}
                          dot={{ r: 4, fill: '#489ca2' }}
                          activeDot={{ r: 6 }}
                        />
                        <Line
                          type="monotone"
                          name="ตัวล่าง (DIA)"
                          dataKey="DIA"
                          stroke="#686ba8"
                          strokeWidth={3}
                          dot={{ r: 4, fill: '#686ba8' }}
                          activeDot={{ r: 6 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
