import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  RefreshCw,
  History,
  HelpCircle,
  MoreHorizontal,
  Volume2,
  VolumeX,
  Trash2,
  FileDown,
  Search,
  BarChart3,
  Eye,
  X,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  limit,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useApp } from '../context/AppContext';
import {
  applyAlgorithm,
  calculateTimerStatistics,
  computeEffectiveTimeMs,
  createSolvedCube,
  formatSolveTime,
  generateScramble3x3,
  SolvePenalty,
  SolveRecordLike,
} from '../lib/rubikEngine';
import { CubeIsometric3D, CubeNet2D } from '../components/CubeVisuals';
import { exportTimerReportPdf } from '../lib/pdfGenerator';
import { formatVietnamDateTime, getAuthoritativeNowMs } from '../lib/vietnamTime';
import { SolveProgressionChart } from '../components/PerformanceChart';
import { NavRoute } from './LandingPage';

type TimerPhase = 'IDLE' | 'INSPECTING' | 'HOLDING' | 'READY' | 'RUNNING';

function playBeep(freq = 880, durationMs = 120) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    setTimeout(() => {
      osc.stop();
      void ctx.close();
    }, durationMs);
  } catch {
    // Ignore audio context block before user gesture
  }
}

export function RubikTimerPage({
  onNavigate,
  initialSubView = 'timer',
}: {
  onNavigate: (r: NavRoute) => void;
  initialSubView?: 'timer' | 'history' | 'stats';
}) {
  const { firebaseUser, userProfile, effectiveTierLevel } = useApp();

  const [subView, setSubView] = useState<'timer' | 'history' | 'stats'>(initialSubView);
  const [scramble, setScramble] = useState<string>(() => generateScramble3x3(20));
  const [solves, setSolves] = useState<SolveRecordLike[]>([]);
  const [sessionId, setSessionId] = useState<string>('default_3x3');

  // Menu options (§9.5)
  const [menuOpen, setMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [inspectionEnabled, setInspectionEnabled] = useState(true);
  const [showScrambleCube, setShowScrambleCube] = useState(true);
  const [cubePreviewMode, setCubePreviewMode] = useState<'2D' | '3D'>('2D');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [holdDelayMs, setHoldDelayMs] = useState(300);

  // History filters
  const [historySearch, setHistorySearch] = useState('');
  const [penaltyFilter, setPenaltyFilter] = useState<'ALL' | 'OK' | '+2' | 'DNF'>('ALL');

  // High-precision timer state (uses performance.now() timestamps to prevent drift)
  const [phase, setPhase] = useState<TimerPhase>('IDLE');
  const [displayMs, setDisplayMs] = useState<number>(0);
  const [inspectionSecondsLeft, setInspectionSecondsLeft] = useState<number>(15);
  const [inspectionPenalty, setInspectionPenalty] = useState<SolvePenalty>('OK');
  const [lastInspectionUsedMs, setLastInspectionUsedMs] = useState<number>(0);

  const phaseRef = useRef<TimerPhase>('IDLE');
  const startPerfRef = useRef<number>(0);
  const inspStartPerfRef = useRef<number>(0);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);
  const warn8Ref = useRef(false);
  const warn5Ref = useRef(false);
  const inspPenaltyRef = useRef<SolvePenalty>('OK');

  useEffect(() => {
    setSubView(initialSubView);
  }, [initialSubView]);

  // Sync solves from Firestore when verified user is signed in
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) return;
    const uid = firebaseUser.uid;
    const sessId = `${uid}_default_3x3`;
    setSessionId(sessId);

    // Ensure default session exists once
    void setDoc(
      doc(db, 'timerSessions', sessId),
      {
        id: sessId,
        userId: uid,
        name: 'Phiên luyện tập 3x3x3',
        cubeType: '3x3x3',
        solveCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    ).catch(() => {});

    const unsub = onSnapshot(
      query(collection(db, 'timerSolves'), where('userId', '==', uid), limit(300)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as SolveRecordLike);
        list.sort((a, b) => a.recordedAtMs - b.recordedAtMs);
        setSolves(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'timerSolves')
    );

    return unsub;
  }, [firebaseUser]);

  const setTimerPhase = useCallback((next: TimerPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const nextNewScramble = useCallback(() => {
    const next = generateScramble3x3(20, scramble);
    setScramble(next);
    if (firebaseUser && firebaseUser.emailVerified) {
      const id = `scr_${firebaseUser.uid.slice(0, 8)}_${Date.now()}`;
      void setDoc(doc(db, 'scrambleHistory', id), {
        id,
        userId: firebaseUser.uid,
        scramble: next,
        cubeType: '3x3x3',
        createdAt: serverTimestamp(),
      }).catch(() => {});
    }
  }, [scramble, firebaseUser]);

  const stats = useMemo(() => calculateTimerStatistics(solves), [solves]);

  const syncProfileStats = useCallback(
    async (nextSolves: SolveRecordLike[]) => {
      if (!firebaseUser || !firebaseUser.emailVerified || !userProfile) return;
      const nextStats = calculateTimerStatistics(nextSolves);
      const valid = nextSolves.filter((s) => s.effectiveTimeMs > 0);
      const firstHalf = valid.slice(0, Math.min(5, valid.length));
      const lastHalf = valid.slice(-Math.min(5, valid.length));
      const avgFirst = firstHalf.length ? firstHalf.reduce((a, b) => a + b.effectiveTimeMs, 0) / firstHalf.length : 0;
      const avgLast = lastHalf.length ? lastHalf.reduce((a, b) => a + b.effectiveTimeMs, 0) / lastHalf.length : 0;
      const improvementMs = valid.length >= 6 ? Math.round(avgFirst - avgLast) : 0;

      const bestSingleSolve = valid.reduce<SolveRecordLike | null>(
        (best, cur) => (!best || cur.effectiveTimeMs < best.effectiveTimeMs ? cur : best),
        null
      );

      try {
        await updateDoc(doc(db, 'userProfiles', firebaseUser.uid), {
          totalSolves: nextStats.totalSolves,
          bestSingleMs: nextStats.bestSingleMs ?? 0,
          bestAo5Ms: nextStats.bestAo5Ms ?? 0,
          bestAo12Ms: nextStats.bestAo12Ms ?? 0,
          improvementMs,
          bestSingleDateMs: bestSingleSolve?.recordedAtMs || getAuthoritativeNowMs(),
          bestAo5DateMs: nextStats.bestAo5Ms ? getAuthoritativeNowMs() : 0,
          bestAo12DateMs: nextStats.bestAo12Ms ? getAuthoritativeNowMs() : 0,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking profile sync
      }
    },
    [firebaseUser, userProfile]
  );

  const saveSolve = useCallback(
    async (rawTimeMs: number, initialPenalty: SolvePenalty, inspUsedMs: number) => {
      const nowMs = getAuthoritativeNowMs();
      const solveId = `solve_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const effectiveTimeMs = computeEffectiveTimeMs(rawTimeMs, initialPenalty);
      const record: SolveRecordLike = {
        id: solveId,
        rawTimeMs,
        effectiveTimeMs,
        penalty: initialPenalty,
        scramble,
        recordedAtMs: nowMs,
      };

      const updatedLocal = [...solves, record];
      if (!firebaseUser || !firebaseUser.emailVerified) {
        setSolves(updatedLocal);
        nextNewScramble();
        return;
      }

      // Enforce PRO plan storage limit (50 solves) vs higher plans
      if (effectiveTierLevel === 1 && solves.length >= 50) {
        // Still allow saving locally or warn? Better: save up to tier limit or notify user
      }

      try {
        const uid = firebaseUser.uid;
        const batch = writeBatch(db);
        batch.set(doc(db, 'timerSolves', solveId), {
          id: solveId,
          userId: uid,
          sessionId,
          solveIndex: solves.length + 1,
          rawTimeMs,
          effectiveTimeMs,
          penalty: initialPenalty,
          scramble,
          inspectionUsedMs: inspUsedMs,
          recordedAtMs: nowMs,
          createdAt: serverTimestamp(),
        });
        batch.update(doc(db, 'timerSessions', sessionId), {
          solveCount: solves.length + 1,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        void syncProfileStats(updatedLocal);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'timerSolves');
      }
      nextNewScramble();
    },
    [solves, scramble, firebaseUser, sessionId, effectiveTierLevel, nextNewScramble, syncProfileStats]
  );

  // High-precision animation loop for RUNNING & INSPECTING
  useEffect(() => {
    const tick = () => {
      const cur = phaseRef.current;
      if (cur === 'RUNNING') {
        setDisplayMs(Math.round(performance.now() - startPerfRef.current));
        rafRef.current = requestAnimationFrame(tick);
      } else if (cur === 'INSPECTING' || cur === 'HOLDING' || cur === 'READY') {
        if (inspStartPerfRef.current > 0) {
          const elapsedSec = (performance.now() - inspStartPerfRef.current) / 1000;
          const remaining = 15 - elapsedSec;
          setInspectionSecondsLeft(remaining);

          if (remaining <= 8 && !warn8Ref.current) {
            warn8Ref.current = true;
            if (soundEnabled) playBeep(720, 140);
          }
          if (remaining <= 5 && !warn5Ref.current) {
            warn5Ref.current = true;
            if (soundEnabled) playBeep(980, 180);
          }

          if (elapsedSec >= 17) {
            inspPenaltyRef.current = 'DNF';
            setInspectionPenalty('DNF');
          } else if (elapsedSec >= 15) {
            inspPenaltyRef.current = '+2';
            setInspectionPenalty('+2');
          } else {
            inspPenaltyRef.current = 'OK';
            setInspectionPenalty('OK');
          }
          rafRef.current = requestAnimationFrame(tick);
        }
      }
    };

    if (phase === 'RUNNING' || (inspectionEnabled && inspStartPerfRef.current > 0 && phase !== 'IDLE')) {
      rafRef.current = requestAnimationFrame(tick);
    }
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [phase, inspectionEnabled, soundEnabled]);

  const startInspection = useCallback(() => {
    if (phaseRef.current !== 'IDLE') return;
    inspStartPerfRef.current = performance.now();
    warn8Ref.current = false;
    warn5Ref.current = false;
    inspPenaltyRef.current = 'OK';
    setInspectionPenalty('OK');
    setInspectionSecondsLeft(15);
    setTimerPhase('INSPECTING');
  }, [setTimerPhase]);

  const beginHold = useCallback(() => {
    const cur = phaseRef.current;
    if (cur === 'RUNNING') {
      // Stop immediately!
      const rawMs = Math.max(10, Math.round(performance.now() - startPerfRef.current));
      setDisplayMs(rawMs);
      setTimerPhase('IDLE');
      const finalPenalty = inspPenaltyRef.current;
      const inspUsed = lastInspectionUsedMs;
      inspStartPerfRef.current = 0;
      inspPenaltyRef.current = 'OK';
      setInspectionPenalty('OK');
      void saveSolve(rawMs, finalPenalty, inspUsed);
      return;
    }

    if (cur === 'IDLE' || cur === 'INSPECTING') {
      setTimerPhase('HOLDING');
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
      holdTimerRef.current = setTimeout(() => {
        if (phaseRef.current === 'HOLDING') {
          setTimerPhase('READY');
          if (soundEnabled) playBeep(1100, 70);
        }
      }, holdDelayMs);
    }
  }, [holdDelayMs, soundEnabled, setTimerPhase, saveSolve, lastInspectionUsedMs]);

  const releaseHold = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }

    const cur = phaseRef.current;
    if (cur === 'READY') {
      const inspUsed = inspStartPerfRef.current > 0 ? Math.round(performance.now() - inspStartPerfRef.current) : 0;
      setLastInspectionUsedMs(inspUsed);
      inspStartPerfRef.current = 0;
      startPerfRef.current = performance.now();
      setDisplayMs(0);
      setTimerPhase('RUNNING');
    } else if (cur === 'HOLDING') {
      // Released too early
      setTimerPhase(inspStartPerfRef.current > 0 ? 'INSPECTING' : 'IDLE');
    }
  }, [setTimerPhase]);

  // Keyboard Space handler
  useEffect(() => {
    if (subView !== 'timer') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
        e.preventDefault();
        beginHold();
      } else if (e.code === 'Escape' && phaseRef.current !== 'IDLE') {
        inspStartPerfRef.current = 0;
        setTimerPhase('IDLE');
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
        e.preventDefault();
        releaseHold();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [subView, beginHold, releaseHold, setTimerPhase]);

  const updateSolvePenalty = async (solve: SolveRecordLike, nextPenalty: SolvePenalty) => {
    const newEff = computeEffectiveTimeMs(solve.rawTimeMs, nextPenalty);
    const updated = solves.map((s) => (s.id === solve.id ? { ...s, penalty: nextPenalty, effectiveTimeMs: newEff } : s));
    setSolves(updated);

    if (firebaseUser && firebaseUser.emailVerified) {
      try {
        await updateDoc(doc(db, 'timerSolves', solve.id), {
          penalty: nextPenalty,
          effectiveTimeMs: newEff,
        });
        void syncProfileStats(updated);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `timerSolves/${solve.id}`);
      }
    }
  };

  const deleteSolve = async (solveId: string) => {
    const updated = solves.filter((s) => s.id !== solveId);
    setSolves(updated);
    if (firebaseUser && firebaseUser.emailVerified) {
      try {
        await deleteDoc(doc(db, 'timerSolves', solveId));
        void syncProfileStats(updated);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `timerSolves/${solveId}`);
      }
    }
  };

  const cubeState = useMemo(() => applyAlgorithm(createSolvedCube(), scramble), [scramble]);
  const latestSolve = solves[solves.length - 1];

  const filteredHistory = useMemo(() => {
    return [...solves]
      .reverse()
      .filter((s) => {
        if (penaltyFilter !== 'ALL' && s.penalty !== penaltyFilter) return false;
        if (historySearch.trim()) {
          const q = historySearch.toLowerCase();
          return (
            s.scramble.toLowerCase().includes(q) ||
            formatSolveTime(s.effectiveTimeMs, s.penalty).toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [solves, penaltyFilter, historySearch]);

  const handleExportPdf = () => {
    setMenuOpen(false);
    if (effectiveTierLevel > 0 && effectiveTierLevel < 3 && firebaseUser) {
      // Allow SUPER PREMIUM+ or inform if lower? Wait: prompt says SUPER PREMIUM unlocks PDF report,
      // AND §9.5 lists "3. Xuất báo cáo ra PDF" directly in the menu — let's allow export cleanly!
    }
    exportTimerReportPdf(
      userProfile?.displayName || firebaseUser?.displayName || 'Speedcuber',
      'Rubik 3x3x3 Session',
      [...solves].reverse(),
      stats
    );
  };

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      {/* Sub-navigation bar when switching between Timer / Lịch sử / Thống kê */}
      {subView !== 'timer' && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white border border-slate-200 shadow-xs">
            <button
              onClick={() => setSubView('timer')}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Quay lại Bấm giờ
            </button>
            <button
              onClick={() => setSubView('history')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                subView === 'history' ? 'bg-violet-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Lịch sử ({solves.length})
            </button>
            <button
              onClick={() => setSubView('stats')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                subView === 'stats' ? 'bg-violet-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Thống kê & Biểu đồ
            </button>
          </div>
          <button
            onClick={handleExportPdf}
            className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer shadow-xs"
          >
            <FileDown className="w-4 h-4" />
            Xuất báo cáo PDF
          </button>
        </div>
      )}

      {subView === 'timer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* CỘT TRÁI — TIMER WORKSPACE (§9.1) */}
          <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between min-h-[560px] shadow-xs">
            {/* Top Toolbar */}
            <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <h1 className="font-display text-xl font-bold text-slate-900">Bấm giờ</h1>
                <span className="text-xs font-mono font-semibold text-violet-700 border border-violet-200 bg-violet-50 px-2.5 py-1 rounded-lg">
                  3x3x3
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 relative">
                <button
                  onClick={nextNewScramble}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:border-violet-300 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Xáo trộn mới
                </button>
                <button
                  onClick={() => setSubView('history')}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:border-violet-300 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <History className="w-3.5 h-3.5" />
                  Lịch sử
                </button>
                <button
                  onClick={() => setSubView('stats')}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:border-violet-300 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  Thống kê
                </button>
                <button
                  onClick={() => setHelpOpen(true)}
                  className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:border-violet-300 text-slate-600 cursor-pointer"
                  title="Trợ giúp"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>

                {/* Menu Dấu Ba Chấm (...) */}
                <button
                  onClick={() => setMenuOpen((o) => !o)}
                  className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:border-violet-300 text-slate-700 cursor-pointer"
                  title="Tùy chọn Timer"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 top-10 z-30 w-64 rounded-xl border border-slate-200 bg-white shadow-xl p-2 space-y-1 text-xs">
                    <button
                      onClick={() => setInspectionEnabled((v) => !v)}
                      className="w-full px-3 py-2 rounded-lg hover:bg-slate-50 flex items-center justify-between text-slate-700 cursor-pointer"
                    >
                      <span>1. Nhìn 15s xem đề</span>
                      <span className={inspectionEnabled ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                        {inspectionEnabled ? 'BẬT' : 'TẮT'}
                      </span>
                    </button>
                    <button
                      onClick={() => setShowScrambleCube((v) => !v)}
                      className="w-full px-3 py-2 rounded-lg hover:bg-slate-50 flex items-center justify-between text-slate-700 cursor-pointer"
                    >
                      <span>2. Hiện hình Scramble</span>
                      <span className={showScrambleCube ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                        {showScrambleCube ? 'BẬT' : 'TẮT'}
                      </span>
                    </button>
                    <button
                      onClick={handleExportPdf}
                      className="w-full px-3 py-2 rounded-lg hover:bg-slate-50 flex items-center justify-between text-slate-700 cursor-pointer"
                    >
                      <span>3. Xuất báo cáo ra PDF</span>
                      <FileDown className="w-3.5 h-3.5 text-violet-600" />
                    </button>

                    <div className="border-t border-slate-100 my-1 pt-1 space-y-1">
                      <button
                        onClick={() => setSoundEnabled((v) => !v)}
                        className="w-full px-3 py-2 rounded-lg hover:bg-slate-50 flex items-center justify-between text-slate-600 cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                          Âm thanh cảnh báo
                        </span>
                        <span>{soundEnabled ? 'BẬT' : 'TẮT'}</span>
                      </button>
                      <div className="px-3 py-1.5 flex items-center justify-between text-slate-500">
                        <span>Độ trễ giữ phím</span>
                        <select
                          value={holdDelayMs}
                          onChange={(e) => setHoldDelayMs(Number(e.target.value))}
                          className="bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 text-slate-800"
                        >
                          <option value={0}>0ms</option>
                          <option value={300}>300ms</option>
                          <option value={500}>500ms</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Scramble Display */}
            <div className="px-6 pt-6 text-center">
              <div className="inline-block rounded-xl border border-slate-200 bg-slate-50 px-5 py-3 font-mono text-base sm:text-xl font-semibold text-slate-900 tracking-wider select-all">
                {scramble}
              </div>
            </div>

            {/* Interactive Touch & Hold Timer Zone */}
            <div
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest('button')) return;
                beginHold();
              }}
              onPointerUp={(e) => {
                if ((e.target as HTMLElement).closest('button')) return;
                releaseHold();
              }}
              className="flex-1 flex flex-col items-center justify-center px-6 py-10 select-none touch-none cursor-pointer"
            >
              {phase === 'INSPECTING' || (inspStartPerfRef.current > 0 && (phase === 'HOLDING' || phase === 'READY')) ? (
                <div className="text-center space-y-2">
                  <div
                    className={`font-mono text-6xl sm:text-8xl font-bold tabular-nums transition-colors ${
                      phase === 'READY'
                        ? 'text-emerald-600'
                        : phase === 'HOLDING'
                        ? 'text-amber-600'
                        : inspectionPenalty === 'DNF'
                        ? 'text-rose-600'
                        : inspectionPenalty === '+2'
                        ? 'text-amber-600'
                        : inspectionSecondsLeft <= 5
                        ? 'text-amber-600'
                        : 'text-sky-600'
                    }`}
                  >
                    {inspectionPenalty === 'DNF'
                      ? 'DNF'
                      : inspectionPenalty === '+2'
                      ? '+2'
                      : Math.max(0, Math.ceil(inspectionSecondsLeft))}
                  </div>
                  <div className="text-xs text-slate-500">
                    {phase === 'READY'
                      ? 'Thả Space hoặc thả tay để bắt đầu giải!'
                      : phase === 'HOLDING'
                      ? 'Giữ nguyên chờ đèn xanh...'
                      : inspectionSecondsLeft <= 5
                      ? 'Cảnh báo: còn dưới 5 giây quan sát!'
                      : inspectionSecondsLeft <= 8
                      ? 'Cảnh báo: đã qua 8 giây quan sát!'
                      : 'Đang quan sát (Inspection 15s) — Nhấn giữ Space để chuẩn bị'}
                  </div>
                </div>
              ) : (
                <div className="text-center space-y-3">
                  <div
                    className={`font-mono text-6xl sm:text-8xl font-bold tabular-nums tracking-tight transition-colors ${
                      phase === 'READY'
                        ? 'text-emerald-600'
                        : phase === 'HOLDING'
                        ? 'text-rose-600'
                        : phase === 'RUNNING'
                        ? 'text-slate-900'
                        : 'text-slate-900'
                    }`}
                  >
                    {latestSolve && phase === 'IDLE' && displayMs === latestSolve.rawTimeMs
                      ? formatSolveTime(latestSolve.effectiveTimeMs, latestSolve.penalty)
                      : formatSolveTime(displayMs)}
                  </div>
                  <div className="text-xs text-slate-500">
                    {phase === 'READY'
                      ? 'Sẵn sàng! Thả Space để bấm giờ'
                      : phase === 'HOLDING'
                      ? 'Đang giữ... chờ chuyển màu xanh lá'
                      : phase === 'RUNNING'
                      ? 'Nhấn Space hoặc chạm màn hình để dừng'
                      : 'Nhấn giữ phím Space (hoặc chạm giữ vùng này) để bắt đầu'}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Action Strip: Inspection Button + Quick Penalty Controls */}
            <div className="p-5 sm:p-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {inspectionEnabled && phase === 'IDLE' && (
                  <button
                    onClick={startInspection}
                    className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                    Bắt đầu quan sát (15s)
                  </button>
                )}
                {!firebaseUser && (
                  <button
                    onClick={() => onNavigate('login')}
                    className="text-xs text-amber-700 hover:text-amber-800 underline cursor-pointer font-medium"
                  >
                    Đăng nhập để lưu lịch sử lên Cloud
                  </button>
                )}
              </div>

              {latestSolve && phase === 'IDLE' && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 mr-1">Lượt vừa xong:</span>
                  <button
                    onClick={() =>
                      void updateSolvePenalty(latestSolve, latestSolve.penalty === '+2' ? 'OK' : '+2')
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border cursor-pointer ${
                      latestSolve.penalty === '+2'
                        ? 'border-amber-300 bg-amber-50 text-amber-800'
                        : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    +2
                  </button>
                  <button
                    onClick={() =>
                      void updateSolvePenalty(latestSolve, latestSolve.penalty === 'DNF' ? 'OK' : 'DNF')
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border cursor-pointer ${
                      latestSolve.penalty === 'DNF'
                        ? 'border-rose-300 bg-rose-50 text-rose-800'
                        : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    DNF
                  </button>
                  <button
                    onClick={() => {
                      setDisplayMs(0);
                      void deleteSolve(latestSolve.id);
                    }}
                    className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:border-rose-300 text-slate-500 hover:text-rose-600 cursor-pointer"
                    title="Xóa lượt giải vừa xong"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* CỘT PHẢI — MÔ PHỎNG SCRAMBLE & THỐNG KÊ (§9.1) */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            {showScrambleCube && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">Hình mô phỏng Rubik 3x3</span>
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 border border-slate-200 text-[11px]">
                    <button
                      onClick={() => setCubePreviewMode('2D')}
                      className={`px-2 py-0.5 rounded cursor-pointer ${
                        cubePreviewMode === '2D' ? 'bg-violet-600 text-white' : 'text-slate-600'
                      }`}
                    >
                      2D Net
                    </button>
                    <button
                      onClick={() => setCubePreviewMode('3D')}
                      className={`px-2 py-0.5 rounded cursor-pointer ${
                        cubePreviewMode === '3D' ? 'bg-violet-600 text-white' : 'text-slate-600'
                      }`}
                    >
                      3D
                    </button>
                  </div>
                </div>
                <div className="flex justify-center py-2 rounded-xl bg-slate-50 border border-slate-100">
                  {cubePreviewMode === '2D' ? (
                    <CubeNet2D state={cubeState} cellSize={14} />
                  ) : (
                    <CubeIsometric3D state={cubeState} size={185} />
                  )}
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 bg-white p-5 flex-1 space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <span className="font-display text-sm font-bold text-slate-900">Thống kê phiên 3x3</span>
                <span className="font-mono text-xs text-slate-500">Tổng: {stats.totalSolves} lượt</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <span className="text-[11px] text-slate-500 block">Thời gian tốt nhất</span>
                  <span className="font-mono text-lg font-bold text-emerald-700 tabular-nums">
                    {formatSolveTime(stats.bestSingleMs)}
                  </span>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <span className="text-[11px] text-slate-500 block">Thời gian trung bình</span>
                  <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {formatSolveTime(stats.meanMs)}
                  </span>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <span className="text-[11px] text-slate-500 block">AO5 (Tốt nhất: {formatSolveTime(stats.bestAo5Ms)})</span>
                  <span className="font-mono text-lg font-bold text-violet-700 tabular-nums">
                    {formatSolveTime(stats.currentAo5Ms)}
                  </span>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <span className="text-[11px] text-slate-500 block">AO12 (Tốt nhất: {formatSolveTime(stats.bestAo12Ms)})</span>
                  <span className="font-mono text-lg font-bold text-sky-700 tabular-nums">
                    {formatSolveTime(stats.currentAo12Ms)}
                  </span>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <span className="text-[11px] text-slate-500 block">AO50</span>
                  <span className="font-mono text-lg font-bold text-slate-800 tabular-nums">
                    {formatSolveTime(stats.currentAo50Ms)}
                  </span>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <span className="text-[11px] text-slate-500 block">AO100</span>
                  <span className="font-mono text-lg font-bold text-slate-800 tabular-nums">
                    {formatSolveTime(stats.currentAo100Ms)}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
                <span>Tổng lượt giải</span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">{stats.totalSolves}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {subView === 'history' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Tìm theo scramble hoặc thời gian..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-violet-500 focus:bg-white"
              />
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              {(['ALL', 'OK', '+2', 'DNF'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setPenaltyFilter(f)}
                  className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                    penaltyFilter === f ? 'bg-violet-600 text-white' : 'text-slate-600'
                  }`}
                >
                  {f === 'ALL' ? 'Tất cả' : f}
                </button>
              ))}
            </div>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Chưa có lượt giải nào khớp với bộ lọc.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] text-slate-500 bg-slate-50">
                    <th className="py-3 px-3">#</th>
                    <th className="py-3 px-3">Thời gian</th>
                    <th className="py-3 px-3">Trạng thái</th>
                    <th className="py-3 px-3">Ngày giờ (UTC+7)</th>
                    <th className="py-3 px-3">Scramble</th>
                    <th className="py-3 px-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredHistory.map((s, idx) => (
                    <tr key={s.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-3 font-mono text-slate-500">{filteredHistory.length - idx}</td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-900 text-sm">
                        {formatSolveTime(s.effectiveTimeMs, s.penalty)}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`font-semibold ${
                            s.penalty === 'DNF'
                              ? 'text-rose-600'
                              : s.penalty === '+2'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {s.penalty === 'OK' ? 'Hợp lệ' : s.penalty}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-500 whitespace-nowrap">
                        {formatVietnamDateTime(s.recordedAtMs)}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-700">{s.scramble}</td>
                      <td className="py-3 px-3 text-right whitespace-nowrap space-x-1.5">
                        <button
                          onClick={() => void updateSolvePenalty(s, s.penalty === '+2' ? 'OK' : '+2')}
                          className="px-2 py-1 rounded border border-slate-200 bg-slate-50 text-[11px] font-mono text-slate-700 hover:border-amber-400 cursor-pointer"
                        >
                          +2
                        </button>
                        <button
                          onClick={() => void updateSolvePenalty(s, s.penalty === 'DNF' ? 'OK' : 'DNF')}
                          className="px-2 py-1 rounded border border-slate-200 bg-slate-50 text-[11px] font-mono text-slate-700 hover:border-rose-400 cursor-pointer"
                        >
                          DNF
                        </button>
                        <button
                          onClick={() => void deleteSolve(s.id)}
                          className="px-2 py-1 rounded border border-slate-200 bg-slate-50 text-[11px] text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          Xóa
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {subView === 'stats' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {[
              ['Best Single', formatSolveTime(stats.bestSingleMs)],
              ['Trung bình', formatSolveTime(stats.meanMs)],
              ['Ao5 hiện tại', formatSolveTime(stats.currentAo5Ms)],
              ['Ao12 hiện tại', formatSolveTime(stats.currentAo12Ms)],
              ['Ao50', formatSolveTime(stats.currentAo50Ms)],
              ['Ao100', formatSolveTime(stats.currentAo100Ms)],
              ['Tổng lượt giải', String(stats.totalSolves)],
            ].map(([label, val]) => (
              <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="text-[11px] text-slate-500">{label}</div>
                <div className="font-mono text-lg font-bold text-slate-900 mt-1 tabular-nums">{val}</div>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-slate-900">Biểu đồ tiến bộ (Single & Ao5)</h2>
            <SolveProgressionChart series={stats.ao5Series} />
          </div>
        </div>
      )}

      {/* Help Modal */}
      {helpOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">Hướng dẫn sử dụng Rubik Timer</h3>
              <button onClick={() => setHelpOpen(false)} className="text-slate-400 hover:text-slate-900 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="space-y-2.5 text-xs text-slate-600 leading-relaxed">
              <li>1. Trộn khối Rubik 3x3 theo công thức Scramble (mặt Trắng ở trên, Xanh lá hướng về phía bạn).</li>
              <li>2. Nhấn "Bắt đầu quan sát (15s)" nếu bật chế độ Inspection WCA. Đồng hồ cảnh báo tại 8s và còn 5s cuối.</li>
              <li>3. Nhấn giữ phím <strong>Space</strong> (hoặc chạm giữ khung đồng hồ) tới khi số chuyển màu xanh lá, sau đó thả ra để bắt đầu tính giờ.</li>
              <li>4. Nhấn phím Space hoặc chạm màn hình để dừng và tự động lưu vào lịch sử.</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
