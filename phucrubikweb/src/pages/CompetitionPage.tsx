import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Trophy,
  Plus,
  Printer,
  FileDown,
  Users,
  Trash2,
  Lock,
  CheckCircle2,
  AlertTriangle,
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
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useApp } from '../context/AppContext';
import { computeTrimmedAverage, formatSolveTime, SolvePenalty } from '../lib/rubikEngine';
import { CompetitionPdfTicketData, generateCompetitionScoreSheetsPdf } from '../lib/pdfGenerator';
import { NavRoute } from './LandingPage';

interface CompetitionDoc {
  id: string;
  organizerId: string;
  name: string;
  eventDate: string;
  location: string;
  eventType: 'Rubik 3x3';
  chiefJudge: string;
  status: 'UPCOMING' | 'ONGOING' | 'COMPLETED';
  participantCount: number;
}

interface ParticipantDoc {
  id: string;
  competitionId: string;
  organizerId: string;
  candidateCode: string;
  fullName: string;
  judgeName: string;
  roundName: string;
  solvesMs: (number | null)[];
  penalties: SolvePenalty[];
  bestSingleMs?: number | null;
  ao5Ms?: number | null;
}

function parseTimeInput(raw: string): { ms: number | null; penalty: SolvePenalty } {
  const s = raw.trim().toUpperCase();
  if (!s) return { ms: null, penalty: 'OK' };
  if (s === 'DNF') return { ms: -1, penalty: 'DNF' };
  const hasPlus = s.endsWith('+');
  const numStr = hasPlus ? s.slice(0, -1) : s;
  const num = Number(numStr);
  if (!Number.isFinite(num) || num <= 0) return { ms: null, penalty: 'OK' };
  // Interpret values like 9.85 as seconds -> 9850ms
  const baseMs = Math.round(num * 1000);
  return {
    ms: hasPlus ? baseMs + 2000 : baseMs,
    penalty: hasPlus ? '+2' : 'OK',
  };
}

