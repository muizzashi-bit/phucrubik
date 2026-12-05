import { jsPDF } from 'jspdf';
import { formatSolveTime, SolveRecordLike, TimerStatistics } from './rubikEngine';
import { formatVietnamDateTime, getAuthoritativeNowMs } from './vietnamTime';

export interface CompetitionPdfTicketData {
  competitionName: string;
  eventDate: string;
  location: string;
  candidateCode: string;
  fullName: string;
  judgeName: string;
  roundName?: string;
  solvesMs?: (number | null)[];
  penalties?: ('OK' | '+2' | 'DNF')[];
  bestSingleMs?: number | null;
  ao5Ms?: number | null;
}

/**
 * Renders crisp Vietnamese text + vector lines onto a high-DPI offscreen canvas
 * and embeds each A4 page cleanly into jsPDF so Vietnamese diacritics never break.
 * MANDATORY: Exactly 5 RUBIK TIMER score sheets per A4 page, evenly divided, with cut lines & borders.
 */
export function generateCompetitionScoreSheetsPdf(
  tickets: CompetitionPdfTicketData[],
  options: { filename?: string; autoDownload?: boolean } = {}
): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidthMm = 210;
  const pageHeightMm = 297;

  // High-DPI A4 canvas (200 DPI: 1654 x 2339 px)
  const cw = 1654;
  const ch = 2339;
  const slotsPerPage = 5;
  const totalPages = Math.max(1, Math.ceil(tickets.length / slotsPerPage));

  for (let p = 0; p < totalPages; p++) {
    if (p > 0) doc.addPage();
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, cw, ch);

    const marginX = 56;
    const marginY = 42;
    const usableH = ch - marginY * 2;
    const slotH = usableH / slotsPerPage; // Exact equal 5 slots per A4 page

    for (let s = 0; s < slotsPerPage; s++) {
      const idx = p * slotsPerPage + s;
      const ticket = tickets[idx] || {
        competitionName: tickets[0]?.competitionName || 'GIẢI ĐẤU RUBIK 3x3 PHUCRUBIKWEB',
        eventDate: tickets[0]?.eventDate || '—',
        location: tickets[0]?.location || '—',
        candidateCode: `SBD-${String(idx + 1).padStart(3, '0')}`,
        fullName: '',
        judgeName: tickets[0]?.judgeName || '',
        roundName: 'Vòng 1',
      };

      const y0 = marginY + s * slotH;
      const boxPad = 14;
      const bx = marginX;
      const by = y0 + boxPad / 2;
      const bw = cw - marginX * 2;
      const bh = slotH - boxPad;

      // Dashed cut line between tickets
      if (s > 0) {
        ctx.save();
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 2;
        ctx.setLineDash([12, 10]);
        ctx.beginPath();
        ctx.moveTo(24, y0);
        ctx.lineTo(cw - 24, y0);
        ctx.stroke();
        ctx.restore();

        // Scissors marker on left edge
        ctx.fillStyle = '#64748B';
        ctx.font = 'bold 18px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('✂', 26, y0 - 4);
      }

      // Outer border of ticket
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 3;
      ctx.strokeRect(bx, by, bw, bh);

      // Header bar inside ticket
      const headerH = 62;
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(bx, by, bw, headerH);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 30px "Outfit", "Plus Jakarta Sans", sans-serif';
      ctx.fillText('RUBIK TIMER', bx + 22, by + 41);

      ctx.fillStyle = '#C4B5FD';
      ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('NỘI DUNG: RUBIK 3x3', bx + 260, by + 40);

      // Right-aligned competition name & ticket number
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
      const rightMeta = `${ticket.competitionName}  |  Phiếu #${idx + 1}`;
      const metaWidth = ctx.measureText(rightMeta).width;
      ctx.fillText(rightMeta, bx + bw - Math.min(metaWidth, 720) - 20, by + 39);

      // Row 1: Contestant info
      const infoY = by + headerH + 34;
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 21px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`Thí sinh: ${ticket.fullName || '................................................'}`, bx + 22, infoY);
      ctx.fillText(`Số báo danh: ${ticket.candidateCode}`, bx + 640, infoY);
      ctx.font = '500 19px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`Ngày thi: ${ticket.eventDate}  |  Địa điểm: ${ticket.location}`, bx + 980, infoY);

      // Row 2: 5 Solve Boxes + Single + Ao5
      const tableY = infoY + 24;
      const tableH = 122;
      const colWidths = [200, 200, 200, 200, 200, 250, bw - 1290]; // 5 solves + Single + Ao5
      const labels = ['LẦN 1', 'LẦN 2', 'LẦN 3', 'LẦN 4', 'LẦN 5', 'BEST SINGLE', 'AVERAGE OF 5'];

      let curX = bx + 20;
      for (let c = 0; c < 7; c++) {
        const w = colWidths[c];
        ctx.strokeStyle = c >= 5 ? '#4C1D95' : '#334155';
        ctx.lineWidth = c >= 5 ? 2.5 : 1.8;
        ctx.strokeRect(curX, tableY, w, tableH);

        // Cell header
        ctx.fillStyle = c >= 5 ? '#EDE9FE' : '#F1F5F9';
        ctx.fillRect(curX + 1, tableY + 1, w - 2, 36);

        ctx.fillStyle = c >= 5 ? '#4C1D95' : '#1E293B';
        ctx.font = 'bold 17px "Plus Jakarta Sans", sans-serif';
        const lblW = ctx.measureText(labels[c]).width;
        ctx.fillText(labels[c], curX + (w - lblW) / 2, tableY + 25);

        // Value if provided
        let valText = '';
        if (c < 5 && ticket.solvesMs && ticket.solvesMs[c] !== undefined && ticket.solvesMs[c] !== null) {
          valText = formatSolveTime(ticket.solvesMs[c], ticket.penalties?.[c]);
        } else if (c === 5 && ticket.bestSingleMs !== undefined && ticket.bestSingleMs !== null) {
          valText = formatSolveTime(ticket.bestSingleMs);
        } else if (c === 6 && ticket.ao5Ms !== undefined && ticket.ao5Ms !== null) {
          valText = formatSolveTime(ticket.ao5Ms);
        }

        if (valText) {
          ctx.fillStyle = '#0F172A';
          ctx.font = 'bold 28px "JetBrains Mono", monospace';
          const vw = ctx.measureText(valText).width;
          ctx.fillText(valText, curX + (w - vw) / 2, tableY + 90);
        }

        curX += w;
      }

      // Row 3: Signatures & Judge
      const sigY = tableY + tableH + 46;
      ctx.fillStyle = '#1E293B';
      ctx.font = '600 19px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`Giám khảo: ${ticket.judgeName || '........................................'}`, bx + 22, sigY);
      ctx.fillText('Chữ ký thí sinh: ___________________________', bx + 520, sigY);
      ctx.fillText('Chữ ký giám khảo: ___________________________', bx + 1020, sigY);

      // Subtle footer stamp inside ticket
      ctx.fillStyle = '#64748B';
      ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('PHUCRUBIKWEB · Phiếu thi đấu chính thức Rubik 3x3 · Quy chuẩn WCA', bx + 22, by + bh - 12);
    }

    const imgData = canvas.toDataURL('image/jpeg', 0.94);
    doc.addImage(imgData, 'JPEG', 0, 0, pageWidthMm, pageHeightMm);
  }

  if (options.autoDownload !== false) {
    doc.save(options.filename || `PHUCRUBIKWEB_RUBIK_TIMER_A4_${Date.now()}.pdf`);
  }
  return doc;
}

