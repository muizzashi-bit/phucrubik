import React, { useEffect, useMemo, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Lock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Search,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { applyAlgorithm, createSolvedCube, parseMoves } from '../lib/rubikEngine';
import { CubeIsometric3D, CubeNet2D, LastLayerTopView } from '../components/CubeVisuals';
import { AlgorithmData, LearningLessonData } from '../data/curriculum3x3';
import { NavRoute } from './LandingPage';

export function LearnRubikPage({
  onNavigate,
  initialMode = 'lessons',
}: {
  onNavigate: (r: NavRoute) => void;
  initialMode?: 'lessons' | 'algorithms';
}) {
  const {
    firebaseUser,
    effectiveTierLevel,
    lessons,
    algorithms,
    completedLessonIds,
    markLessonCompleted,
  } = useApp();

  const [mode, setMode] = useState<'lessons' | 'algorithms'>(initialMode);
  const [levelTab, setLevelTab] = useState<'BEGINNER' | 'CFOP' | 'ADVANCED'>('BEGINNER');
  const [selectedLessonId, setSelectedLessonId] = useState<string>('');
  const [algCategory, setAlgCategory] = useState<'ALL' | 'CROSS' | 'F2L' | 'OLL' | 'PLL'>('ALL');
  const [algSearch, setAlgSearch] = useState('');
  const [selectedAlg, setSelectedAlg] = useState<AlgorithmData | null>(null);

  // Step-by-step interactive simulator state
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const filteredLessons = useMemo(
    () => lessons.filter((l) => l.level === levelTab && l.isPublished).sort((a, b) => a.orderIndex - b.orderIndex),
    [lessons, levelTab]
  );

  const activeLesson: LearningLessonData | undefined = useMemo(() => {
    return filteredLessons.find((l) => l.id === selectedLessonId) || filteredLessons[0];
  }, [filteredLessons, selectedLessonId]);

  useEffect(() => {
    setStepIndex(0);
    setIsPlaying(false);
  }, [activeLesson?.id, selectedAlg?.id, mode]);

  const activeMoves = useMemo(() => {
    const formula = mode === 'lessons' ? activeLesson?.formula || '' : selectedAlg?.algorithm || '';
    return parseMoves(formula);
  }, [mode, activeLesson, selectedAlg]);

  const activeSetup = useMemo(() => {
    if (mode === 'lessons') return activeLesson?.setupMoves || '';
    return selectedAlg?.setupMoves || '';
  }, [mode, activeLesson, selectedAlg]);

  useEffect(() => {
    if (!isPlaying) return;
    if (stepIndex >= activeMoves.length) {
      setIsPlaying(false);
      return;
    }
    const id = setTimeout(() => {
      setStepIndex((prev) => Math.min(activeMoves.length, prev + 1));
    }, 650);
    return () => clearTimeout(id);
  }, [isPlaying, stepIndex, activeMoves.length]);

  const simulatedCube = useMemo(() => {
    const base = applyAlgorithm(createSolvedCube(), activeSetup);
    if (stepIndex <= 0) return base;
    return applyAlgorithm(base, activeMoves.slice(0, stepIndex).join(' '));
  }, [activeSetup, activeMoves, stepIndex]);

  const filteredAlgorithms = useMemo(() => {
    return algorithms.filter((a) => {
      if (algCategory !== 'ALL' && a.category !== algCategory) return false;
      if (algSearch.trim()) {
        const q = algSearch.toLowerCase();
        return (
          a.code.toLowerCase().includes(q) ||
          a.name.toLowerCase().includes(q) ||
          a.algorithm.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [algorithms, algCategory, algSearch]);

  const lessonLocked = activeLesson ? activeLesson.requiredTier > effectiveTierLevel : false;
  const currentIdx = filteredLessons.findIndex((l) => l.id === activeLesson?.id);

  const tierLabel = (tier: number) => {
    if (tier === 0) return 'Miễn phí';
    if (tier === 1) return 'Gói PRO';
    if (tier === 2) return 'Gói PREMIUM';
    if (tier === 3) return 'Gói SUPER PREMIUM';
    return 'Gói BUSINESS ELITE';
  };

  return (
    <div className="max-w-7xl mx-auto py-10 px-4 sm:px-6 space-y-8">
      {/* Header & Top Switch */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">
            {mode === 'lessons' ? 'Trung tâm học Rubik 3x3' : 'Thư viện công thức CFOP 3x3'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Chuyên sâu duy nhất Rubik 3x3 · Mô phỏng chuyển động từng bước chính xác theo ký hiệu WCA.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-white border border-slate-200 self-start shadow-xs">
          <button
            onClick={() => setMode('lessons')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'lessons' ? 'bg-violet-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Lộ trình 3 cấp độ
          </button>
          <button
            onClick={() => setMode('algorithms')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'algorithms' ? 'bg-violet-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Công thức F2L · OLL · PLL
          </button>
        </div>
      </div>

      {mode === 'lessons' ? (
        <div className="space-y-6">
          {/* 3-Level Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { id: 'BEGINNER' as const, title: 'Cơ bản — Beginner Method', desc: '9 bài học từ cấu tạo đến hoàn thành tầng cuối' },
              { id: 'CFOP' as const, title: 'Rút gọn — Phương pháp CFOP', desc: 'Cross, F2L, OLL, PLL chuẩn thi đấu' },
              { id: 'ADVANCED' as const, title: 'Siêu rút gọn — Speedcubing', desc: 'X-Cross, Lookahead, Multi-slotting, TPS' },
            ].map((lvl) => (
              <button
                key={lvl.id}
                onClick={() => {
                  setLevelTab(lvl.id);
                  setSelectedLessonId('');
                }}
                className={`text-left rounded-xl border p-4 transition-colors cursor-pointer shadow-xs ${
                  levelTab === lvl.id
                    ? 'border-violet-400 bg-violet-50/70'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="font-display text-sm font-bold text-slate-900">{lvl.title}</div>
                <div className="text-xs text-slate-600 mt-1">{lvl.desc}</div>
              </button>
            ))}
          </div>

          {/* Two-Zone Sandbox: Lesson List + Interactive Stage */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Lesson Sidebar */}
            <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-4 space-y-2 max-h-[680px] overflow-y-auto shadow-xs">
              <div className="px-2 pb-2 text-xs font-semibold text-slate-500 border-b border-slate-200">
                Danh sách bài học ({filteredLessons.length})
              </div>
              {filteredLessons.map((lesson) => {
                const locked = lesson.requiredTier > effectiveTierLevel;
                const done = completedLessonIds.includes(lesson.id);
                const active = activeLesson?.id === lesson.id;
                return (
                  <button
                    key={lesson.id}
                    onClick={() => setSelectedLessonId(lesson.id)}
                    className={`w-full text-left rounded-xl p-3 border transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                      active
                        ? 'border-violet-300 bg-violet-50'
                        : 'border-transparent hover:bg-slate-50'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">{lesson.title}</div>
                      <div className="text-[11px] text-slate-500">
                        {lesson.category} · {tierLabel(lesson.requiredTier)}
                      </div>
                    </div>
                    {locked ? (
                      <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    ) : done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : null}
                  </button>
                );
              })}
            </div>

            {/* Active Lesson Content + Step-by-Step 3D/2D Cube Simulator */}
            <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
              {activeLesson ? (
                lessonLocked ? (
                  <div className="py-12 text-center space-y-4">
                    <Lock className="w-10 h-10 text-amber-600 mx-auto" />
                    <h2 className="font-display text-2xl font-bold text-slate-900">{activeLesson.title}</h2>
                    <p className="text-sm text-slate-600 max-w-md mx-auto">
                      Bài học này thuộc quyền lợi <strong className="text-violet-700">{tierLabel(activeLesson.requiredTier)}</strong>. Nâng cấp tài khoản để mở khóa toàn bộ bài giảng và mô phỏng tương tác.
                    </p>
                    <button
                      onClick={() => onNavigate('pricing')}
                      className="px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-xs font-semibold text-white cursor-pointer"
                    >
                      Xem bảng giá gói thành viên
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                      <div className="space-y-1">
                        <div className="text-xs text-violet-600 font-semibold">
                          {activeLesson.level} · {activeLesson.category}
                        </div>
                        <h2 className="font-display text-2xl font-bold text-slate-900">{activeLesson.title}</h2>
                        <p className="text-xs text-slate-500">{activeLesson.summary}</p>
                      </div>
                      {firebaseUser && (
                        <button
                          onClick={() =>
                            void markLessonCompleted(activeLesson.id, !completedLessonIds.includes(activeLesson.id))
                          }
                          className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border cursor-pointer shrink-0 ${
                            completedLessonIds.includes(activeLesson.id)
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-violet-300'
                          }`}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          {completedLessonIds.includes(activeLesson.id) ? 'Đã hoàn thành' : 'Đánh dấu hoàn thành'}
                        </button>
                      )}
                    </div>

                    {/* Interactive Stage + Controls */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center rounded-xl border border-slate-200 bg-slate-50 p-5">
                      <div className="md:col-span-5 flex flex-col items-center">
                        <CubeIsometric3D state={simulatedCube} size={185} />
                        <span className="text-[11px] text-slate-500 mt-1">
                          Bước {stepIndex} / {activeMoves.length}
                        </span>
                      </div>
                      <div className="md:col-span-7 space-y-4">
                        <div className="flex justify-center">
                          <CubeNet2D state={simulatedCube} cellSize={12} />
                        </div>

                        {/* Interactive Formula Strip */}
                        <div className="rounded-lg border border-slate-200 bg-white p-3">
                          <div className="text-[11px] text-slate-500 mb-2">Công thức minh họa từng bước:</div>
                          <div className="flex flex-wrap gap-1.5 font-mono text-sm">
                            {activeMoves.map((mv, idx) => (
                              <button
                                key={idx}
                                onClick={() => {
                                  setIsPlaying(false);
                                  setStepIndex(idx + 1);
                                }}
                                className={`px-2 py-1 rounded transition-colors cursor-pointer ${
                                  idx < stepIndex
                                    ? 'bg-violet-100 text-violet-900 border border-violet-300'
                                    : idx === stepIndex
                                    ? 'bg-sky-100 text-sky-900 border border-sky-300'
                                    : 'bg-slate-50 text-slate-700 border border-slate-200'
                                }`}
                              >
                                {mv}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Playback Controls */}
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            onClick={() => {
                              setIsPlaying(false);
                              setStepIndex(0);
                            }}
                            className="p-2 rounded-lg border border-slate-200 bg-white hover:border-slate-300 text-slate-700 cursor-pointer"
                            title="Đặt lại bước 0"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setIsPlaying(false);
                              setStepIndex((s) => Math.max(0, s - 1));
                            }}
                            className="p-2 rounded-lg border border-slate-200 bg-white hover:border-slate-300 text-slate-700 cursor-pointer"
                            title="Lùi 1 bước"
                          >
                            <SkipBack className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (stepIndex >= activeMoves.length) setStepIndex(0);
                              setIsPlaying((p) => !p);
                            }}
                            className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                            {isPlaying ? 'Tạm dừng' : 'Chạy mô phỏng'}
                          </button>
                          <button
                            onClick={() => {
                              setIsPlaying(false);
                              setStepIndex((s) => Math.min(activeMoves.length, s + 1));
                            }}
                            className="p-2 rounded-lg border border-slate-200 bg-white hover:border-slate-300 text-slate-700 cursor-pointer"
                            title="Tiến 1 bước"
                          >
                            <SkipForward className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Explanation */}
                    <div className="space-y-3">
                      <h3 className="font-display text-base font-semibold text-slate-900">Giải thích chi tiết</h3>
                      <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                        {activeLesson.explanation}
                      </p>
                      {activeLesson.imageUrl && (
                        <img
                          src={activeLesson.imageUrl}
                          alt={activeLesson.title}
                          referrerPolicy="no-referrer"
                          className="rounded-xl border border-slate-200 max-h-64 object-cover"
                        />
                      )}
                    </div>

                    {/* Prev / Next Navigation */}
                    <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                      <button
                        disabled={currentIdx <= 0}
                        onClick={() => setSelectedLessonId(filteredLessons[currentIdx - 1]?.id || '')}
                        className="px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 disabled:opacity-40 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        Bài trước
                      </button>
                      <button
                        disabled={currentIdx < 0 || currentIdx >= filteredLessons.length - 1}
                        onClick={() => setSelectedLessonId(filteredLessons[currentIdx + 1]?.id || '')}
                        className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        Bài tiếp theo
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </>
                )
              ) : (
                <div className="py-12 text-center text-sm text-slate-500">Chưa có bài học trong cấp độ này.</div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* CFOP Algorithm Explorer */
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-white border border-slate-200 shadow-xs">
              {(['ALL', 'CROSS', 'F2L', 'OLL', 'PLL'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setAlgCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    algCategory === cat ? 'bg-violet-600 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat === 'ALL' ? 'Tất cả' : cat}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={algSearch}
                onChange={(e) => setAlgSearch(e.target.value)}
                placeholder="Tìm mã hoặc công thức (VD: T-Perm, Sune)..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-violet-500 shadow-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredAlgorithms.map((alg) => {
              const locked = alg.requiredTier > effectiveTierLevel;
              const diagramState = applyAlgorithm(createSolvedCube(), alg.setupMoves || '');
              return (
                <div
                  key={alg.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between space-y-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold text-violet-600">
                        {alg.category} · {alg.groupName}
                      </div>
                      <h3 className="font-display text-base font-bold text-slate-900">
                        {alg.code} — {alg.name}
                      </h3>
                    </div>
                    {alg.category === 'OLL' || alg.category === 'PLL' ? (
                      <LastLayerTopView state={diagramState} size={84} />
                    ) : (
                      <CubeIsometric3D state={diagramState} size={84} />
                    )}
                  </div>

                  {locked ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex items-center justify-between gap-2 text-xs">
                      <span className="text-amber-900 inline-flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-amber-600" />
                        Yêu cầu {tierLabel(alg.requiredTier)}
                      </span>
                      <button
                        onClick={() => onNavigate('pricing')}
                        className="text-violet-700 hover:text-violet-900 font-semibold cursor-pointer"
                      >
                        Mở khóa
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 font-mono text-xs text-sky-700 font-medium">
                        {alg.algorithm}
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{alg.recognitionTip}</p>
                      <button
                        onClick={() => setSelectedAlg(alg)}
                        className="w-full py-2 rounded-lg border border-slate-200 bg-slate-50 hover:border-violet-300 hover:bg-violet-50/40 text-xs font-semibold text-slate-800 cursor-pointer"
                      >
                        Mô phỏng từng bước
                      </button>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          {/* Interactive Algorithm Modal */}
          {selectedAlg && (
            <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="max-w-xl w-full rounded-2xl border border-slate-200 bg-white p-6 space-y-5 shadow-xl">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xs text-violet-600 font-semibold">{selectedAlg.category} · {selectedAlg.groupName}</div>
                    <h3 className="font-display text-xl font-bold text-slate-900">
                      {selectedAlg.code} — {selectedAlg.name}
                    </h3>
                  </div>
                  <button
                    onClick={() => setSelectedAlg(null)}
                    className="text-xs text-slate-500 hover:text-slate-900 px-2 py-1 cursor-pointer"
                  >
                    Đóng
                  </button>
                </div>

                <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-4">
                  <CubeIsometric3D state={simulatedCube} size={190} />
                  <div className="flex flex-wrap justify-center gap-1.5 font-mono text-sm">
                    {activeMoves.map((mv, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          setIsPlaying(false);
                          setStepIndex(i + 1);
                        }}
                        className={`px-2 py-1 rounded cursor-pointer ${
                          i < stepIndex
                            ? 'bg-violet-100 text-violet-900 border border-violet-300'
                            : 'bg-white text-slate-700 border border-slate-200'
                        }`}
                      >
                        {mv}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setIsPlaying(false);
                        setStepIndex(0);
                      }}
                      className="p-2 rounded-lg border border-slate-200 bg-white text-slate-700 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        if (stepIndex >= activeMoves.length) setStepIndex(0);
                        setIsPlaying((p) => !p);
                      }}
                      className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      {isPlaying ? 'Tạm dừng' : 'Phát mô phỏng'}
                    </button>
                    <button
                      onClick={() => {
                        setIsPlaying(false);
                        setStepIndex((s) => Math.min(activeMoves.length, s + 1));
                      }}
                      className="p-2 rounded-lg border border-slate-200 bg-white text-slate-700 cursor-pointer"
                    >
                      <SkipForward className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-600">{selectedAlg.recognitionTip}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
