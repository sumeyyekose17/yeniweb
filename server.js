// Minimal Express + MySQL backend for registration and login
// Run: npm install && npm start

const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const mysql = require('mysql2/promise');

const PORT = process.env.PORT || 3001;

async function main(){
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '2mb' }));

  const DB_HOST = process.env.DB_HOST || 'localhost';
  const DB_USER = process.env.DB_USER || 'root';
  const DB_PASS = process.env.DB_PASS || '';
  const DB_NAME = process.env.DB_NAME || 'websitem_db';

  // Bağlantı ve DB oluşturma (yoksa)
  console.log('[DB] Connecting to MySQL @', DB_HOST, 'as', DB_USER);
  const rootConn = await mysql.createConnection({ host: DB_HOST, user: DB_USER, password: DB_PASS });
  await rootConn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;`);
  await rootConn.end();

  const pool = await mysql.createPool({
    host: DB_HOST,
    user: DB_USER,
    password: DB_PASS,
    database: DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });

  // Ensure users table exists (id, username unique, email unique, password_hash)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(100) NOT NULL UNIQUE,
      email VARCHAR(190) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  app.get('/api/health', (req,res)=> res.json({ ok:true }));

  app.post('/api/register', async (req, res) => {
    try{
      const { username, email, password } = req.body || {};
      if (!username || !email || !password) return res.status(400).json({ ok:false, error:'Eksik alanlar' });
      if (String(password).length < 4) return res.status(400).json({ ok:false, error:'Şifre en az 4 karakter' });

      const [dup] = await pool.query('SELECT id FROM users WHERE username=? OR email=? LIMIT 1', [username, email]);
      if (dup.length) return res.status(409).json({ ok:false, error:'Kullanıcı adı veya e-posta kullanımda' });

      const hash = await bcrypt.hash(String(password), 10);
      await pool.query('INSERT INTO users (username, email, password_hash) VALUES (?,?,?)', [username, email, hash]);
      return res.json({ ok:true });
    } catch (err){
      console.error(err);
      return res.status(500).json({ ok:false, error:'Sunucu hatası' });
    }
  });

  app.post('/api/login', async (req, res) => {
    try{
      const { login, password } = req.body || {};
      if (!login || !password) return res.status(400).json({ ok:false, error:'Eksik alanlar' });
      const [rows] = await pool.query('SELECT id, username, email, password_hash FROM users WHERE username=? OR email=? LIMIT 1', [login, login]);
      if (!rows.length) return res.status(401).json({ ok:false, error:'Kullanıcı bulunamadı' });
      const user = rows[0];
      const ok = await bcrypt.compare(String(password), user.password_hash);
      if (!ok) return res.status(401).json({ ok:false, error:'Şifre hatalı' });
      return res.json({ ok:true, user:{ id:user.id, username:user.username, email:user.email } });
    } catch (err){
      console.error(err);
      return res.status(500).json({ ok:false, error:'Sunucu hatası' });
    }
  });

  app.use((err, req, res, next)=>{
    console.error('[API ERROR]', err);
    res.status(500).json({ ok:false, error:'Sunucu hatası' });
  });

  app.listen(PORT, () => console.log(`API listening on http://localhost:${PORT} (DB=${DB_NAME})`));
}

main().catch(err=>{
  console.error('Failed to start server');
  if (err && err.code) console.error('code:', err.code);
  if (err && err.message) console.error('message:', err.message);
  console.error(err);
  process.exit(1);
});