/**
 * Generates an A4 PDF Performance Report for Rubik Timer History & Statistics.
 */
export function exportTimerReportPdf(
  userDisplayName: string,
  sessionName: string,
  solves: SolveRecordLike[],
  stats: TimerStatistics
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const cw = 1654;
  const ch = 2339;
  const rowsPerPage = 24;
  const pages = Math.max(1, Math.ceil(solves.length / rowsPerPage));

  for (let p = 0; p < pages; p++) {
    if (p > 0) doc.addPage();
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, cw, ch);

    // Header
    ctx.fillStyle = '#0B1120';
    ctx.fillRect(0, 0, cw, 190);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 42px "Outfit", "Plus Jakarta Sans", sans-serif';
    ctx.fillText('PHUCRUBIKWEB — BÁO CÁO THÀNH TÍCH RUBIK 3x3', 64, 78);
    ctx.fillStyle = '#C4B5FD';
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      `Vận động viên: ${userDisplayName}  ·  Phiên: ${sessionName}  ·  Xuất lúc: ${formatVietnamDateTime(getAuthoritativeNowMs())} (UTC+7)`,
      64,
      132
    );

    let yStart = 240;
    if (p === 0) {
      // Summary grid
      const cards = [
        ['BEST SINGLE', formatSolveTime(stats.bestSingleMs)],
        ['TRUNG BÌNH', formatSolveTime(stats.meanMs)],
        ['AO5 HIỆN TẠI', formatSolveTime(stats.currentAo5Ms)],
        ['AO12 HIỆN TẠI', formatSolveTime(stats.currentAo12Ms)],
        ['AO50', formatSolveTime(stats.currentAo50Ms)],
        ['AO100', formatSolveTime(stats.currentAo100Ms)],
        ['TỔNG LƯỢT GIẢI', String(stats.totalSolves)],
      ];
      const boxW = (cw - 128 - 6 * 16) / 7;
      cards.forEach(([lbl, val], idx) => {
        const x = 64 + idx * (boxW + 16);
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(x, 225, boxW, 110);
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, 225, boxW, 110);
        ctx.fillStyle = '#475569';
        ctx.font = 'bold 16px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(lbl, x + 14, 260);
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 28px "JetBrains Mono", monospace';
        ctx.fillText(val, x + 14, 308);
      });
      yStart = 380;
    }

    // Table header
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(64, yStart, cw - 128, 52);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('#', 84, yStart + 33);
    ctx.fillText('THỜI GIAN', 170, yStart + 33);
    ctx.fillText('TRẠNG THÁI', 370, yStart + 33);
    ctx.fillText('THỜI ĐIỂM (UTC+7)', 550, yStart + 33);
    ctx.fillText('SCRAMBLE 3x3x3', 890, yStart + 33);

    const slice = solves.slice(p * rowsPerPage, (p + 1) * rowsPerPage);
    slice.forEach((solve, idx) => {
      const rowY = yStart + 52 + idx * 66;
      if (idx % 2 === 1) {
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(64, rowY, cw - 128, 66);
      }
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(64, rowY + 66);
      ctx.lineTo(cw - 64, rowY + 66);
      ctx.stroke();

      ctx.fillStyle = '#334155';
      ctx.font = '600 20px "JetBrains Mono", monospace';
      ctx.fillText(String(p * rowsPerPage + idx + 1), 84, rowY + 41);

      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 22px "JetBrains Mono", monospace';
      ctx.fillText(formatSolveTime(solve.effectiveTimeMs, solve.penalty), 170, rowY + 41);

      ctx.font = '600 19px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = solve.penalty === 'DNF' ? '#DC2626' : solve.penalty === '+2' ? '#D97706' : '#059669';
      ctx.fillText(solve.penalty === 'OK' ? 'Hợp lệ' : solve.penalty, 370, rowY + 41);

      ctx.fillStyle = '#475569';
      ctx.font = '500 18px "JetBrains Mono", monospace';
      ctx.fillText(formatVietnamDateTime(solve.recordedAtMs), 550, rowY + 41);

      ctx.fillStyle = '#1E293B';
      ctx.font = '500 18px "JetBrains Mono", monospace';
      ctx.fillText(solve.scramble, 890, rowY + 41);
    });

    ctx.fillStyle = '#64748B';
    ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`Trang ${p + 1}/${pages} · PHUCRUBIKWEB`, cw - 280, ch - 42);

    const imgData = canvas.toDataURL('image/jpeg', 0.94);
    doc.addImage(imgData, 'JPEG', 0, 0, 210, 297);
  }

  doc.save(`PHUCRUBIKWEB_Timer_Report_${Date.now()}.pdf`);
}
