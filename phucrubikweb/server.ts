import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_USERNAME = (process.env.ADMIN_USERNAME || 'GIAMDOC').trim();
const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const DATA_DIR = path.resolve(process.cwd(), '.data');
const ADMIN_STORE_PATH = path.join(DATA_DIR, 'admin-auth.json');

interface AdminCredentialStore {
  username: string;
  salt: string;
  passwordHash: string;
  mustChangePassword: boolean;
  updatedAt: string;
}

function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function readAdminStore(): AdminCredentialStore | null {
  try {
    if (fs.existsSync(ADMIN_STORE_PATH)) {
      const raw = fs.readFileSync(ADMIN_STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as AdminCredentialStore;
      if (parsed && parsed.username && parsed.salt && parsed.passwordHash) {
        return parsed;
      }
    }
  } catch {
    // Ignore corrupt store and treat as unconfigured
  }
  return null;
}

function writeAdminStore(store: AdminCredentialStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(ADMIN_STORE_PATH, JSON.stringify(store, null, 2), { mode: 0o600 });
}

// Seed from env var if configured and no store exists yet
if (process.env.ADMIN_INITIAL_PASSWORD && process.env.ADMIN_INITIAL_PASSWORD.trim().length > 0 && !readAdminStore()) {
  const { salt, hash } = hashPassword(process.env.ADMIN_INITIAL_PASSWORD.trim());
  writeAdminStore({
    username: ADMIN_USERNAME,
    salt,
    passwordHash: hash,
    mustChangePassword: true,
    updatedAt: new Date().toISOString(),
  });
}

function signSessionToken(username: string): string {
  const payload = {
    sub: username,
    role: 'ADMIN',
    iat: Date.now(),
    exp: Date.now() + 1000 * 60 * 60 * 8, // 8 hours
  };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifySessionToken(token: string): { sub: string; role: string; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function requireAdminBearer(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const verified = token ? verifySessionToken(token) : null;
  if (!verified || verified.role !== 'ADMIN') {
    res.status(401).json({ error: 'Phiên đăng nhập quản trị không hợp lệ hoặc đã hết hạn.' });
    return;
  }
  (req as Request & { adminUser?: string }).adminUser = verified.sub;
  next();
}

function formatVietnamTime(ms: number): string {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(new Date(ms));
  const get = (type: string) => parts.find((p) => p.type === type)?.value || '00';
  return `${get('day')}/${get('month')}/${get('year')} – ${get('hour')}:${get('minute')}:${get('second')}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timezone: 'Asia/Ho_Chi_Minh', serverTimeMs: Date.now() });
  });

  app.get('/api/time', (_req, res) => {
    const now = Date.now();
    res.json({
      serverTimeMs: now,
      timezone: 'Asia/Ho_Chi_Minh',
      formatted: formatVietnamTime(now),
    });
  });

  app.get('/api/admin/status', (_req, res) => {
    const envPasswordSet = Boolean(process.env.ADMIN_INITIAL_PASSWORD && process.env.ADMIN_INITIAL_PASSWORD.trim().length > 0);
    const store = readAdminStore();
    res.json({
      configured: Boolean(store) || envPasswordSet,
      username: ADMIN_USERNAME,
      mustChangePassword: store ? store.mustChangePassword : true,
    });
  });

  // One-time bootstrap when env var is not yet set and store is empty
  app.post('/api/admin/bootstrap', (req, res) => {
    const existing = readAdminStore();
    if (existing || (process.env.ADMIN_INITIAL_PASSWORD && process.env.ADMIN_INITIAL_PASSWORD.trim().length > 0)) {
      res.status(409).json({ error: 'Tài khoản quản trị GIAMDOC đã được khởi tạo.' });
      return;
    }
    const { username, initialPassword, forceChangeOnFirstLogin } = req.body ?? {};
    if (typeof username !== 'string' || username.trim() !== ADMIN_USERNAME) {
      res.status(400).json({ error: `Tên tài khoản quản trị phải là ${ADMIN_USERNAME}.` });
      return;
    }
    if (typeof initialPassword !== 'string' || initialPassword.length < 8 || initialPassword.length > 128) {
      res.status(400).json({ error: 'Mật khẩu phải từ 8 đến 128 ký tự.' });
      return;
    }
    const { salt, hash } = hashPassword(initialPassword);
    const mustChange = forceChangeOnFirstLogin !== false;
    writeAdminStore({
      username: ADMIN_USERNAME,
      salt,
      passwordHash: hash,
      mustChangePassword: mustChange,
      updatedAt: new Date().toISOString(),
    });
    const token = signSessionToken(ADMIN_USERNAME);
    res.json({
      token,
      username: ADMIN_USERNAME,
      mustChangePassword: mustChange,
    });
  });

  app.post('/api/admin/login', (req, res) => {
    const { username, password } = req.body ?? {};
    if (typeof username !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Vui lòng nhập đầy đủ tên tài khoản và mật khẩu.' });
      return;
    }
    if (username.trim() !== ADMIN_USERNAME) {
      res.status(401).json({ error: 'Thông tin đăng nhập quản trị không chính xác.' });
      return;
    }

    const envPw = process.env.ADMIN_INITIAL_PASSWORD?.trim();
    const store = readAdminStore();

    // If env password is set and store hasn't been overridden yet, verify against env
    if (store) {
      if (!verifyPassword(password, store.salt, store.passwordHash)) {
        res.status(401).json({ error: 'Thông tin đăng nhập quản trị không chính xác.' });
        return;
      }
      const token = signSessionToken(ADMIN_USERNAME);
      res.json({
        token,
        username: ADMIN_USERNAME,
        mustChangePassword: store.mustChangePassword,
      });
      return;
    }

    if (envPw) {
      const a = Buffer.from(password);
      const b = Buffer.from(envPw);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        res.status(401).json({ error: 'Thông tin đăng nhập quản trị không chính xác.' });
        return;
      }
      const { salt, hash } = hashPassword(envPw);
      writeAdminStore({
        username: ADMIN_USERNAME,
        salt,
        passwordHash: hash,
        mustChangePassword: true,
        updatedAt: new Date().toISOString(),
      });
      const token = signSessionToken(ADMIN_USERNAME);
      res.json({
        token,
        username: ADMIN_USERNAME,
        mustChangePassword: true,
      });
      return;
    }

    res.status(428).json({ error: 'Tài khoản GIAMDOC chưa được khởi tạo mật khẩu lần đầu.' });
  });

  app.post('/api/admin/change-password', requireAdminBearer, (req, res) => {
    const { currentPassword, newPassword } = req.body ?? {};
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
      res.status(400).json({ error: 'Thiếu mật khẩu hiện tại hoặc mật khẩu mới.' });
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'Mật khẩu mới phải từ 8 đến 128 ký tự.' });
      return;
    }
    if (newPassword === currentPassword) {
      res.status(400).json({ error: 'Mật khẩu mới phải khác mật khẩu khởi tạo hiện tại.' });
      return;
    }
    const store = readAdminStore();
    if (!store || !verifyPassword(currentPassword, store.salt, store.passwordHash)) {
      res.status(401).json({ error: 'Mật khẩu hiện tại không chính xác.' });
      return;
    }
    const { salt, hash } = hashPassword(newPassword);
    writeAdminStore({
      username: ADMIN_USERNAME,
      salt,
      passwordHash: hash,
      mustChangePassword: false,
      updatedAt: new Date().toISOString(),
    });
    res.json({ success: true, mustChangePassword: false });
  });

  app.get('/api/admin/session', requireAdminBearer, (req, res) => {
    const store = readAdminStore();
    res.json({
      authenticated: true,
      username: (req as Request & { adminUser?: string }).adminUser || ADMIN_USERNAME,
      mustChangePassword: store ? store.mustChangePassword : false,
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PHUCRUBIKWEB server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});
