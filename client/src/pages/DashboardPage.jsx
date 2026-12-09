import React, { useMemo, useState, useEffect } from 'react';
import { 
  Receipt, 
  ArrowDownLeft, 
  ArrowUpRight, 
  TrendingUp, 
  AlertTriangle, 
  Coffee, 
  CheckCircle2, 
  Clock, 
  ChevronRight,
  TrendingDown,
  Camera,
  Package,
  UtensilsCrossed,
  X,
  RotateCcw,
  Image as ImageIcon
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend 
} from 'recharts';
import { useStore } from '../context/StoreContext';
import { formatRupiah, formatTanggal, toISODate } from '../utils/formatters';
import ImageUploader, { ImagePreviewModal } from '../components/ImageUploader';
import toast from 'react-hot-toast';

const DEFAULT_BANNER_URL = '/warung_hero.webp';

const SafeThumb = ({ src, alt, fallbackIcon: FallbackIcon = ImageIcon, className = 'w-9 h-9 rounded-lg' }) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (src && !hasError) {
    return (
      <img
        src={src}
        alt={alt}
        onError={() => setHasError(true)}
        className={`object-cover bg-amber-50 flex-shrink-0 ${className}`}
      />
    );
  }

  return (
    <div className={`bg-amber-100/70 text-[#8C5A2B] flex items-center justify-center flex-shrink-0 ${className}`}>
      <FallbackIcon className="w-4 h-4" />
    </div>
  );
};

