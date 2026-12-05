import React, { useState } from 'react';
import { ArrowRight, Timer, BookOpen, Trophy, BarChart3, ShieldCheck, Layers } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { applyAlgorithm, createSolvedCube, generateScramble3x3 } from '../lib/rubikEngine';
import { CubeIsometric3D } from '../components/CubeVisuals';
import { formatVnd } from '../lib/vietnamTime';

export type NavRoute =
  | 'home'
  | 'learn'
  | 'algorithms'
  | 'timer'
  | 'history'
  | 'stats'
  | 'leaderboard'
  | 'competition'
  | 'pricing'
  | 'wallet'
  | 'transactions'
  | 'profile'
  | 'login'
  | 'register'
  | 'admin';

export function LandingPage({ onNavigate }: { onNavigate: (route: NavRoute) => void }) {
  const { plans } = useApp();
  const [heroScramble, setHeroScramble] = useState<string>("R U R' U' F2 D L2 B' U2 R F' D2");
  const cubeState = applyAlgorithm(createSolvedCube(), heroScramble);

  const handleRandomScramble = () => {
    setHeroScramble(generateScramble3x3(18, heroScramble));
  };

  return (
    <div className="space-y-24 pb-20">
      {/* Hero Section */}
      <section className="relative pt-10 lg:pt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Copy */}
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <div className="text-xs font-semibold tracking-wider text-violet-600">
                Nền tảng chuyên biệt Rubik 3x3 · Learn. Practice. Master The Cube.
              </div>
              <h1
                className="font-display font-bold tracking-tight text-slate-900 text-balance leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.75rem)' }}
              >
                MASTER THE CUBE. BREAK YOUR LIMIT.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                Chinh phục Rubik 3x3 từ những bước cơ bản đến kỹ thuật Speedcubing chuyên nghiệp.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  onClick={() => onNavigate('learn')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                >
                  Bắt đầu học ngay
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onNavigate('timer')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-200 bg-white hover:border-violet-300 hover:bg-violet-50/40 text-slate-800 font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                >
                  <Timer className="w-4 h-4 text-violet-600" />
                  Khám phá Timer
                </button>
              </div>

              {/* Quantitative Metrics Adjacent to Value Prop */}
              <div className="grid grid-cols-3 gap-6 pt-6 border-t border-slate-200 max-w-xl">
                <div>
                  <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">3x3x3</div>
                  <div className="text-xs text-slate-500 mt-1">Chuyên sâu duy nhất</div>
                </div>
                <div>
                  <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">CFOP</div>
                  <div className="text-xs text-slate-500 mt-1">Cross · F2L · OLL · PLL</div>
                </div>
                <div>
                  <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">0.01s</div>
                  <div className="text-xs text-slate-500 mt-1">Độ chính xác Timer</div>
                </div>
              </div>
            </div>

            {/* Right Interactive Cube & Flagship Photography */}
            <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
              <div className="relative h-48 sm:h-56 overflow-hidden border-b border-slate-200 bg-slate-100">
                <img
                  src="/src/assets/images/hero_rubik_speedcube_1796464399045.jpg"
                  alt="Khối Rubik 3x3 Speedcube chuyên nghiệp"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-white/50 via-transparent to-transparent" />
              </div>

              <div className="p-6 flex flex-col items-center space-y-4">
                <div className="w-full flex items-center justify-between text-xs text-slate-500">
                  <span>Mô phỏng 3D trực tiếp theo Scramble</span>
                  <button
                    onClick={handleRandomScramble}
                    className="text-violet-600 hover:text-violet-700 font-semibold cursor-pointer"
                  >
                    Xáo trộn mới
                  </button>
                </div>

                <CubeIsometric3D state={cubeState} size={175} />

                <div className="w-full rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-center font-mono text-xs text-slate-700 tracking-wide">
                  {heroScramble}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities Bento Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-2xl space-y-3">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 text-balance">
            Hệ sinh thái luyện tập Rubik 3x3 toàn diện
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Mỗi công cụ được thiết kế bám sát quy chuẩn thi đấu WCA và lộ trình tăng tốc thực chiến từ người mới đến Sub-10.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Card 1: Học Rubik 3x3 & CFOP (span 7) */}
          <div className="md:col-span-7 rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between shadow-xs">
            <div className="p-6 sm:p-8 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-violet-600">01. Trung tâm học tập & CFOP</span>
                <BookOpen className="w-5 h-5 text-slate-400" />
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-semibold text-slate-900">
                Lộ trình 3 cấp độ: Cơ bản, Rút gọn CFOP & Siêu rút gọn
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Từ 9 bài cơ bản nhận biết mặt U/D/L/R/F/B đến bộ công thức Cross, F2L, OLL, PLL và kỹ thuật X-Cross, Lookahead, Finger Tricks kèm mô phỏng xoay từng bước.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  onClick={() => onNavigate('learn')}
                  className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  Vào Trung tâm học
                </button>
                <button
                  onClick={() => onNavigate('algorithms')}
                  className="px-4 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:border-violet-300 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                >
                  Tra cứu F2L / OLL / PLL
                </button>
              </div>
            </div>
            <div className="h-52 border-t border-slate-200 bg-slate-100 overflow-hidden">
              <img
                src="/src/assets/images/lesson_cfop_visual_1796464398969.jpg"
                alt="Sơ đồ kỹ thuật Cross và F2L trên khối Rubik 3x3"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Card 2: Timer & Stats (span 5) */}
          <div className="md:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col justify-between space-y-6 shadow-xs">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-sky-700">02. Rubik Timer & Thống kê</span>
                <BarChart3 className="w-5 h-5 text-slate-400" />
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-semibold text-slate-900">
                Đồng hồ đo chính xác & Tính Ao5, Ao12, Ao50, Ao100
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Hỗ trợ giữ Space trên máy tính hoặc chạm giữ trên điện thoại, đếm ngược Inspection 15 giây có cảnh báo 8s/5s, xử lý +2 và DNF chuẩn WCA cùng biểu đồ tiến bộ và xuất báo cáo PDF.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Phiên mẫu 3x3x3</span>
                <span>UTC+7 Việt Nam</span>
              </div>
              <div className="font-mono text-4xl font-bold text-slate-900 tabular-nums">09.42</div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200 text-xs font-mono">
                <div>
                  <span className="text-slate-500 block">Ao5</span>
                  <span className="text-violet-700 font-semibold">10.18</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Ao12</span>
                  <span className="text-sky-700 font-semibold">10.64</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Best</span>
                  <span className="text-emerald-700 font-semibold">08.71</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => onNavigate('timer')}
              className="w-full py-2.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              Mở Rubik Timer
            </button>
          </div>

          {/* Card 3: Hệ thống thi đấu & Xuất PDF (span 12 split) */}
          <div className="md:col-span-12 rounded-2xl border border-slate-200 bg-white overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-xs">
            <div className="lg:col-span-5 h-60 lg:h-auto bg-slate-100 overflow-hidden border-b lg:border-b-0 lg:border-r border-slate-200">
              <img
                src="/src/assets/images/competition_stage_1796464398296.jpg"
                alt="Không gian tổ chức giải đấu Rubik 3x3 chuyên nghiệp"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-amber-700">03. Hệ thống thi đấu & Phiếu thi A4</span>
                  <Trophy className="w-5 h-5 text-slate-400" />
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-semibold text-slate-900">
                  Tổ chức giải đấu 3x3 & Xuất phiếu thi RUBIK TIMER khổ A4
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Quản lý danh sách thí sinh, nhập kết quả 5 lượt giải, tự động tính Best Single và Average of 5. Xuất PDF khổ A4 với chính xác 5 phiếu mỗi trang, đường cắt rõ ràng và đầy đủ chữ ký thí sinh, giám khảo.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => onNavigate('competition')}
                  className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  Hệ thống thi đấu
                </button>
                <button
                  onClick={() => onNavigate('leaderboard')}
                  className="px-4 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:border-violet-300 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                >
                  Xem bảng xếp hạng
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Membership Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Gói thành viên PHUCRUBIKWEB
            </h2>
            <p className="text-sm text-slate-600">
              Thanh toán minh bạch qua ví VNĐ nội bộ, thời hạn rõ ràng theo giờ Việt Nam (UTC+7).
            </p>
          </div>
          <button
            onClick={() => onNavigate('pricing')}
            className="text-sm font-semibold text-violet-600 hover:text-violet-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            Xem chi tiết quyền lợi <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {plans
            .filter((p) => p.isActive)
            .slice(0, 4)
            .map((plan) => (
              <div
                key={plan.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between space-y-5 hover:border-violet-300 transition-colors shadow-xs"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-semibold text-slate-900">{plan.name}</span>
                    <span>{plan.durationDays} ngày</span>
                  </div>
                  <div className="font-mono text-2xl font-bold text-violet-700 tabular-nums">
                    {formatVnd(plan.priceVnd)}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{plan.subtitle}</p>
                  <ul className="space-y-2 pt-3 border-t border-slate-100">
                    {plan.benefits.slice(0, 4).map((b, i) => (
                      <li key={i} className="text-xs text-slate-700 flex items-start gap-2">
                        <Layers className="w-3.5 h-3.5 text-violet-600 shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  onClick={() => onNavigate('pricing')}
                  className="w-full py-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-violet-600 hover:border-violet-600 hover:text-white text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
                >
                  Chọn gói {plan.name}
                </button>
              </div>
            ))}
        </div>

        {/* Security Assurance strip */}
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 shadow-xs">
          <div className="flex items-center gap-2.5 text-slate-700">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Dữ liệu đồng bộ thời gian thực trên Cloud Firestore · Bảo mật phân quyền nhiều lớp.</span>
          </div>
          <span>Không tự động gia hạn hoặc trừ tiền khi chưa có xác nhận từ bạn.</span>
        </div>
      </section>
    </div>
  );
}
