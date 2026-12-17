import bcrypt from 'bcryptjs';
import { pool } from './connection.js';

export async function seedDatabase() {
  const client = await pool.connect();
  try {
    console.log('🌱 Memulai proses seeding data Family Kupi ke Neon PostgreSQL...');
    await client.query('BEGIN');

    // 1. Seed User (Family Kupi)
    const existingUser = await client.query('SELECT id FROM users WHERE username = $1', ['familykupi']);
    if (existingUser.rows.length === 0) {
      const legacyUser = await client.query('SELECT id FROM users WHERE username = $1', ['bumaya']);
      if (legacyUser.rows.length > 0) {
        await client.query(
          'UPDATE users SET username = $1, nama = $2 WHERE username = $3',
          ['familykupi', 'Family Kupi', 'bumaya']
        );
        console.log('👤 User "bumaya" dimigrasi menjadi "familykupi".');
      } else {
        const hashedPassword = await bcrypt.hash('familykupi123', 10);
        await client.query(
          'INSERT INTO users (username, password, nama) VALUES ($1, $2, $3)',
          ['familykupi', hashedPassword, 'Family Kupi']
        );
        console.log('👤 User "familykupi" berhasil dibuat.');
      }
    } else {
      await client.query(
        'UPDATE users SET nama = $1 WHERE username = $2 AND nama = $3',
        ['Family Kupi', 'familykupi', 'Bu Maya']
      );
      console.log('👤 User "familykupi" sudah ada, melewati pembuatan user.');
    }

    // 2. Seed Menu
    const menuItems = [
      { nama_menu: 'Nasi Ayam Penyet', kategori: 'Makanan', harga: 18000, status: 'Tersedia', gambar: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=300&h=300&fit=crop&q=80' },
      { nama_menu: 'Nasi Ayam Cabe Ijo', kategori: 'Makanan', harga: 18000, status: 'Tersedia', gambar: 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?w=300&h=300&fit=crop&q=80' },
      { nama_menu: 'Nasi Ayam Geprek', kategori: 'Makanan', harga: 17000, status: 'Tersedia', gambar: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=300&h=300&fit=crop&q=80' },
      { nama_menu: 'Nasi Ayam Bakar', kategori: 'Makanan', harga: 20000, status: 'Tersedia', gambar: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=300&h=300&fit=crop&q=80' },
      { nama_menu: 'Mie Goreng', kategori: 'Makanan', harga: 13000, status: 'Tersedia', gambar: 'https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?w=300&h=300&fit=crop&q=80' },
      { nama_menu: 'Mie Rebus', kategori: 'Makanan', harga: 13000, status: 'Tersedia', gambar: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=300&h=300&fit=crop&q=80' },
      { nama_menu: 'Nasi Goreng', kategori: 'Makanan', harga: 15000, status: 'Tersedia', gambar: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=300&h=300&fit=crop&q=80' },
      { nama_menu: 'Sop Iga', kategori: 'Makanan', harga: 25000, status: 'Tersedia', gambar: 'https://images.unsplash.com/photo-1547592180-85f173990554?w=300&h=300&fit=crop&q=80' },
      { nama_menu: 'Ketoprak', kategori: 'Makanan', harga: 12000, status: 'Tersedia', gambar: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=300&fit=crop&q=80' },
      { nama_menu: 'Nasi Kuah', kategori: 'Makanan', harga: 12000, status: 'Tersedia', gambar: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=300&h=300&fit=crop&q=80' },
      { nama_menu: 'Indomie', kategori: 'Makanan', harga: 10000, status: 'Tersedia', gambar: 'https://images.unsplash.com/photo-1612927601601-6638404737ce?w=300&h=300&fit=crop&q=80' },
      { nama_menu: 'Nasi Putih', kategori: 'Makanan', harga: 5000, status: 'Tersedia', gambar: 'https://images.unsplash.com/photo-1516684732162-798a0062be99?w=300&h=300&fit=crop&q=80' },
      { nama_menu: 'Teh Dingin', kategori: 'Minuman', harga: 5000, status: 'Tersedia', gambar: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=300&h=300&fit=crop&q=80' },
      { nama_menu: 'Kopi', kategori: 'Minuman', harga: 7000, status: 'Tersedia', gambar: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=300&h=300&fit=crop&q=80' },
      { nama_menu: 'Es Jeruk', kategori: 'Minuman', harga: 8000, status: 'Tersedia', gambar: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=300&h=300&fit=crop&q=80' },
      { nama_menu: 'Es Teh', kategori: 'Minuman', harga: 5000, status: 'Tersedia', gambar: 'https://images.unsplash.com/photo-1499638673689-79a0b5115d87?w=300&h=300&fit=crop&q=80' },
      { nama_menu: 'Air Mineral', kategori: 'Minuman', harga: 4000, status: 'Tersedia', gambar: 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=300&h=300&fit=crop&q=80' },
      { nama_menu: 'Paket Hemat Anak Kuliah', kategori: 'Paket', harga: 15000, status: 'Tersedia', gambar: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=300&h=300&fit=crop&q=80' },
    ];

    const menuCount = await client.query('SELECT COUNT(*) FROM menu');
    if (parseInt(menuCount.rows[0].count) === 0) {
      for (const m of menuItems) {
        await client.query(
          'INSERT INTO menu (nama_menu, kategori, harga, status, gambar) VALUES ($1, $2, $3, $4, $5)',
          [m.nama_menu, m.kategori, m.harga, m.status, m.gambar]
        );
      }
      console.log(`🍽️ ${menuItems.length} menu berhasil di-seed.`);
    } else {
      for (const m of menuItems) {
        await client.query(
          'UPDATE menu SET gambar = $1 WHERE nama_menu = $2 AND (gambar IS NULL OR gambar = \'\')',
          [m.gambar, m.nama_menu]
        );
      }
      console.log('🍽️ Menu sudah ada, gambar default dilengkapi jika belum ada.');
    }

    // 3. Seed Bahan (Stok)
    const bahanItems = [
      { nama_bahan: 'Beras', satuan: 'kg', jumlah: 25, batas_minimum: 10, gambar: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=300&h=300&fit=crop&q=80' },
      { nama_bahan: 'Ayam', satuan: 'kg', jumlah: 3.5, batas_minimum: 5, gambar: 'https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=300&h=300&fit=crop&q=80' }, // Menipis
      { nama_bahan: 'Mie Instan', satuan: 'pcs', jumlah: 45, batas_minimum: 20, gambar: 'https://images.unsplash.com/photo-1612927601601-6638404737ce?w=300&h=300&fit=crop&q=80' },
      { nama_bahan: 'Minyak Goreng', satuan: 'liter', jumlah: 12, batas_minimum: 5, gambar: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=300&h=300&fit=crop&q=80' },
      { nama_bahan: 'Gula Pasir', satuan: 'kg', jumlah: 8, batas_minimum: 4, gambar: 'https://images.unsplash.com/photo-1581441363689-1f3c3c414635?w=300&h=300&fit=crop&q=80' },
      { nama_bahan: 'Kopi Bubuk', satuan: 'bungkus', jumlah: 3, batas_minimum: 5, gambar: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=300&h=300&fit=crop&q=80' }, // Menipis
      { nama_bahan: 'Teh Celup', satuan: 'pcs', jumlah: 30, batas_minimum: 15, gambar: 'https://images.unsplash.com/photo-1594631252845-29fc4cc8cde9?w=300&h=300&fit=crop&q=80' },
      { nama_bahan: 'Jeruk', satuan: 'kg', jumlah: 10, batas_minimum: 5, gambar: 'https://images.unsplash.com/photo-1582979512210-99b6a53386f9?w=300&h=300&fit=crop&q=80' },
      { nama_bahan: 'Telur', satuan: 'butir', jumlah: 50, batas_minimum: 25, gambar: 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=300&h=300&fit=crop&q=80' },
      { nama_bahan: 'Bawang Merah', satuan: 'kg', jumlah: 6, batas_minimum: 3, gambar: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=300&h=300&fit=crop&q=80' },
      { nama_bahan: 'Bawang Putih', satuan: 'kg', jumlah: 5, batas_minimum: 3, gambar: 'https://images.unsplash.com/photo-1540148426945-6cf22a6b2383?w=300&h=300&fit=crop&q=80' },
      { nama_bahan: 'Cabai Merah', satuan: 'kg', jumlah: 7, batas_minimum: 4, gambar: 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=300&h=300&fit=crop&q=80' },
      { nama_bahan: 'Cabai Rawit', satuan: 'kg', jumlah: 2, batas_minimum: 3, gambar: 'https://images.unsplash.com/photo-1526346698789-22fd84314424?w=300&h=300&fit=crop&q=80' }, // Menipis
      { nama_bahan: 'Garam', satuan: 'bungkus', jumlah: 8, batas_minimum: 5, gambar: 'https://images.unsplash.com/photo-1518110925495-5fe2fda0442c?w=300&h=300&fit=crop&q=80' },
      { nama_bahan: 'Kecap Manis', satuan: 'botol', jumlah: 9, batas_minimum: 4, gambar: 'https://images.unsplash.com/photo-1585238342024-78d387f4a707?w=300&h=300&fit=crop&q=80' },
      { nama_bahan: 'Saus Sambal', satuan: 'botol', jumlah: 7, batas_minimum: 4, gambar: 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=300&h=300&fit=crop&q=80' },
      { nama_bahan: 'Gas LPG 3kg', satuan: 'tabung', jumlah: 1, batas_minimum: 2, gambar: 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=300&h=300&fit=crop&q=80' }, // Menipis
      { nama_bahan: 'Iga Sapi', satuan: 'kg', jumlah: 6, batas_minimum: 3, gambar: 'https://images.unsplash.com/photo-1603048297172-c92544798d5a?w=300&h=300&fit=crop&q=80' },
      { nama_bahan: 'Tahu', satuan: 'pcs', jumlah: 35, batas_minimum: 20, gambar: 'https://images.unsplash.com/photo-1546069901-d5bfd2cbfb1f?w=300&h=300&fit=crop&q=80' },
      { nama_bahan: 'Tempe', satuan: 'pcs', jumlah: 25, batas_minimum: 15, gambar: 'https://images.unsplash.com/photo-1628773822503-930a7eaecf80?w=300&h=300&fit=crop&q=80' },
      { nama_bahan: 'Air Galon', satuan: 'galon', jumlah: 5, batas_minimum: 3, gambar: 'https://images.unsplash.com/photo-1523362628745-0c100150b504?w=300&h=300&fit=crop&q=80' },
    ];

    const bahanCount = await client.query('SELECT COUNT(*) FROM bahan');
    if (parseInt(bahanCount.rows[0].count) === 0) {
      for (const b of bahanItems) {
        await client.query(
          'INSERT INTO bahan (nama_bahan, satuan, jumlah, batas_minimum, gambar) VALUES ($1, $2, $3, $4, $5)',
          [b.nama_bahan, b.satuan, b.jumlah, b.batas_minimum, b.gambar]
        );
      }
      console.log(`📦 ${bahanItems.length} bahan baku berhasil di-seed (dengan 4 status menipis).`);
    } else {
      for (const b of bahanItems) {
        await client.query(
          'UPDATE bahan SET gambar = $1 WHERE nama_bahan = $2 AND (gambar IS NULL OR gambar = \'\')',
          [b.gambar, b.nama_bahan]
        );
      }
      console.log('📦 Bahan baku sudah ada, gambar default dilengkapi jika belum ada.');
    }

    // 4. Seed Pengeluaran (18 records in 7 days)
    const pengeluaranItems = [
      { tanggal: '2026-11-16', kategori: 'Bahan Baku', keterangan: 'Belanja sayur segar & cabai rawit ke pasar pagi', jumlah: 65000 },
      { tanggal: '2026-11-16', kategori: 'Operasional', keterangan: 'Beli es batu kristal 2 balok', jumlah: 24000 },
      { tanggal: '2026-11-15', kategori: 'Bahan Baku', keterangan: 'Beli Ayam potong segar 10 kg', jumlah: 280000 },
      { tanggal: '2026-11-15', kategori: 'Operasional', keterangan: 'Isi ulang Gas LPG 3kg (2 tabung)', jumlah: 44000 },
      { tanggal: '2026-11-15', kategori: 'Lainnya', keterangan: 'Beli kantong kresek & kotak nasi takeaway', jumlah: 35000 },
      { tanggal: '2026-11-14', kategori: 'Bahan Baku', keterangan: 'Beras Pandan Wangi 1 karung 25kg', jumlah: 340000 },
      { tanggal: '2026-11-14', kategori: 'Bahan Baku', keterangan: 'Minyak goreng kemasan 2 pouch (4 Liter)', jumlah: 68000 },
      { tanggal: '2026-11-14', kategori: 'Operasional', keterangan: 'Air Galon isi ulang (4 galon)', jumlah: 24000 },
      { tanggal: '2026-11-13', kategori: 'Bahan Baku', keterangan: 'Bumbu dapur lengkap (bawang merah, putih, jahe, lengkuas)', jumlah: 85000 },
      { tanggal: '2026-11-13', kategori: 'Bahan Baku', keterangan: 'Iga Sapi segar 5kg untuk menu Sop Iga', jumlah: 450000 },
      { tanggal: '2026-11-13', kategori: 'Operasional', keterangan: 'Token listrik PLN warung mingguan', jumlah: 100000 },
      { tanggal: '2026-11-12', kategori: 'Bahan Baku', keterangan: 'Restock Kopi Bubuk Robusta & Teh Celup', jumlah: 90000 },
      { tanggal: '2026-11-12', kategori: 'Bahan Baku', keterangan: 'Telur ayam 2 piring (60 butir)', jumlah: 110000 },
      { tanggal: '2026-11-11', kategori: 'Bahan Baku', keterangan: 'Ayam potong segar 8 kg', jumlah: 224000 },
      { tanggal: '2026-11-11', kategori: 'Operasional', keterangan: 'Sabun cuci piring & pembersih lantai', jumlah: 30000 },
      { tanggal: '2026-11-10', kategori: 'Bahan Baku', keterangan: 'Jeruk peras segar 8 kg', jumlah: 96000 },
      { tanggal: '2026-11-10', kategori: 'Bahan Baku', keterangan: 'Tahu & Tempe segar pasar', jumlah: 40000 },
      { tanggal: '2026-11-10', kategori: 'Lainnya', keterangan: 'Sedotan kertas & tisu meja', jumlah: 28000 },
    ];

    const pengeluaranCount = await client.query('SELECT COUNT(*) FROM pengeluaran');
    if (parseInt(pengeluaranCount.rows[0].count) === 0) {
      for (const p of pengeluaranItems) {
        await client.query(
          'INSERT INTO pengeluaran (tanggal, kategori, keterangan, jumlah) VALUES ($1, $2, $3, $4)',
          [p.tanggal, p.kategori, p.keterangan, p.jumlah]
        );
      }
      console.log(`💸 ${pengeluaranItems.length} transaksi pengeluaran berhasil di-seed.`);
    } else {
      console.log('💸 Pengeluaran sudah ada, melewati seed pengeluaran.');
    }

    // 5. Seed Pesanan + Pesanan Items + Pemasukan Otomatis
    const pesananCount = await client.query('SELECT COUNT(*) FROM pesanan');
    if (parseInt(pesananCount.rows[0].count) === 0) {
      // Get menu map: nama_menu -> { id, harga }
      const menuRes = await client.query('SELECT id, nama_menu, harga FROM menu');
      const menuMap = {};
      menuRes.rows.forEach(r => { menuMap[r.nama_menu] = r; });

      const rawOrders = [
        // 2026-11-16 (Hari ini)
        {
          pelanggan: 'Pak Budi Santoso',
          status: 'Selesai',
          created_at: '2026-11-16 08:30:00',
          items: [{ menu: 'Nasi Ayam Penyet', qty: 2 }, { menu: 'Teh Dingin', qty: 2 }]
        },
        {
          pelanggan: 'Mas Dimas (Meja 3)',
          status: 'Diproses',
          created_at: '2026-11-16 10:15:00',
          items: [{ menu: 'Nasi Goreng', qty: 1 }, { menu: 'Indomie', qty: 1 }, { menu: 'Kopi', qty: 1 }]
        },
        {
          pelanggan: 'Rian & Teman',
          status: 'Diproses',
          created_at: '2026-11-16 10:45:00',
          items: [{ menu: 'Paket Hemat Anak Kuliah', qty: 3 }]
        },
        {
          pelanggan: 'Bu Ratna',
          status: 'Selesai',
          created_at: '2026-11-16 09:40:00',
          items: [{ menu: 'Sop Iga', qty: 2 }, { menu: 'Es Jeruk', qty: 1 }]
        },
        {
          pelanggan: 'Doni',
          status: 'Dibatalkan',
          created_at: '2026-11-16 09:05:00',
          items: [{ menu: 'Nasi Ayam Geprek', qty: 1 }, { menu: 'Es Teh', qty: 1 }]
        },
        {
          pelanggan: 'Siti Wardani',
          status: 'Selesai',
          created_at: '2026-11-16 11:30:00',
          items: [{ menu: 'Nasi Ayam Cabe Ijo', qty: 1 }, { menu: 'Mie Goreng', qty: 1 }, { menu: 'Es Teh', qty: 1 }]
        },

        // 2026-11-15
        {
          pelanggan: 'Ahmad Fauzi',
          status: 'Selesai',
          created_at: '2026-11-15 12:30:00',
          items: [{ menu: 'Nasi Ayam Bakar', qty: 2 }, { menu: 'Kopi', qty: 1 }, { menu: 'Air Mineral', qty: 1 }]
        },
        {
          pelanggan: 'Meja 5 (Rombongan Mahasiswa)',
          status: 'Selesai',
          created_at: '2026-11-15 13:10:00',
          items: [{ menu: 'Paket Hemat Anak Kuliah', qty: 6 }]
        },
        {
          pelanggan: 'Pak RT Hendra',
          status: 'Selesai',
          created_at: '2026-11-15 18:20:00',
          items: [{ menu: 'Sop Iga', qty: 2 }, { menu: 'Nasi Putih', qty: 1 }, { menu: 'Teh Dingin', qty: 2 }]
        },
        {
          pelanggan: 'Mba Nina',
          status: 'Selesai',
          created_at: '2026-11-15 19:00:00',
          items: [{ menu: 'Ketoprak', qty: 1 }, { menu: 'Es Jeruk', qty: 1 }, { menu: 'Nasi Putih', qty: 1 }]
        },
        {
          pelanggan: 'Ojol GoFood #441',
          status: 'Selesai',
          created_at: '2026-11-15 20:15:00',
          items: [{ menu: 'Nasi Ayam Penyet', qty: 2 }]
        },

        // 2026-11-14
        {
          pelanggan: 'Keluarga Pak Joko',
          status: 'Selesai',
          created_at: '2026-11-14 12:00:00',
          items: [{ menu: 'Nasi Ayam Bakar', qty: 3 }, { menu: 'Sop Iga', qty: 1 }, { menu: 'Teh Dingin', qty: 3 }, { menu: 'Nasi Kuah', qty: 1 }]
        },
        {
          pelanggan: 'Mas Kevin',
          status: 'Selesai',
          created_at: '2026-11-14 14:30:00',
          items: [{ menu: 'Nasi Ayam Geprek', qty: 1 }, { menu: 'Es Teh', qty: 1 }]
        },
        {
          pelanggan: 'Bu Larasati',
          status: 'Selesai',
          created_at: '2026-11-14 17:10:00',
          items: [{ menu: 'Nasi Ayam Cabe Ijo', qty: 2 }, { menu: 'Nasi Kuah', qty: 1 }]
        },
        {
          pelanggan: 'Meja 2 (Anak Kos)',
          status: 'Selesai',
          created_at: '2026-11-14 19:40:00',
          items: [{ menu: 'Paket Hemat Anak Kuliah', qty: 2 }]
        },

        // 2026-11-13
        {
          pelanggan: 'Pak Yono Bengkel',
          status: 'Selesai',
          created_at: '2026-11-13 11:50:00',
          items: [{ menu: 'Nasi Ayam Penyet', qty: 2 }, { menu: 'Kopi', qty: 1 }]
        },
        {
          pelanggan: 'Dian',
          status: 'Selesai',
          created_at: '2026-11-13 13:20:00',
          items: [{ menu: 'Nasi Goreng', qty: 1 }, { menu: 'Mie Rebus', qty: 1 }]
        },
        {
          pelanggan: 'Komunitas Motor',
          status: 'Selesai',
          created_at: '2026-11-13 16:45:00',
          items: [{ menu: 'Kopi', qty: 5 }, { menu: 'Mie Goreng', qty: 3 }, { menu: 'Indomie', qty: 1 }]
        },
        {
          pelanggan: 'Fajar',
          status: 'Selesai',
          created_at: '2026-11-13 20:10:00',
          items: [{ menu: 'Paket Hemat Anak Kuliah', qty: 2 }]
        },

        // 2026-11-12
        {
          pelanggan: 'Bu Lurah',
          status: 'Selesai',
          created_at: '2026-11-12 11:30:00',
          items: [{ menu: 'Sop Iga', qty: 3 }, { menu: 'Nasi Putih', qty: 3 }, { menu: 'Es Teh', qty: 1 }]
        },
        {
          pelanggan: 'Rizky',
          status: 'Selesai',
          created_at: '2026-11-12 14:15:00',
          items: [{ menu: 'Nasi Ayam Penyet', qty: 1 }, { menu: 'Teh Dingin', qty: 1 }]
        },
        {
          pelanggan: 'Pak Danu',
          status: 'Selesai',
          created_at: '2026-11-12 18:00:00',
          items: [{ menu: 'Nasi Ayam Geprek', qty: 2 }]
        },

        // 2026-11-11
        {
          pelanggan: 'Geng Ngopi Siang',
          status: 'Selesai',
          created_at: '2026-11-11 13:45:00',
          items: [{ menu: 'Kopi', qty: 4 }, { menu: 'Es Jeruk', qty: 2 }, { menu: 'Ketoprak', qty: 1 }]
        },
        {
          pelanggan: 'Keluarga Bu Dewi',
          status: 'Selesai',
          created_at: '2026-11-11 17:30:00',
          items: [{ menu: 'Nasi Ayam Bakar', qty: 3 }, { menu: 'Paket Hemat Anak Kuliah', qty: 1 }]
        },
        {
          pelanggan: 'Bagas',
          status: 'Selesai',
          created_at: '2026-11-11 19:20:00',
          items: [{ menu: 'Nasi Goreng', qty: 1 }, { menu: 'Indomie', qty: 1 }]
        },

        // 2026-11-10
        {
          pelanggan: 'Meja 4 (Acara Ulang Tahun Kecil)',
          status: 'Selesai',
          created_at: '2026-11-10 12:00:00',
          items: [{ menu: 'Nasi Ayam Penyet', qty: 4 }, { menu: 'Paket Hemat Anak Kuliah', qty: 2 }, { menu: 'Es Jeruk', qty: 2 }, { menu: 'Air Mineral', qty: 1 }]
        },
        {
          pelanggan: 'Pak Guru Wahyu',
          status: 'Selesai',
          created_at: '2026-11-10 15:20:00',
          items: [{ menu: 'Sop Iga', qty: 1 }, { menu: 'Nasi Ayam Cabe Ijo', qty: 1 }]
        },
        {
          pelanggan: 'Bayu & Angga',
          status: 'Selesai',
          created_at: '2026-11-10 18:10:00',
          items: [{ menu: 'Mie Goreng', qty: 2 }, { menu: 'Kopi', qty: 1 }]
        },
        {
          pelanggan: 'Pelanggan Walk-in',
          status: 'Selesai',
          created_at: '2026-11-10 20:30:00',
          items: [{ menu: 'Nasi Ayam Geprek', qty: 1 }]
        },
      ];

      for (const ord of rawOrders) {
        // Calculate total
        let total = 0;
        const resolvedItems = ord.items.map(it => {
          const m = menuMap[it.menu] || { id: 1, harga: 15000 };
          const subtotal = m.harga * it.qty;
          total += subtotal;
          return { menu_id: m.id, qty: it.qty, subtotal };
        });

        // Insert pesanan
        const res = await client.query(
          'INSERT INTO pesanan (nama_pelanggan, total_harga, status, created_at) VALUES ($1, $2, $3, $4) RETURNING id',
          [ord.pelanggan, total, ord.status, ord.created_at]
        );
        const pesananId = res.rows[0].id;

        // Insert pesanan_items
        for (const item of resolvedItems) {
          await client.query(
            'INSERT INTO pesanan_item (pesanan_id, menu_id, qty, subtotal) VALUES ($1, $2, $3, $4)',
            [pesananId, item.menu_id, item.qty, item.subtotal]
          );
        }

        // If status Selesai, record in pemasukan
        if (ord.status === 'Selesai') {
          const tanggal = ord.created_at.split(' ')[0];
          await client.query(
            'INSERT INTO pemasukan (tanggal, sumber, keterangan, jumlah, pesanan_id, created_at) VALUES ($1, $2, $3, $4, $5, $6)',
            [tanggal, 'Penjualan', `Pesanan #${pesananId} - ${ord.pelanggan}`, total, pesananId, ord.created_at]
          );
        }
      }
      console.log(`🧾 ${rawOrders.length} pesanan realistis dan pemasukan otomatis berhasil di-seed.`);
    } else {
      console.log('🧾 Pesanan sudah ada, melewati seed pesanan.');
    }

    // 6. Seed Pemasukan Manual (2 records)
    const pemasukanManualCount = await client.query('SELECT COUNT(*) FROM pemasukan WHERE pesanan_id IS NULL');
    if (parseInt(pemasukanManualCount.rows[0].count) === 0) {
      await client.query(
        'INSERT INTO pemasukan (tanggal, sumber, keterangan, jumlah, pesanan_id) VALUES ($1, $2, $3, $4, NULL)',
        ['2026-11-15', 'Lainnya', 'Pesanan snack box pengajian tetangga Family Kupi', 150000]
      );
      await client.query(
        'INSERT INTO pemasukan (tanggal, sumber, keterangan, jumlah, pesanan_id) VALUES ($1, $2, $3, $4, NULL)',
        ['2026-11-12', 'Lainnya', 'Tips / sedekah pelanggan rombongan kantor', 35000]
      );
      console.log('💰 2 pemasukan manual berhasil di-seed.');
    } else {
      await client.query(
        "UPDATE pemasukan SET keterangan = REPLACE(keterangan, 'Bu Maya', 'Family Kupi') WHERE keterangan ILIKE '%Bu Maya%'"
      );
    }

    await client.query('COMMIT');
    console.log('🎉 Seeding database Neon PostgreSQL selesai sempurna!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Gagal seeding database:', err);
    throw err;
  } finally {
    client.release();
  }
}

// Run directly if called as a script
if (process.argv[1]?.endsWith('seed.js')) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}
