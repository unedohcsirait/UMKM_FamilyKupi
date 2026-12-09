import express from 'express';
import { pool } from '../db/connection.js';

const router = express.Router();

// GET /api/dashboard (Ringkasan hari ini)
router.get('/', async (req, res) => {
  try {
    // 1. Total pesanan hari ini
    const pesananRes = await pool.query(
      'SELECT COUNT(*) as total FROM pesanan WHERE DATE(created_at) = CURRENT_DATE'
    );
    const total_pesanan = parseInt(pesananRes.rows[0]?.total || 0);

    // 2. Total pemasukan hari ini
    const pemasukanRes = await pool.query(
      'SELECT COALESCE(SUM(jumlah), 0) as total FROM pemasukan WHERE tanggal = CURRENT_DATE'
    );
    const total_pemasukan = parseInt(pemasukanRes.rows[0]?.total || 0);

    // 3. Total pengeluaran hari ini
    const pengeluaranRes = await pool.query(
      'SELECT COALESCE(SUM(jumlah), 0) as total FROM pengeluaran WHERE tanggal = CURRENT_DATE'
    );
    const total_pengeluaran = parseInt(pengeluaranRes.rows[0]?.total || 0);

    // 4. Laba rugi hari ini
    const laba_rugi = total_pemasukan - total_pengeluaran;

    // 5. Jumlah item stok menipis (jumlah <= batas_minimum)
    const stokRes = await pool.query(
      'SELECT COUNT(*) as total FROM bahan WHERE jumlah <= batas_minimum'
    );
    const stok_menipis = parseInt(stokRes.rows[0]?.total || 0);

    res.json({
      total_pesanan,
      total_pemasukan,
      total_pengeluaran,
      laba_rugi,
      stok_menipis,
    });
  } catch (err) {
    console.error('Error fetching dashboard summary:', err);
    res.status(500).json({ error: 'Gagal mengambil ringkasan dashboard.' });
  }
});

// GET /api/dashboard/grafik (Data 7 hari terakhir)
router.get('/grafik', async (req, res) => {
  try {
    const datesQuery = await pool.query(`
      SELECT 
        d::date as tanggal,
        TO_CHAR(d::date, 'DD Mon') as label
      FROM generate_series(CURRENT_DATE - INTERVAL '6 days', CURRENT_DATE, '1 day'::interval) d
      ORDER BY d ASC
    `);

    const days = datesQuery.rows;

    const data = await Promise.all(
      days.map(async (day) => {
        const iso = day.tanggal.toISOString().split('T')[0];

        // Pemasukan for this date
        const incRes = await pool.query(
          'SELECT COALESCE(SUM(jumlah), 0) as sum FROM pemasukan WHERE tanggal = $1',
          [iso]
        );
        const pemasukan = parseInt(incRes.rows[0]?.sum || 0);

        // Pengeluaran for this date
        const expRes = await pool.query(
          'SELECT COALESCE(SUM(jumlah), 0) as sum FROM pengeluaran WHERE tanggal = $1',
          [iso]
        );
        const pengeluaran = parseInt(expRes.rows[0]?.sum || 0);

        // Pesanan count for this date
        const ordRes = await pool.query(
          'SELECT COUNT(*) as count FROM pesanan WHERE DATE(created_at) = $1',
          [iso]
        );
        const pesanan = parseInt(ordRes.rows[0]?.count || 0);

        return {
          date: iso,
          name: day.label,
          pemasukan,
          pengeluaran,
          pesanan,
          laba: pemasukan - pengeluaran,
        };
      })
    );

    res.json(data);
  } catch (err) {
    console.error('Error fetching dashboard charts:', err);
    res.status(500).json({ error: 'Gagal mengambil data grafik dashboard.' });
  }
});

// GET /api/dashboard/menu-terlaris (Top 5 menu terlaris)
router.get('/menu-terlaris', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        COALESCE(m.nama_menu, 'Menu Lainnya') as name,
        m.gambar as gambar,
        SUM(pi.qty)::int as value
      FROM pesanan_item pi
      JOIN pesanan p ON pi.pesanan_id = p.id
      LEFT JOIN menu m ON pi.menu_id = m.id
      WHERE p.status != 'Dibatalkan'
      GROUP BY m.id, m.nama_menu, m.gambar
      ORDER BY value DESC
      LIMIT 5
    `);

    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching menu terlaris:', err);
    res.status(500).json({ error: 'Gagal mengambil data menu terlaris.' });
  }
});

// Ensure app_settings table exists for banner storage
async function ensureSettingsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS app_settings (
      key VARCHAR(100) PRIMARY KEY,
      value TEXT,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
    )
  `);
}

// GET /api/dashboard/banner
router.get('/banner', async (req, res) => {
  try {
    await ensureSettingsTable();
    const result = await pool.query(
      'SELECT value FROM app_settings WHERE key = $1',
      ['dashboard_banner']
    );
    res.json({ banner_image: result.rows[0]?.value || null });
  } catch (err) {
    console.error('Error fetching dashboard banner:', err);
    res.status(500).json({ error: 'Gagal mengambil gambar banner dashboard.' });
  }
});

// PUT /api/dashboard/banner
router.put('/banner', async (req, res) => {
  try {
    await ensureSettingsTable();
    const { banner_image } = req.body;
    const trimmed = typeof banner_image === 'string' ? banner_image.trim() : '';

    if (trimmed) {
      await pool.query(
        `INSERT INTO app_settings (key, value, updated_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
        ['dashboard_banner', trimmed]
      );
      return res.json({ banner_image: trimmed });
    }

    await pool.query('DELETE FROM app_settings WHERE key = $1', ['dashboard_banner']);
    res.json({ banner_image: null });
  } catch (err) {
    console.error('Error updating dashboard banner:', err);
    res.status(500).json({ error: 'Gagal menyimpan gambar banner dashboard.' });
  }
});

export default router;