const DashboardPage = ({ onNavigate }) => {
  const { pesanan, pemasukan, pengeluaran, bahan, menu, dashboardBanner, updateDashboardBanner } = useStore();

  const [isBannerModalOpen, setIsBannerModalOpen] = useState(false);
  const [bannerDraft, setBannerDraft] = useState(null);
  const [isSavingBanner, setIsSavingBanner] = useState(false);
  const [bannerLoadError, setBannerLoadError] = useState(false);
  const [previewData, setPreviewData] = useState(null);

  const activeBannerSrc = dashboardBanner || DEFAULT_BANNER_URL;

  useEffect(() => {
    setBannerLoadError(false);
  }, [activeBannerSrc]);

  const handleOpenBannerModal = () => {
    setBannerDraft(dashboardBanner || null);
    setIsBannerModalOpen(true);
  };

  const handleSaveBanner = async (e) => {
    e.preventDefault();
    setIsSavingBanner(true);
    try {
      await updateDashboardBanner(bannerDraft || null);
      toast.success(bannerDraft ? 'Foto banner warung berhasil diperbarui!' : 'Banner dikembalikan ke foto default.');
      setIsBannerModalOpen(false);
    } finally {
      setIsSavingBanner(false);
    }
  };

  const todayStr = toISODate(new Date());

  // 1. Ringkasan Hari Ini
  const todaySummary = useMemo(() => {
    // Total pesanan hari ini
    const todayOrders = pesanan.filter((p) => toISODate(p.created_at) === todayStr);
    const totalPesanan = todayOrders.length;

    // Total pemasukan hari ini
    const todayPemasukan = pemasukan
      .filter((p) => (p.tanggal === todayStr || toISODate(p.created_at) === todayStr))
      .reduce((sum, item) => sum + Number(item.jumlah || 0), 0);

    // Total pengeluaran hari ini
    const todayPengeluaran = pengeluaran
      .filter((p) => (p.tanggal === todayStr || toISODate(p.created_at) === todayStr))
      .reduce((sum, item) => sum + Number(item.jumlah || 0), 0);

    // Laba rugi
    const labaRugi = todayPemasukan - todayPengeluaran;

    // Stok menipis
    const stokMenipisCount = bahan.filter((b) => Number(b.jumlah) <= Number(b.batas_minimum)).length;

    return {
      totalPesanan,
      todayPemasukan,
      todayPengeluaran,
      labaRugi,
      stokMenipisCount,
    };
  }, [pesanan, pemasukan, pengeluaran, bahan, todayStr]);

  // 2. Data 7 Hari Terakhir untuk Line Chart (Pemasukan vs Pengeluaran) & Bar Chart (Jumlah Pesanan)
  const last7DaysData = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = toISODate(d);
      
      const dayOrders = pesanan.filter((p) => toISODate(p.created_at) === iso);
      const dayPemasukan = pemasukan
        .filter((p) => (p.tanggal === iso || toISODate(p.created_at) === iso))
        .reduce((sum, item) => sum + Number(item.jumlah || 0), 0);
      const dayPengeluaran = pengeluaran
        .filter((p) => (p.tanggal === iso || toISODate(p.created_at) === iso))
        .reduce((sum, item) => sum + Number(item.jumlah || 0), 0);

      const dayLabel = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

      days.push({
        date: iso,
        name: dayLabel,
        pemasukan: dayPemasukan,
        pengeluaran: dayPengeluaran,
        pesanan: dayOrders.length,
        laba: dayPemasukan - dayPengeluaran,
      });
    }
    return days;
  }, [pesanan, pemasukan, pengeluaran]);

  // Lookup map for menu images and details
  const menuLookup = useMemo(() => {
    const map = {};
    menu.forEach((m) => {
      if (m.nama_menu) {
        map[m.nama_menu.trim().toLowerCase()] = m;
      }
    });
    return map;
  }, [menu]);

  // 3. Top 5 Menu Terlaris (Pie Chart + Thumbnails)
  const topMenusData = useMemo(() => {
    const counts = {};
    pesanan.forEach((order) => {
      if (order.status !== 'Dibatalkan' && order.items) {
        order.items.forEach((item) => {
          counts[item.nama_menu] = (counts[item.nama_menu] || 0) + Number(item.qty || 1);
        });
      }
    });

    const sorted = Object.entries(counts)
      .map(([name, value]) => {
        const matched = menuLookup[name.trim().toLowerCase()];
        return {
          name,
          value,
          gambar: matched?.gambar || null,
        };
      })
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    return sorted;
  }, [pesanan, menuLookup]);

  // Showcase 6 Menu Unggulan (prioritaskan menu terlaris yang masih Tersedia)
  const featuredMenus = useMemo(() => {
    const available = menu.filter((m) => m.status === 'Tersedia');
    const orderCounts = {};
    pesanan.forEach((order) => {
      if (order.status !== 'Dibatalkan' && order.items) {
        order.items.forEach((item) => {
          const key = (item.nama_menu || '').trim().toLowerCase();
          orderCounts[key] = (orderCounts[key] || 0) + Number(item.qty || 1);
        });
      }
    });

    return [...available]
      .sort((a, b) => {
        const countA = orderCounts[(a.nama_menu || '').trim().toLowerCase()] || 0;
        const countB = orderCounts[(b.nama_menu || '').trim().toLowerCase()] || 0;
        if (countB !== countA) return countB - countA;
        return (a.id || 0) - (b.id || 0);
      })
      .slice(0, 6);
  }, [menu, pesanan]);

  const PIE_COLORS = ['#E8913A', '#22C55E', '#3B82F6', '#8B5CF6', '#EC4899'];

  // Low stock items list
  const lowStockItems = useMemo(() => {
    return bahan
      .filter((b) => Number(b.jumlah) <= Number(b.batas_minimum))
      .slice(0, 4);
  }, [bahan]);

  // Recent 5 orders
  const recentOrders = useMemo(() => {
    return [...pesanan].slice(0, 5);
  }, [pesanan]);

  return (
    <div className="space-y-6 pb-8">
      {/* Banner Hero Warung */}
      <div className="relative rounded-3xl overflow-hidden min-h-[190px] sm:min-h-[215px] shadow-md border border-amber-200 bg-gradient-to-br from-[#4A2C0A] via-[#694115] to-[#E8913A]">
        {!bannerLoadError && (
          <img
            src={activeBannerSrc}
            alt="Warung Bu Maya"
            onError={() => setBannerLoadError(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#3A2107]/90 via-[#4A2C0A]/70 to-[#4A2C0A]/35" />

        <div className="relative z-10 p-5 sm:p-7 h-full flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-black/35 backdrop-blur-sm border border-white/15 text-[11px] font-bold text-amber-200 tracking-wide">
              <Coffee className="w-3.5 h-3.5 text-[#E8913A]" />
              <span>Warung Bu Maya • Ngopi • Makan • Santai</span>
            </span>

            <button
              type="button"
              onClick={handleOpenBannerModal}
              className="px-3 py-1.5 rounded-xl bg-black/40 hover:bg-black/60 backdrop-blur-sm border border-white/20 text-white text-xs font-semibold transition-colors inline-flex items-center space-x-1.5"
            >
              <Camera className="w-3.5 h-3.5 text-amber-300" />
              <span>Ganti Foto Banner</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight drop-shadow-sm">
                Dashboard Operasional Warung
              </h1>
              <p className="text-xs sm:text-sm text-amber-100/90 mt-1">
                Ringkasan performa digital twin Warung Bu Maya hari ini ({formatTanggal(todayStr)})
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => onNavigate('pesanan')}
                className="px-4 py-2.5 bg-[#E8913A] hover:bg-[#D57C26] text-white text-xs sm:text-sm font-bold rounded-xl shadow-lg shadow-black/20 transition-colors flex items-center space-x-1.5"
              >
                <span>+ Buat Pesanan Baru</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 5 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Pesanan Hari Ini */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-amber-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Pesanan Hari Ini</span>
            <div className="p-2 rounded-xl bg-orange-50 text-[#E8913A]">
              <Receipt className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-black text-[#4A2C0A]">{todaySummary.totalPesanan}</span>
            <span className="text-xs text-gray-400">transaksi</span>
          </div>
          <p className="text-[11px] text-amber-700 mt-1">Status aktif & selesai</p>
        </div>

        {/* Total Pemasukan Hari Ini */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-amber-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Pemasukan Hari Ini</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <ArrowDownLeft className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-xl sm:text-2xl font-black text-emerald-600">
              {formatRupiah(todaySummary.todayPemasukan)}
            </span>
          </div>
          <p className="text-[11px] text-emerald-700/80 mt-1">Penjualan & manual</p>
        </div>

        {/* Total Pengeluaran Hari Ini */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-amber-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Pengeluaran Hari Ini</span>
            <div className="p-2 rounded-xl bg-red-50 text-red-600">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-xl sm:text-2xl font-black text-red-600">
              {formatRupiah(todaySummary.todayPengeluaran)}
            </span>
          </div>
          <p className="text-[11px] text-red-700/80 mt-1">Bahan baku & operasional</p>
        </div>

        {/* Laba/Rugi Hari Ini */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-amber-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Laba / Rugi Hari Ini</span>
            <div className={`p-2 rounded-xl ${todaySummary.labaRugi >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
              {todaySummary.labaRugi >= 0 ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
            </div>
          </div>
          <div className="mt-2">
            <span className={`text-xl sm:text-2xl font-black ${todaySummary.labaRugi >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
              {formatRupiah(todaySummary.labaRugi)}
            </span>
          </div>
          <p className={`text-[11px] font-medium mt-1 ${todaySummary.labaRugi >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
            {todaySummary.labaRugi >= 0 ? 'Surplus (Untung)' : 'Defisit (Rugi)'}
          </p>
        </div>

        {/* Stok Menipis */}
        <div 
          onClick={() => onNavigate('stok')}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-amber-100 shadow-sm hover:shadow-md transition-shadow cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Stok Menipis</span>
            <div className={`p-2 rounded-xl ${todaySummary.stokMenipisCount > 0 ? 'bg-amber-100 text-amber-600 animate-pulse' : 'bg-gray-100 text-gray-500'}`}>
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className={`text-2xl font-black ${todaySummary.stokMenipisCount > 0 ? 'text-amber-600' : 'text-[#4A2C0A]'}`}>
              {todaySummary.stokMenipisCount}
            </span>
            <span className="text-xs text-amber-700 group-hover:underline">Bahan &rarr;</span>
          </div>
          <p className="text-[11px] text-amber-700 mt-1">Perlu restock segera</p>
        </div>
      </div>

      {/* Warning Alert Banner jika ada stok menipis */}
      {lowStockItems.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-3 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-start space-x-3">
              <div className="p-2 bg-amber-100 rounded-xl text-amber-700 flex-shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-amber-900">
                  Peringatan Stok Warung: {lowStockItems.length} Bahan Mendekati Batas Minimum!
                </h4>
                <p className="text-xs text-amber-800/80 mt-0.5">
                  Segera cek dan lakukan restock bahan baku dapur berikut.
                </p>
              </div>
            </div>
            <button
              onClick={() => onNavigate('stok')}
              className="self-end md:self-center px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap"
            >
              Lihat Modul Stok &rarr;
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {lowStockItems.map((b) => (
              <div
                key={b.id}
                onClick={() =>
                  b.gambar
                    ? setPreviewData({
                        imageUrl: b.gambar,
                        title: `${b.nama_bahan} (${b.jumlah} ${b.satuan})`,
                        targetPage: 'stok',
                        editLabel: 'Kelola di Stok Bahan',
                      })
                    : onNavigate('stok')
                }
                className="flex items-center space-x-2.5 p-2 bg-white/90 hover:bg-white rounded-xl border border-amber-200/80 cursor-pointer transition-all shadow-sm"
              >
                <SafeThumb
                  src={b.gambar}
                  alt={b.nama_bahan}
                  fallbackIcon={Package}
                  className="w-9 h-9 rounded-lg border border-amber-300"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#4A2C0A] truncate">{b.nama_bahan}</p>
                  <p className="text-[11px] font-semibold text-amber-700">
                    Sisa: {b.jumlah} {b.satuan}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Charts Section: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Line Chart: Pemasukan vs Pengeluaran 7 Hari */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-amber-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#4A2C0A]">
                Pemasukan vs Pengeluaran (7 Hari Terakhir)
              </h3>
              <p className="text-xs text-gray-500">Perbandingan arus kas harian Warung Bu Maya</p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={last7DaysData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#FFF5E6" />
                <XAxis dataKey="name" stroke="#8C5A2B" fontSize={11} tickLine={false} />
                <YAxis 
                  stroke="#8C5A2B" 
                  fontSize={11} 
                  tickLine={false}
                  tickFormatter={(val) => `Rp${val / 1000}k`}
                />
                <Tooltip 
                  formatter={(val) => [formatRupiah(val)]}
                  contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', borderColor: '#FEEAD4' }}
                />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="pemasukan" 
                  name="Pemasukan" 
                  stroke="#22C55E" 
                  strokeWidth={2.5} 
                  dot={{ r: 4, fill: '#22C55E' }} 
                  activeDot={{ r: 6 }}
                />
                <Line 
                  type="monotone" 
                  dataKey="pengeluaran" 
                  name="Pengeluaran" 
                  stroke="#EF4444" 
                  strokeWidth={2.5} 
                  dot={{ r: 4, fill: '#EF4444' }} 
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie Chart: 5 Menu Terlaris */}
        <div className="bg-white p-5 rounded-2xl border border-amber-100 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-[#4A2C0A]">
              5 Menu Terlaris
            </h3>
            <p className="text-xs text-gray-500">Menu paling diminati pelanggan</p>
          </div>

          <div className="h-56 w-full my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={topMenusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {topMenusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(val, name) => [`${val} porsi/gelas`, name]}
                  contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', borderColor: '#FEEAD4' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Legend Items with Menu Thumbnails */}
          <div className="space-y-2 pt-3 border-t border-gray-100">
            {topMenusData.map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between text-xs gap-2">
                <div className="flex items-center space-x-2 min-w-0">
                  <button
                    type="button"
                    onClick={() =>
                      item.gambar
                        ? setPreviewData({
                            imageUrl: item.gambar,
                            title: item.name,
                            targetPage: 'menu',
                            editLabel: 'Kelola di Daftar Menu',
                          })
                        : onNavigate('menu')
                    }
                    className="flex-shrink-0 rounded-lg overflow-hidden focus:outline-none focus:ring-2 focus:ring-[#E8913A]"
                    title={item.gambar ? `Lihat foto ${item.name}` : 'Buka daftar menu'}
                  >
                    <SafeThumb
                      src={item.gambar}
                      alt={item.name}
                      fallbackIcon={UtensilsCrossed}
                      className="w-8 h-8 rounded-lg border border-amber-200"
                    />
                  </button>
                  <span 
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0" 
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} 
                  />
                  <span className="text-[#4A2C0A] font-semibold truncate">{item.name}</span>
                </div>
                <span className="font-bold text-gray-700 flex-shrink-0">{item.value} porsi</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Second Row: Bar Chart (Volume Pesanan 7 Hari) + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bar Chart: Jumlah Pesanan 7 Hari Terakhir */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-amber-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#4A2C0A]">
                Volume Pesanan (7 Hari Terakhir)
              </h3>
              <p className="text-xs text-gray-500">Jumlah transaksi pesanan per hari</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={last7DaysData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#FFF5E6" />
                <XAxis dataKey="name" stroke="#8C5A2B" fontSize={11} tickLine={false} />
                <YAxis stroke="#8C5A2B" fontSize={11} tickLine={false} allowDecimals={false} />
                <Tooltip 
                  formatter={(val) => [`${val} pesanan`, 'Total']}
                  contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', borderColor: '#FEEAD4' }}
                />
                <Bar 
                  dataKey="pesanan" 
                  name="Jumlah Pesanan" 
                  fill="#E8913A" 
                  radius={[6, 6, 0, 0]} 
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pesanan Terbaru Feed */}
        <div className="bg-white p-5 rounded-2xl border border-amber-100 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-base font-bold text-[#4A2C0A]">Pesanan Terkini</h3>
              <p className="text-xs text-gray-500">Aktivitas pesanan warung terbaru</p>
            </div>
            <button
              onClick={() => onNavigate('pesanan')}
              className="text-xs font-semibold text-[#E8913A] hover:underline"
            >
              Semua &rarr;
            </button>
          </div>

          <div className="space-y-3 flex-1 overflow-y-auto">
            {recentOrders.map((ord) => {
              const statusColor =
                ord.status === 'Selesai'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : ord.status === 'Diproses'
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-red-50 text-red-700 border-red-200';

              return (
                <div 
                  key={ord.id} 
                  className="p-3 rounded-xl bg-amber-50/40 border border-amber-100/60 flex items-center justify-between text-xs"
                >
                  <div className="truncate pr-2">
                    <p className="font-bold text-[#4A2C0A] truncate">
                      #{ord.id} • {ord.nama_pelanggan || 'Pelanggan Walk-in'}
                    </p>
                    <p className="text-gray-500 text-[11px] truncate">
                      {ord.items?.map((it) => `${it.qty}x ${it.nama_menu}`).join(', ')}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-bold text-[#4A2C0A]">{formatRupiah(ord.total_harga)}</p>
                    <span className={`inline-block px-2 py-0.5 mt-0.5 rounded-md text-[10px] font-semibold border ${statusColor}`}>
                      {ord.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            onClick={() => onNavigate('pesanan')}
            className="mt-4 w-full py-2 bg-[#FFF5E6] hover:bg-[#FEEAD4] text-[#E8913A] font-semibold text-xs rounded-xl transition-colors text-center"
          >
            Buka Modul Pesanan Lengkap
          </button>
        </div>
      </div>

      {/* Galeri Menu Unggulan Warung */}
      <div className="bg-white p-5 rounded-2xl border border-amber-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-[#4A2C0A]">Menu Unggulan Warung</h3>
            <p className="text-xs text-gray-500">Daftar sajian favorit yang tersedia hari ini</p>
          </div>
          <button
            onClick={() => onNavigate('menu')}
            className="text-xs font-semibold text-[#E8913A] hover:underline whitespace-nowrap"
          >
            Kelola Menu &rarr;
          </button>
        </div>

        {featuredMenus.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {featuredMenus.map((item) => (
              <div
                key={item.id}
                onClick={() =>
                  item.gambar
                    ? setPreviewData({
                        imageUrl: item.gambar,
                        title: `${item.nama_menu} — ${formatRupiah(item.harga)}`,
                        targetPage: 'menu',
                        editLabel: 'Edit di Modul Menu',
                      })
                    : onNavigate('menu')
                }
                className="group cursor-pointer rounded-2xl border border-amber-100 bg-amber-50/30 hover:bg-amber-50/70 hover:border-amber-300 overflow-hidden transition-all shadow-sm hover:shadow-md flex flex-col"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-amber-100/50">
                  <SafeThumb
                    src={item.gambar}
                    alt={item.nama_menu}
                    fallbackIcon={UtensilsCrossed}
                    className="w-full h-full rounded-none group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/55 text-white backdrop-blur-sm">
                    {item.kategori}
                  </span>
                </div>
                <div className="p-2.5 flex-1 flex flex-col justify-between">
                  <p className="text-xs font-bold text-[#4A2C0A] line-clamp-2 leading-snug">
                    {item.nama_menu}
                  </p>
                  <p className="text-xs font-black text-[#E8913A] mt-1.5">
                    {formatRupiah(item.harga)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-400 text-center py-4">
            Belum ada menu tersedia. Tambahkan menu melalui Modul Menu.
          </p>
        )}
      </div>

      {/* Modal Edit Banner Warung */}
      {isBannerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-amber-200 overflow-hidden">
            <div className="p-5 border-b border-amber-100 bg-[#FFF5E6] flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-[#E8913A] text-white rounded-xl">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-[#4A2C0A]">
                    Edit Foto Banner Warung
                  </h3>
                  <p className="text-xs text-gray-500">Upload foto baru atau pakai URL gambar</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBannerModalOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBanner} className="p-5 space-y-4">
              <ImageUploader
                label="Foto Banner Dashboard"
                value={bannerDraft}
                onChange={setBannerDraft}
                maxDimension={1200}
              />

              <div className="flex items-center justify-between pt-2 gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setBannerDraft(null)}
                  className="px-3 py-2 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl inline-flex items-center space-x-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset ke Default</span>
                </button>

                <div className="flex items-center space-x-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setIsBannerModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingBanner}
                    className="px-5 py-2 text-xs font-bold text-white bg-[#E8913A] hover:bg-[#D57C26] rounded-xl shadow-md transition-all disabled:opacity-50"
                  >
                    {isSavingBanner ? 'Menyimpan...' : 'Simpan Banner'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox Image Preview Modal */}
      <ImagePreviewModal
        imageUrl={previewData?.imageUrl}
        title={previewData?.title}
        onClose={() => setPreviewData(null)}
        editLabel={previewData?.editLabel || 'Kelola Gambar'}
        onEdit={
          previewData?.targetPage
            ? () => onNavigate(previewData.targetPage)
            : undefined
        }
      />
    </div>
  );
};

export default DashboardPage;
