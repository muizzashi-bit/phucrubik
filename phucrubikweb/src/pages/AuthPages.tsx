import React, { useState } from 'react';
import { Mail, Lock, User as UserIcon, CheckCircle2, AlertTriangle, RefreshCw, LogOut, Wallet, Trophy, Clock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatSolveTime } from '../lib/rubikEngine';
import { formatVietnamDateTime, formatVnd, getDaysRemaining } from '../lib/vietnamTime';
import { NavRoute } from './LandingPage';

export function LoginPage({ onNavigate }: { onNavigate: (r: NavRoute) => void }) {
  const { loginWithEmail, loginWithGoogle, sendResetPassword } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resetSent, setResetSent] = useState('');
  const [showReset, setShowReset] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await loginWithEmail(email, password, remember);
      onNavigate('profile');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Đăng nhập thất bại.';
      if (msg.includes('operation-not-allowed')) {
        setError('Phương thức Email/Mật khẩu chưa được bật trong Firebase Console. Bạn có thể đăng nhập nhanh bằng Google bên dưới.');
      } else if (msg.includes('invalid-credential') || msg.includes('wrong-password') || msg.includes('user-not-found')) {
        setError('Email hoặc mật khẩu không chính xác.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      await loginWithGoogle();
      onNavigate('profile');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Đăng nhập Google thất bại.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResetSent('');
    if (!email.trim()) {
      setError('Vui lòng nhập email cần khôi phục mật khẩu.');
      return;
    }
    try {
      await sendResetPassword(email);
      setResetSent('Đã gửi email đặt lại mật khẩu. Vui lòng kiểm tra hộp thư đến hoặc thư rác.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Không thể gửi email đặt lại mật khẩu.');
    }
  };

  return (
    <div className="max-w-md mx-auto py-12 px-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-7 space-y-6 shadow-xs">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold text-slate-900">Đăng nhập PHUCRUBIKWEB</h1>
          <p className="text-xs text-slate-500">Đồng bộ thành tích Rubik 3x3, ví VNĐ và lộ trình học tập.</p>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {resetSent && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>{resetSent}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading}
          className="w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-slate-50 hover:border-violet-300 hover:bg-violet-50/40 text-sm font-semibold text-slate-800 flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
        >
          <span>Đăng nhập nhanh bằng Google</span>
        </button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-slate-200" />
          <span className="shrink mx-3 text-xs text-slate-400">hoặc sử dụng Email</span>
          <div className="flex-grow border-t border-slate-200" />
        </div>

        {!showReset ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tenban@gmail.com"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-violet-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Mật khẩu</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-violet-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="rounded border-slate-300 bg-white accent-violet-600"
                />
                <span>Ghi nhớ đăng nhập</span>
              </label>
              <button
                type="button"
                onClick={() => setShowReset(true)}
                className="text-violet-600 hover:text-violet-700 font-medium cursor-pointer"
              >
                Quên mật khẩu?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              {loading ? 'Đang xử lý...' : 'Đăng nhập'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Email khôi phục</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tenban@gmail.com"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-violet-500 focus:bg-white"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowReset(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Quay lại
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-xs font-semibold text-white cursor-pointer"
              >
                Gửi liên kết đặt lại
              </button>
            </div>
          </form>
        )}

        <div className="text-center text-xs text-slate-500 pt-2 border-t border-slate-100">
          Chưa có tài khoản?{' '}
          <button onClick={() => onNavigate('register')} className="text-violet-600 hover:text-violet-700 font-semibold cursor-pointer">
            Đăng ký ngay
          </button>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage({ onNavigate }: { onNavigate: (r: NavRoute) => void }) {
  const { registerWithEmail, loginWithGoogle, firebaseUser, resendVerificationEmail, refreshAuthUser } = useApp();
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [awaitingVerification, setAwaitingVerification] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Mật khẩu phải có ít nhất 8 ký tự để đảm bảo an toàn.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }
    setLoading(true);
    try {
      await registerWithEmail({ displayName, username, email, password });
      setAwaitingVerification(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Đăng ký thất bại.';
      if (msg.includes('operation-not-allowed')) {
        setError('Đăng ký Email/Mật khẩu chưa được bật trong Firebase Console. Vui lòng dùng nút Google bên dưới.');
      } else if (msg.includes('email-already-in-use')) {
        setError('Email này đã được đăng ký tài khoản.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  if (awaitingVerification || (firebaseUser && !firebaseUser.emailVerified)) {
    return (
      <div className="max-w-md mx-auto py-12 px-4">
        <div className="rounded-2xl border border-amber-200 bg-white p-7 space-y-5 shadow-xs">
          <h2 className="font-display text-xl font-bold text-slate-900">Xác minh địa chỉ Email</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Hệ thống đã gửi liên kết xác minh tới <span className="font-semibold text-slate-900">{firebaseUser?.email || email}</span>.
            Vui lòng mở hộp thư và nhấn vào liên kết xác minh để kích hoạt tài khoản và ví thành viên.
          </p>
          <div className="flex flex-col gap-2.5">
            <button
              onClick={async () => {
                await refreshAuthUser();
                onNavigate('profile');
              }}
              className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Tôi đã xác minh — Kiểm tra ngay
            </button>
            <button
              onClick={() => void resendVerificationEmail()}
              className="w-full py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
            >
              Gửi lại email xác minh
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto py-12 px-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-7 space-y-6 shadow-xs">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold text-slate-900">Tạo tài khoản PHUCRUBIKWEB</h1>
          <p className="text-xs text-slate-500">Kiểm tra trùng tên tài khoản & xác minh email tự động.</p>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          onClick={async () => {
            setError('');
            try {
              await loginWithGoogle();
              onNavigate('profile');
            } catch (err: unknown) {
              setError(err instanceof Error ? err.message : 'Không thể đăng ký bằng Google.');
            }
          }}
          className="w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-slate-50 hover:border-violet-300 hover:bg-violet-50/40 text-sm font-semibold text-slate-800 transition-colors cursor-pointer"
        >
          Đăng ký nhanh bằng Google (Xác minh tức thì)
        </button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-slate-200" />
          <span className="shrink mx-3 text-xs text-slate-400">hoặc điền biểu mẫu</span>
          <div className="flex-grow border-t border-slate-200" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">Tên hiển thị</label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Nguyễn Hoàng Phúc"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-violet-500 focus:bg-white"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">Tên tài khoản (duy nhất)</label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={32}
              value={username}
              onChange={(e) => setUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
              placeholder="phuc_cuber3x3"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:border-violet-500 focus:bg-white"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tenban@gmail.com"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-violet-500 focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Mật khẩu (tối thiểu 8 ký tự)</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-violet-500 focus:bg-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Xác nhận mật khẩu</label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-violet-500 focus:bg-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-sm font-semibold text-white transition-colors cursor-pointer"
          >
            {loading ? 'Đang kiểm tra & tạo tài khoản...' : 'Đăng ký tài khoản'}
          </button>
        </form>

        <div className="text-center text-xs text-slate-500 pt-2 border-t border-slate-100">
          Đã có tài khoản?{' '}
          <button onClick={() => onNavigate('login')} className="text-violet-600 hover:text-violet-700 font-semibold cursor-pointer">
            Đăng nhập
          </button>
        </div>
      </div>
    </div>
  );
}

export function ProfilePage({ onNavigate }: { onNavigate: (r: NavRoute) => void }) {
  const {
    firebaseUser,
    userAccount,
    userProfile,
    activeMembership,
    isMembershipExpired,
    wallet,
    lessons,
    completedLessonIds,
    notifications,
    markNotificationRead,
    serverTimeNowMs,
    logout,
  } = useApp();

  if (!firebaseUser) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center space-y-4">
        <h2 className="font-display text-2xl font-bold text-slate-900">Bạn chưa đăng nhập</h2>
        <p className="text-sm text-slate-600">Đăng nhập để xem hồ sơ thành tích, gói thành viên và ví VNĐ của bạn.</p>
        <button
          onClick={() => onNavigate('login')}
          className="px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-sm font-semibold text-white cursor-pointer"
        >
          Đăng nhập ngay
        </button>
      </div>
    );
  }

  const daysLeft = activeMembership ? getDaysRemaining(activeMembership.endDateMs, serverTimeNowMs) : 0;
  const lessonPct = lessons.length > 0 ? Math.round((completedLessonIds.length / lessons.length) * 100) : 0;

  return (
    <div className="max-w-6xl mx-auto py-10 px-4 sm:px-6 space-y-8">
      {/* Expiring warning */}
      {activeMembership && !isMembershipExpired && daysLeft <= 5 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex flex-wrap items-center justify-between gap-4 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-600" />
            <span>
              Gói <strong>{activeMembership.planName}</strong> của bạn còn <strong>{daysLeft} ngày</strong> (hết hạn lúc {formatVietnamDateTime(activeMembership.endDateMs)}).
            </span>
          </div>
          <button
            onClick={() => onNavigate('pricing')}
            className="px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold cursor-pointer"
          >
            Gia hạn ngay
          </button>
        </div>
      )}

      {/* Header Profile Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xs">
        <div className="flex items-center gap-5">
          <img
            src={userProfile?.avatarUrl || firebaseUser.photoURL || '/src/assets/images/avatar_champion_1_1796464398401.jpg'}
            alt={userProfile?.displayName || 'Avatar'}
            referrerPolicy="no-referrer"
            className="w-20 h-20 rounded-2xl object-cover border border-slate-200 bg-slate-100 shrink-0"
          />
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold text-slate-900">
              {userProfile?.displayName || firebaseUser.displayName || 'Speedcuber'}
            </h1>
            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
              <span className="font-mono text-violet-700 font-semibold">@{userProfile?.username || 'cuber'}</span>
              <span>·</span>
              <span>{userAccount?.email || firebaseUser.email}</span>
              <span>·</span>
              <span>Tham gia: {formatVietnamDateTime(userProfile?.joinedAtMs || 0)}</span>
            </div>
            <div className="text-xs text-slate-600 pt-1">
              Gói hiện tại:{' '}
              <span className="font-semibold text-slate-900">
                {activeMembership && !isMembershipExpired
                  ? `${activeMembership.planName} (Còn ${daysLeft} ngày · Hết hạn ${formatVietnamDateTime(activeMembership.endDateMs)})`
                  : activeMembership && isMembershipExpired
                  ? `${activeMembership.planName} (Đã hết hạn — Cần gia hạn)`
                  : 'Miễn phí (Chưa kích hoạt gói)'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => onNavigate('wallet')}
            className="px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:border-violet-300 text-xs font-semibold text-slate-800 inline-flex items-center gap-2 cursor-pointer"
          >
            <Wallet className="w-4 h-4 text-violet-600" />
            Ví: <span className="font-mono">{formatVnd(wallet?.balance || 0)}</span>
          </button>
          <button
            onClick={() => onNavigate('pricing')}
            className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-xs font-semibold text-white cursor-pointer"
          >
            Nâng cấp / Gia hạn gói
          </button>
          <button
            onClick={() => void logout().then(() => onNavigate('home'))}
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:border-rose-300 text-xs font-semibold text-slate-600 hover:text-rose-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Đăng xuất
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs text-slate-500">Số dư ví</div>
          <div className="font-mono text-xl font-bold text-emerald-700 mt-1 tabular-nums">
            {formatVnd(wallet?.balance || 0)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs text-slate-500">Tổng lượt giải</div>
          <div className="font-mono text-xl font-bold text-slate-900 mt-1 tabular-nums">
            {userProfile?.totalSolves ?? 0}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs text-slate-500">Kỷ lục Single</div>
          <div className="font-mono text-xl font-bold text-sky-700 mt-1 tabular-nums">
            {formatSolveTime(userProfile?.bestSingleMs)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs text-slate-500">Kỷ lục Ao5</div>
          <div className="font-mono text-xl font-bold text-violet-700 mt-1 tabular-nums">
            {formatSolveTime(userProfile?.bestAo5Ms)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 col-span-2 lg:col-span-1 shadow-xs">
          <div className="text-xs text-slate-500">Kỷ lục Ao12</div>
          <div className="font-mono text-xl font-bold text-amber-700 mt-1 tabular-nums">
            {formatSolveTime(userProfile?.bestAo12Ms)}
          </div>
        </div>
      </div>

      {/* Learning Progress + Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900">Tiến độ học Rubik 3x3</h2>
            <span className="font-mono text-sm font-bold text-violet-700 tabular-nums">{lessonPct}%</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-violet-600 transition-all" style={{ width: `${lessonPct}%` }} />
          </div>
          <p className="text-xs text-slate-500">
            Đã hoàn thành {completedLessonIds.length} / {lessons.length} bài học chính thức.
          </p>
          <button
            onClick={() => onNavigate('learn')}
            className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white cursor-pointer"
          >
            Tiếp tục học bài kế tiếp
          </button>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900">Thông báo tài khoản</h2>
            <Trophy className="w-4 h-4 text-slate-400" />
          </div>
          {notifications.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">Chưa có thông báo mới nào.</p>
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => void markNotificationRead(n.id)}
                  className={`rounded-xl border p-3.5 text-xs space-y-1 cursor-pointer transition-colors ${
                    n.isRead ? 'border-slate-200 bg-slate-50 text-slate-500' : 'border-violet-200 bg-violet-50/60 text-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span>{n.title}</span>
                    {!n.isRead && <span className="text-[11px] text-violet-700">Mới</span>}
                  </div>
                  <p className="leading-relaxed">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