export function CompetitionPage({ onNavigate }: { onNavigate: (r: NavRoute) => void }) {
  const { firebaseUser, effectiveTierLevel } = useApp();
  const hasAccess = effectiveTierLevel >= 4;

  const [competitions, setCompetitions] = useState<CompetitionDoc[]>([]);
  const [selectedCompId, setSelectedCompId] = useState<string>('');
  const [participants, setParticipants] = useState<ParticipantDoc[]>([]);
  const [feedback, setFeedback] = useState<string>('');
  const [previewPageIdx, setPreviewPageIdx] = useState<number>(0);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
  const printIframeRef = useRef<HTMLIFrameElement | null>(null);

  // Create competition form
  const [compName, setCompName] = useState('Giải Vô Địch Rubik 3x3 PHUCRUBIKWEB Open');
  const [compDate, setCompDate] = useState('15/12/2026');
  const [compLocation, setCompLocation] = useState('TP. Hồ Chí Minh');
  const [chiefJudge, setChiefJudge] = useState('Nguyễn Hoàng Phúc');

  // Add participant form
  const [candidateCode, setCandidateCode] = useState('SBD-001');
  const [fullName, setFullName] = useState('');
  const [judgeName, setJudgeName] = useState('Giám khảo Bàn 1');
  const [solveInputs, setSolveInputs] = useState<string[]>(['', '', '', '', '']);

  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !hasAccess) return;
    const unsub = onSnapshot(
      query(collection(db, 'competitions'), where('organizerId', '==', firebaseUser.uid), limit(30)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as CompetitionDoc);
        setCompetitions(list);
        if (list.length > 0 && !selectedCompId) {
          setSelectedCompId(list[0].id);
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'competitions')
    );
    return unsub;
  }, [firebaseUser, hasAccess, selectedCompId]);

  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !selectedCompId) {
      setParticipants([]);
      return;
    }
    const unsub = onSnapshot(
      query(
        collection(db, 'competitionParticipants'),
        where('competitionId', '==', selectedCompId),
        where('organizerId', '==', firebaseUser.uid),
        limit(200)
      ),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ParticipantDoc);
        list.sort((a, b) => a.candidateCode.localeCompare(b.candidateCode));
        setParticipants(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'competitionParticipants')
    );
    return unsub;
  }, [firebaseUser, selectedCompId]);

  const activeComp = useMemo(
    () => competitions.find((c) => c.id === selectedCompId) || null,
    [competitions, selectedCompId]
  );

  const handleCreateCompetition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !hasAccess) return;
    const id = `comp_${firebaseUser.uid.slice(0, 6)}_${Date.now()}`;
    try {
      await setDoc(doc(db, 'competitions', id), {
        id,
        organizerId: firebaseUser.uid,
        name: compName.trim(),
        eventDate: compDate.trim(),
        location: compLocation.trim(),
        eventType: 'Rubik 3x3',
        chiefJudge: chiefJudge.trim(),
        status: 'UPCOMING',
        participantCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSelectedCompId(id);
      setFeedback('Đã tạo giải đấu Rubik 3x3 mới.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'competitions');
    }
  };

  const handleAddParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !activeComp || !fullName.trim()) return;
    const parsed = solveInputs.map(parseTimeInput);
    const solvesMs = parsed.map((p) => (p.ms === null ? 0 : p.ms));
    const penalties = parsed.map((p) => p.penalty);
    const hasAll5 = parsed.every((p) => p.ms !== null);
    const validTimes = parsed.map((p) => p.ms).filter((m): m is number => m !== null && m > 0);
    const bestSingleMs = validTimes.length > 0 ? Math.min(...validTimes) : 0;
    const ao5Val = hasAll5 ? computeTrimmedAverage(solvesMs, 5) : 0;

    const pid = `part_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      await setDoc(doc(db, 'competitionParticipants', pid), {
        id: pid,
        competitionId: activeComp.id,
        organizerId: firebaseUser.uid,
        candidateCode: candidateCode.trim(),
        fullName: fullName.trim(),
        judgeName: judgeName.trim() || activeComp.chiefJudge,
        roundName: 'Vòng 1',
        solvesMs,
        penalties,
        bestSingleMs,
        ao5Ms: ao5Val ?? 0,
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'competitions', activeComp.id), {
        participantCount: participants.length + 1,
        updatedAt: serverTimestamp(),
      });
      setFullName('');
      setCandidateCode(`SBD-${String(participants.length + 2).padStart(3, '0')}`);
      setSolveInputs(['', '', '', '', '']);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'competitionParticipants');
    }
  };

  const handleDeleteParticipant = async (pid: string) => {
    if (!activeComp) return;
    try {
      await deleteDoc(doc(db, 'competitionParticipants', pid));
      await updateDoc(doc(db, 'competitions', activeComp.id), {
        participantCount: Math.max(0, participants.length - 1),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `competitionParticipants/${pid}`);
    }
  };

  // Build normalized tickets (always pad pages to multiples of 5 so each A4 page has exact 5 RUBIK TIMER tickets)
  const tickets: CompetitionPdfTicketData[] = useMemo(() => {
    const baseTickets: CompetitionPdfTicketData[] =
      participants.length > 0
        ? participants.map((p) => ({
            competitionName: activeComp?.name || compName,
            eventDate: activeComp?.eventDate || compDate,
            location: activeComp?.location || compLocation,
            candidateCode: p.candidateCode,
            fullName: p.fullName,
            judgeName: p.judgeName || activeComp?.chiefJudge || chiefJudge,
            roundName: p.roundName || 'Vòng 1',
            solvesMs: p.solvesMs?.map((v) => (v === 0 ? null : v)),
            penalties: p.penalties,
            bestSingleMs: p.bestSingleMs && p.bestSingleMs !== 0 ? p.bestSingleMs : null,
            ao5Ms: p.ao5Ms && p.ao5Ms !== 0 ? p.ao5Ms : null,
          }))
        : Array.from({ length: 5 }, (_, i) => ({
            competitionName: activeComp?.name || compName,
            eventDate: activeComp?.eventDate || compDate,
            location: activeComp?.location || compLocation,
            candidateCode: `SBD-${String(i + 1).padStart(3, '0')}`,
            fullName: '',
            judgeName: activeComp?.chiefJudge || chiefJudge,
            roundName: 'Vòng 1',
          }));

    const pageCount = Math.max(1, Math.ceil(baseTickets.length / 5));
    const totalSlots = pageCount * 5;
    while (baseTickets.length < totalSlots) {
      const n = baseTickets.length + 1;
      baseTickets.push({
        competitionName: activeComp?.name || compName,
        eventDate: activeComp?.eventDate || compDate,
        location: activeComp?.location || compLocation,
        candidateCode: `SBD-${String(n).padStart(3, '0')}`,
        fullName: '',
        judgeName: activeComp?.chiefJudge || chiefJudge,
        roundName: 'Vòng 1',
      });
    }
    return baseTickets;
  }, [participants, activeComp, compName, compDate, compLocation, chiefJudge]);

  const handleDownloadPdf = async () => {
    generateCompetitionScoreSheetsPdf(tickets, {
      filename: `RUBIK_TIMER_A4_${Date.now()}.pdf`,
      autoDownload: true,
    });
    if (firebaseUser && activeComp) {
      const sid = `sheet_${Date.now()}`;
      void setDoc(doc(db, 'scoreSheets', sid), {
        id: sid,
        competitionId: activeComp.id,
        organizerId: firebaseUser.uid,
        title: `Phiếu thi ${activeComp.name}`,
        ticketCount: tickets.length,
        pageCount: Math.ceil(tickets.length / 5),
        createdAt: serverTimestamp(),
      }).catch(() => {});
    }
  };

  const pages = useMemo(() => {
    const out: CompetitionPdfTicketData[][] = [];
    for (let i = 0; i < tickets.length; i += 5) {
      out.push(tickets.slice(i, i + 5));
    }
    return out;
  }, [tickets]);

  useEffect(() => {
    if (previewPageIdx >= pages.length) {
      setPreviewPageIdx(0);
    }
  }, [pages.length, previewPageIdx]);

  useEffect(() => {
    return () => {
      if (pdfPreviewUrl) {
        URL.revokeObjectURL(pdfPreviewUrl);
      }
    };
  }, [pdfPreviewUrl]);

  const handlePrintA4 = () => {
    try {
      window.print();
    } catch {
      handleOpenPrintPdfModal();
    }
  };

  const handleOpenPrintPdfModal = () => {
    const docPdf = generateCompetitionScoreSheetsPdf(tickets, { autoDownload: false });
    const blob = docPdf.output('blob');
    const url = URL.createObjectURL(blob);
    if (pdfPreviewUrl) {
      URL.revokeObjectURL(pdfPreviewUrl);
    }
    setPdfPreviewUrl(url);
  };

  const handleClosePrintPdfModal = () => {
    if (pdfPreviewUrl) {
      URL.revokeObjectURL(pdfPreviewUrl);
    }
    setPdfPreviewUrl(null);
  };

  const handleTriggerIframePrint = () => {
    try {
      const win = printIframeRef.current?.contentWindow;
      if (win) {
        win.focus();
        win.print();
      } else {
        window.print();
      }
    } catch {
      window.print();
    }
  };

  return (
    <>
      <div className="max-w-7xl mx-auto py-10 px-4 sm:px-6 space-y-8 no-print">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="font-display text-3xl font-bold text-slate-900 flex items-center gap-2.5">
              <Trophy className="w-7 h-7 text-amber-500" />
              Hệ thống thi đấu Rubik 3x3 & Phiếu thi PDF A4
            </h1>
            <p className="text-xs text-slate-500">
              Tạo giải đấu, quản lý thí sinh, ghi nhận 5 lượt thi và xuất phiếu RUBIK TIMER chuẩn A4 (chính xác 5 phiếu mỗi trang).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleDownloadPdf()}
              className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-xs font-semibold text-white inline-flex items-center gap-2 whitespace-nowrap cursor-pointer shadow-xs transition-colors"
            >
              <FileDown className="w-4 h-4" />
              Tải PDF A4 (5 phiếu/trang)
            </button>
            <button
              type="button"
              onClick={handleOpenPrintPdfModal}
              className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-violet-300 text-xs font-semibold text-slate-800 inline-flex items-center gap-2 whitespace-nowrap cursor-pointer shadow-xs transition-colors"
            >
              <Eye className="w-4 h-4 text-violet-600" />
              Mở bản PDF để in
            </button>
            <button
              type="button"
              onClick={handlePrintA4}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white inline-flex items-center gap-2 whitespace-nowrap cursor-pointer shadow-xs transition-colors"
            >
              <Printer className="w-4 h-4" />
              In trực tiếp A4
            </button>
          </div>
        </div>

        {!hasAccess && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3 text-xs text-amber-900">
              <Lock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-sm text-slate-900">Tính năng lưu trữ giải đấu thuộc gói BUSINESS ELITE</div>
                <p className="mt-1">
                  Bạn vẫn có thể xem trước mẫu phiếu thi A4 và tải PDF mẫu bên dưới. Nâng cấp gói BUSINESS ELITE (2.000.000 VNĐ/tháng) để tạo và lưu trữ không giới hạn giải đấu & danh sách thí sinh trên Cloud.
                </p>
              </div>
            </div>
            <button
              onClick={() => onNavigate('pricing')}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer"
            >
              Nâng cấp BUSINESS ELITE
            </button>
          </div>
        )}

        {feedback && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Competition Manager */}
        {hasAccess && firebaseUser && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Create / Select Competition */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-5 shadow-xs">
              <h2 className="font-display text-lg font-bold text-slate-900">Thông tin cuộc thi Rubik 3x3</h2>

              {competitions.length > 0 && (
                <div className="space-y-1.5">
                  <label className="text-xs text-slate-600">Chọn cuộc thi đang quản lý</label>
                  <select
                    value={selectedCompId}
                    onChange={(e) => setSelectedCompId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                  >
                    {competitions.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.eventDate})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <form onSubmit={(e) => void handleCreateCompetition(e)} className="space-y-3 pt-2 border-t border-slate-200">
                <div className="text-xs font-semibold text-violet-700">Tạo cuộc thi mới</div>
                <input
                  type="text"
                  required
                  value={compName}
                  onChange={(e) => setCompName(e.target.value)}
                  placeholder="Tên cuộc thi"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-violet-500"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    value={compDate}
                    onChange={(e) => setCompDate(e.target.value)}
                    placeholder="Ngày thi (DD/MM/YYYY)"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-violet-500"
                  />
                  <input
                    type="text"
                    required
                    value={compLocation}
                    onChange={(e) => setCompLocation(e.target.value)}
                    placeholder="Địa điểm"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-violet-500"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={chiefJudge}
                  onChange={(e) => setChiefJudge(e.target.value)}
                  placeholder="Tên giám khảo trưởng"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-violet-500"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Tạo cuộc thi Rubik 3x3
                </button>
              </form>
            </div>

            {/* Add Contestant + Scores */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-5 shadow-xs">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-violet-600" />
                  Danh sách thí sinh ({participants.length})
                </h2>
                <span className="text-xs text-slate-500">
                  Tổng trang A4: <strong className="text-slate-900 font-mono">{pages.length}</strong>
                </span>
              </div>

              {activeComp ? (
                <>
                  <form onSubmit={(e) => void handleAddParticipant(e)} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        required
                        value={candidateCode}
                        onChange={(e) => setCandidateCode(e.target.value)}
                        placeholder="Mã thí sinh (SBD-001)"
                        className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs font-mono text-slate-900"
                      />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Họ và tên thí sinh"
                        className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs text-slate-900"
                      />
                      <input
                        type="text"
                        value={judgeName}
                        onChange={(e) => setJudgeName(e.target.value)}
                        placeholder="Tên giám khảo"
                        className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs text-slate-900"
                      />
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                      {solveInputs.map((val, i) => (
                        <input
                          key={i}
                          type="text"
                          value={val}
                          onChange={(e) => {
                            const next = [...solveInputs];
                            next[i] = e.target.value;
                            setSolveInputs(next);
                          }}
                          placeholder={`Lần ${i + 1} (VD: 9.85)`}
                          className="px-2 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-mono text-slate-900"
                        />
                      ))}
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold text-white cursor-pointer"
                    >
                      Thêm thí sinh vào giải
                    </button>
                  </form>

                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 text-xs">
                    {participants.map((p) => (
                      <div key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                        <div>
                          <span className="font-mono text-violet-700 font-bold mr-2">{p.candidateCode}</span>
                          <span className="font-semibold text-slate-900">{p.fullName}</span>
                          <span className="text-slate-500 ml-2">· GK: {p.judgeName}</span>
                        </div>
                        <div className="flex items-center gap-3 font-mono">
                          <span className="text-emerald-700">
                            Best: {p.bestSingleMs ? formatSolveTime(p.bestSingleMs) : '—'}
                          </span>
                          <span className="text-sky-700">
                            Ao5: {p.ao5Ms ? formatSolveTime(p.ao5Ms) : '—'}
                          </span>
                          <button
                            onClick={() => void handleDeleteParticipant(p.id)}
                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="py-6 text-xs text-slate-500 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  Hãy tạo cuộc thi ở cột bên trái để bắt đầu thêm thí sinh.
                </div>
              )}
            </div>
          </div>
        )}

        {/* On-Screen A4 Preview (Interactive multi-page preview + direct print controls) */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Xem trước bản in A4 (Chính xác 5 phiếu RUBIK TIMER / trang)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Đang hiển thị Trang {previewPageIdx + 1}/{pages.length} · Tổng {tickets.length} phiếu sẵn sàng in khổ A4 dọc.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {pages.length > 1 && (
                <div className="flex items-center gap-1 p-1 rounded-xl bg-white border border-slate-200 text-xs">
                  {pages.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setPreviewPageIdx(idx)}
                      className={`px-2.5 py-1 rounded-lg font-mono font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        previewPageIdx === idx
                          ? 'bg-violet-600 text-white'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Trang {idx + 1}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={handlePrintA4}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shadow-xs transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                In bản A4 này
              </button>
              <button
                type="button"
                onClick={handleOpenPrintPdfModal}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-violet-300 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shadow-xs transition-colors"
              >
                <Eye className="w-3.5 h-3.5 text-violet-600" />
                Xem & In PDF
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-slate-100 p-4 sm:p-6">
            <div className="mx-auto bg-white text-slate-900 w-[794px] p-5 shadow-md border border-slate-200 space-y-0">
              {pages[previewPageIdx]?.map((t, idx) => (
                <div key={idx} className={idx > 0 ? 'pt-2.5 mt-2.5 border-t-2 border-dashed border-slate-400' : ''}>
                  <div className="border-2 border-slate-900">
                    <div className="bg-slate-900 text-white px-3 py-1.5 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <span className="font-display font-bold text-sm tracking-wide">RUBIK TIMER</span>
                        <span className="text-violet-300 font-semibold">NỘI DUNG: RUBIK 3x3</span>
                      </div>
                      <span className="text-slate-200 truncate max-w-[340px]">
                        {t.competitionName} | Phiếu #{previewPageIdx * 5 + idx + 1}
                      </span>
                    </div>
                    <div className="p-2.5 space-y-2 text-[11px]">
                      <div className="flex items-center justify-between font-semibold">
                        <span>Thí sinh: {t.fullName || '..............................................'}</span>
                        <span>SBD: {t.candidateCode}</span>
                        <span>
                          {t.eventDate} · {t.location}
                        </span>
                      </div>
                      <div className="grid grid-cols-7 border border-slate-800 text-center font-mono">
                        {['LẦN 1', 'LẦN 2', 'LẦN 3', 'LẦN 4', 'LẦN 5', 'SINGLE', 'AO5'].map((lbl, c) => (
                          <div key={lbl} className="border-r last:border-r-0 border-slate-400">
                            <div className={`py-0.5 text-[10px] font-bold ${c >= 5 ? 'bg-violet-100 text-violet-950' : 'bg-slate-100'}`}>
                              {lbl}
                            </div>
                            <div className="h-7 flex items-center justify-center font-bold text-xs">
                              {c < 5 && t.solvesMs?.[c]
                                ? formatSolveTime(t.solvesMs[c], t.penalties?.[c])
                                : c === 5 && t.bestSingleMs
                                ? formatSolveTime(t.bestSingleMs)
                                : c === 6 && t.ao5Ms
                                ? formatSolveTime(t.ao5Ms)
                                : ''}
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="flex items-center justify-between pt-1 text-[10px] text-slate-700">
                        <span>Giám khảo: {t.judgeName}</span>
                        <span>Chữ ký thí sinh: ____________________</span>
                        <span>Chữ ký giám khảo: ____________________</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Embedded PDF Print Preview Modal (Works reliably even inside sandboxed frames) */}
      {pdfPreviewUrl && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <div className="w-full max-w-5xl h-[88vh] rounded-2xl border border-slate-200 bg-white shadow-xl flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Bản in PDF A4 — Phiếu thi RUBIK TIMER ({pages.length} trang)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Nhấn "In từ PDF" hoặc dùng biểu tượng máy in ngay trên thanh công cụ PDF bên dưới để in khổ A4 chuẩn.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTriggerIframePrint}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  In từ PDF
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadPdf()}
                  className="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Tải PDF
                </button>
                <button
                  type="button"
                  onClick={handleClosePrintPdfModal}
                  className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 cursor-pointer"
                  aria-label="Đóng bản xem trước PDF"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe
              ref={printIframeRef}
              src={pdfPreviewUrl}
              title="Bản in PDF A4 Phiếu thi Rubik 3x3"
              className="w-full flex-1 bg-slate-100 border-0"
            />
          </div>
        </div>
      )}

      {/* Dedicated A4 Print DOM (Rendered during window.print()) */}
      <div className="print-only-sheets">
        {pages.map((pageTickets, pIdx) => (
          <div key={pIdx} className="a4-print-page p-[7mm] flex flex-col justify-between box-border">
            {pageTickets.map((t, sIdx) => (
              <div
                key={sIdx}
                className={`h-[54mm] flex flex-col justify-center ${
                  sIdx > 0 ? 'border-t border-dashed border-slate-500 pt-[2mm]' : ''
                }`}
              >
                <div className="border-2 border-black h-full flex flex-col justify-between bg-white">
                  <div className="bg-black text-white border-b-2 border-black px-3 py-1 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-bold text-sm">RUBIK TIMER</span>
                      <span>NỘI DUNG: RUBIK 3x3</span>
                    </div>
                    <span className="truncate max-w-[360px]">
                      {t.competitionName} | Phiếu #{pIdx * 5 + sIdx + 1}
                    </span>
                  </div>
                  <div className="px-3 py-1.5 space-y-1.5 text-[11px] flex-1 flex flex-col justify-between">
                    <div className="flex justify-between font-bold gap-2">
                      <span className="truncate">Thí sinh: {t.fullName || '..............................................'}</span>
                      <span className="shrink-0">Số báo danh: {t.candidateCode}</span>
                      <span className="shrink-0">
                        Ngày: {t.eventDate} · {t.location}
                      </span>
                    </div>
                    <div className="grid grid-cols-7 border border-black text-center font-mono">
                      {['LẦN 1', 'LẦN 2', 'LẦN 3', 'LẦN 4', 'LẦN 5', 'BEST SINGLE', 'AVERAGE OF 5'].map((lbl, c) => (
                        <div key={lbl} className="border-r last:border-r-0 border-black">
                          <div className="bg-slate-200 border-b border-black py-0.5 text-[9px] font-bold">{lbl}</div>
                          <div className="h-7 flex items-center justify-center font-bold text-xs">
                            {c < 5 && t.solvesMs?.[c]
                              ? formatSolveTime(t.solvesMs[c], t.penalties?.[c])
                              : c === 5 && t.bestSingleMs
                              ? formatSolveTime(t.bestSingleMs)
                              : c === 6 && t.ao5Ms
                              ? formatSolveTime(t.ao5Ms)
                              : ''}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between text-[10px]">
                      <span>Giám khảo: {t.judgeName}</span>
                      <span>Chữ ký thí sinh: ____________________</span>
                      <span>Chữ ký giám khảo: ____________________</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
