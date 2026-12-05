import React, { useEffect, useState } from 'react';
import { Menu, X, Wallet, User as UserIcon } from 'lucide-react';
import { AppProvider, ErrorBoundary, useApp } from './context/AppContext';
import { BrandLogo } from './components/CubeVisuals';
import { LandingPage, NavRoute } from './pages/LandingPage';
import { LoginPage, RegisterPage, ProfilePage } from './pages/AuthPages';
import { PricingMembershipPage, WalletPage } from './pages/MembershipWalletPage';
import { LearnRubikPage } from './pages/LearnRubikPage';
import { RubikTimerPage } from './pages/RubikTimerPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { CompetitionPage } from './pages/CompetitionPage';
import { AdminPanelPage } from './pages/AdminPanelPage';
import { formatVnd, formatVietnamDateTime } from './lib/vietnamTime';

const ROUTE_TO_PATH: Record<NavRoute, string> = {
  home: '/',
  learn: '/learn',
  algorithms: '/algorithms',
  timer: '/timer',
  history: '/history',
  stats: '/stats',
  leaderboard: '/leaderboard',
  competition: '/competition',
  pricing: '/pricing',
  wallet: '/wallet',
  transactions: '/transactions',
  profile: '/profile',
  login: '/login',
  register: '/register',
  admin: '/admin',
};

function pathToRoute(pathname: string): NavRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const entry = (Object.entries(ROUTE_TO_PATH) as [NavRoute, string][]).find(([, p]) => p === clean);
  return entry ? entry[0] : 'home';
}

function AppShell() {
  const { firebaseUser, userProfile, wallet, isFirebaseAdmin, giamdocToken, serverTimeNowMs } = useApp();
  const [route, setRoute] = useState<NavRoute>(() => pathToRoute(window.location.pathname));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigate = (next: NavRoute) => {
    setRoute(next);
    setMobileMenuOpen(false);
    const targetPath = ROUTE_TO_PATH[next] || '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onPop = () => setRoute(pathToRoute(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navItems: { id: NavRoute; label: string }[] = [
    { id: 'home', label: 'Trang chủ' },
    { id: 'learn', label: 'Học Rubik' },
    { id: 'algorithms', label: 'Công thức' },
    { id: 'timer', label: 'Rubik Timer' },
    { id: 'leaderboard', label: 'Bảng xếp hạng' },
    { id: 'competition', label: 'Thi đấu' },
    { id: 'pricing', label: 'Bảng giá' },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <button onClick={() => navigate('home')} className="cursor-pointer focus-visible:outline-none">
            <BrandLogo />
          </button>

          {/* Zone 2: Single-line Nav Links */}
          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-slate-600">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 border-b-2 ${
                  route === item.id ||
                  (item.id === 'timer' && (route === 'history' || route === 'stats'))
                    ? 'text-slate-900 border-violet-600 font-semibold'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Action / Auth */}
          <div className="flex items-center gap-3 shrink-0">
            {firebaseUser ? (
              <div className="hidden sm:flex items-center gap-2.5">
                <button
                  onClick={() => navigate('wallet')}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:border-violet-300 text-xs font-mono font-semibold text-emerald-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Wallet className="w-3.5 h-3.5" />
                  {formatVnd(wallet?.balance ?? 0)}
                </button>
                <button
                  onClick={() => navigate('profile')}
                  className="px-3.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UserIcon className="w-3.5 h-3.5" />
                  {userProfile?.username || 'Hồ sơ'}
                </button>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2.5">
                <button
                  onClick={() => navigate('login')}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Đăng nhập
                </button>
                <button
                  onClick={() => navigate('register')}
                  className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Đăng ký
                </button>
              </div>
            )}

            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 bg-white text-slate-700 cursor-pointer"
              aria-label="Mở menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-sm">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`block w-full text-left px-3 py-2 rounded-lg text-sm font-medium cursor-pointer ${
                  route === item.id ? 'bg-violet-50 text-violet-700 font-semibold' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="pt-3 border-t border-slate-200 flex flex-wrap gap-2">
              {firebaseUser ? (
                <>
                  <button
                    onClick={() => navigate('wallet')}
                    className="flex-1 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-emerald-700 cursor-pointer"
                  >
                    Ví: {formatVnd(wallet?.balance ?? 0)}
                  </button>
                  <button
                    onClick={() => navigate('profile')}
                    className="flex-1 py-2 rounded-lg bg-violet-600 text-xs font-semibold text-white cursor-pointer"
                  >
                    Hồ sơ cá nhân
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => navigate('login')}
                    className="flex-1 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer"
                  >
                    Đăng nhập
                  </button>
                  <button
                    onClick={() => navigate('register')}
                    className="flex-1 py-2 rounded-lg bg-violet-600 text-xs font-semibold text-white cursor-pointer"
                  >
                    Đăng ký
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {route === 'home' && <LandingPage onNavigate={navigate} />}
        {route === 'learn' && <LearnRubikPage onNavigate={navigate} initialMode="lessons" />}
        {route === 'algorithms' && <LearnRubikPage onNavigate={navigate} initialMode="algorithms" />}
        {route === 'timer' && <RubikTimerPage onNavigate={navigate} initialSubView="timer" />}
        {route === 'history' && <RubikTimerPage onNavigate={navigate} initialSubView="history" />}
        {route === 'stats' && <RubikTimerPage onNavigate={navigate} initialSubView="stats" />}
        {route === 'leaderboard' && <LeaderboardPage />}
        {route === 'competition' && <CompetitionPage onNavigate={navigate} />}
        {route === 'pricing' && <PricingMembershipPage onNavigate={navigate} />}
        {route === 'wallet' && <WalletPage onNavigate={navigate} initialTab="wallet" />}
        {route === 'transactions' && <WalletPage onNavigate={navigate} initialTab="transactions" />}
        {route === 'profile' && <ProfilePage onNavigate={navigate} />}
        {route === 'login' && <LoginPage onNavigate={navigate} />}
        {route === 'register' && <RegisterPage onNavigate={navigate} />}
        {route === 'admin' && <AdminPanelPage />}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white py-10 px-4 sm:px-6 no-print">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-xs text-slate-500">
          <div className="space-y-2">
            <BrandLogo />
            <p className="text-slate-500">LEARN. PRACTICE. MASTER THE CUBE. · Nền tảng chuyên biệt Rubik 3x3.</p>
            <p className="font-mono text-[11px] text-slate-500">
              Giờ Việt Nam (UTC+7): {formatVietnamDateTime(serverTimeNowMs)}
            </p>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-slate-600">
            <button onClick={() => navigate('learn')} className="hover:text-slate-900 cursor-pointer">
              Học Rubik 3x3
            </button>
            <button onClick={() => navigate('timer')} className="hover:text-slate-900 cursor-pointer">
              Rubik Timer
            </button>
            <button onClick={() => navigate('history')} className="hover:text-slate-900 cursor-pointer">
              Lịch sử giải
            </button>
            <button onClick={() => navigate('stats')} className="hover:text-slate-900 cursor-pointer">
              Thống kê
            </button>
            <button onClick={() => navigate('wallet')} className="hover:text-slate-900 cursor-pointer">
              Ví VNĐ
            </button>
            <button onClick={() => navigate('transactions')} className="hover:text-slate-900 cursor-pointer">
              Lịch sử giao dịch
            </button>
            <button
              onClick={() => navigate('admin')}
              className={`hover:text-slate-900 cursor-pointer ${
                isFirebaseAdmin || giamdocToken ? 'text-violet-700 font-semibold' : ''
              }`}
            >
              Admin Panel
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
