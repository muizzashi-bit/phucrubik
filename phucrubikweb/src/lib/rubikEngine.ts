/**
 * Exact 3x3 Rubik's Cube Engine, WCA Scramble Generator, and Speedcubing Statistics
 * Standard WCA Orientation: U=White, D=Yellow, F=Green, B=Blue, L=Orange, R=Red
 */

export type FaceColor = 'U' | 'R' | 'F' | 'D' | 'L' | 'B';

export interface CubeState {
  U: FaceColor[]; // 0..8
  R: FaceColor[];
  F: FaceColor[];
  D: FaceColor[];
  L: FaceColor[];
  B: FaceColor[];
}

export const FACE_HEX: Record<FaceColor, string> = {
  U: '#F8FAFC', // White
  D: '#FACC15', // Yellow
  F: '#22C55E', // Green
  B: '#2563EB', // Blue
  L: '#F97316', // Orange
  R: '#EF4444', // Red
};

export function createSolvedCube(): CubeState {
  return {
    U: Array(9).fill('U'),
    R: Array(9).fill('R'),
    F: Array(9).fill('F'),
    D: Array(9).fill('D'),
    L: Array(9).fill('L'),
    B: Array(9).fill('B'),
  };
}

export function cloneCube(c: CubeState): CubeState {
  return {
    U: [...c.U],
    R: [...c.R],
    F: [...c.F],
    D: [...c.D],
    L: [...c.L],
    B: [...c.B],
  };
}

function rotateFaceCW(face: FaceColor[]): FaceColor[] {
  return [
    face[6], face[3], face[0],
    face[7], face[4], face[1],
    face[8], face[5], face[2],
  ];
}

function rotateFaceCCW(face: FaceColor[]): FaceColor[] {
  return [
    face[2], face[5], face[8],
    face[1], face[4], face[7],
    face[0], face[3], face[6],
  ];
}

// Cycle 4 triples of indices around a face clockwise
function cycle4(
  s: CubeState,
  a: [FaceColor, number, number, number],
  b: [FaceColor, number, number, number],
  c: [FaceColor, number, number, number],
  d: [FaceColor, number, number, number]
) {
  const temp = [s[d[0]][d[1]], s[d[0]][d[2]], s[d[0]][d[3]]];
  s[d[0]][d[1]] = s[c[0]][c[1]];
  s[d[0]][d[2]] = s[c[0]][c[2]];
  s[d[0]][d[3]] = s[c[0]][c[3]];

  s[c[0]][c[1]] = s[b[0]][b[1]];
  s[c[0]][c[2]] = s[b[0]][b[2]];
  s[c[0]][c[3]] = s[b[0]][b[3]];

  s[b[0]][b[1]] = s[a[0]][a[1]];
  s[b[0]][b[2]] = s[a[0]][a[2]];
  s[b[0]][b[3]] = s[a[0]][a[3]];

  s[a[0]][a[1]] = temp[0];
  s[a[0]][a[2]] = temp[1];
  s[a[0]][a[3]] = temp[2];
}

function moveU(s: CubeState) {
  s.U = rotateFaceCW(s.U);
  cycle4(s, ['F', 0, 1, 2], ['L', 0, 1, 2], ['B', 0, 1, 2], ['R', 0, 1, 2]);
}
function moveD(s: CubeState) {
  s.D = rotateFaceCW(s.D);
  cycle4(s, ['F', 6, 7, 8], ['R', 6, 7, 8], ['B', 6, 7, 8], ['L', 6, 7, 8]);
}
function moveR(s: CubeState) {
  s.R = rotateFaceCW(s.R);
  cycle4(s, ['U', 2, 5, 8], ['B', 6, 3, 0], ['D', 2, 5, 8], ['F', 2, 5, 8]);
}
function moveL(s: CubeState) {
  s.L = rotateFaceCW(s.L);
  cycle4(s, ['U', 0, 3, 6], ['F', 0, 3, 6], ['D', 0, 3, 6], ['B', 8, 5, 2]);
}
function moveF(s: CubeState) {
  s.F = rotateFaceCW(s.F);
  cycle4(s, ['U', 6, 7, 8], ['R', 0, 3, 6], ['D', 2, 1, 0], ['L', 8, 5, 2]);
}
function moveB(s: CubeState) {
  s.B = rotateFaceCW(s.B);
  cycle4(s, ['U', 2, 1, 0], ['L', 0, 3, 6], ['D', 6, 7, 8], ['R', 8, 5, 2]);
}

// Slice moves: M follows L, E follows D, S follows F
function moveM(s: CubeState) {
  cycle4(s, ['U', 1, 4, 7], ['F', 1, 4, 7], ['D', 1, 4, 7], ['B', 7, 4, 1]);
}
function moveE(s: CubeState) {
  cycle4(s, ['F', 3, 4, 5], ['R', 3, 4, 5], ['B', 3, 4, 5], ['L', 3, 4, 5]);
}
function moveS(s: CubeState) {
  cycle4(s, ['U', 3, 4, 5], ['R', 1, 4, 7], ['D', 5, 4, 3], ['L', 7, 4, 1]);
}

// Whole-cube rotations: x follows R, y follows U, z follows F
function rotX(s: CubeState) {
  const prev = cloneCube(s);
  s.R = rotateFaceCW(prev.R);
  s.L = rotateFaceCCW(prev.L);
  s.U = [...prev.F];
  s.F = [...prev.D];
  s.D = [...prev.B].reverse();
  s.B = [...prev.U].reverse();
}
function rotY(s: CubeState) {
  const prev = cloneCube(s);
  s.U = rotateFaceCW(prev.U);
  s.D = rotateFaceCCW(prev.D);
  s.F = [...prev.R];
  s.L = [...prev.F];
  s.B = [...prev.L];
  s.R = [...prev.B];
}
function rotZ(s: CubeState) {
  const prev = cloneCube(s);
  s.F = rotateFaceCW(prev.F);
  s.B = rotateFaceCCW(prev.B);
  s.U = rotateFaceCW(prev.L);
  s.R = rotateFaceCW(prev.U);
  s.D = rotateFaceCW(prev.R);
  s.L = rotateFaceCW(prev.D);
}

export function applySingleMove(state: CubeState, rawMove: string): CubeState {
  const move = rawMove.trim().replace(/[()]/g, '');
  if (!move) return state;

  const s = cloneCube(state);
  let count = 1;
  let base = move;

  if (move.endsWith('2')) {
    count = 2;
    base = move.slice(0, -1);
  } else if (move.endsWith("'") || move.endsWith('’')) {
    count = 3;
    base = move.slice(0, -1);
  }

  for (let i = 0; i < count; i++) {
    switch (base) {
      case 'U': moveU(s); break;
      case 'D': moveD(s); break;
      case 'R': moveR(s); break;
      case 'L': moveL(s); break;
      case 'F': moveF(s); break;
      case 'B': moveB(s); break;
      case 'M': moveM(s); break;
      case 'E': moveE(s); break;
      case 'S': moveS(s); break;
      case 'u':
      case 'Uw': moveU(s); moveE(s); moveE(s); moveE(s); break;
      case 'd':
      case 'Dw': moveD(s); moveE(s); break;
      case 'r':
      case 'Rw': moveR(s); moveM(s); moveM(s); moveM(s); break;
      case 'l':
      case 'Lw': moveL(s); moveM(s); break;
      case 'f':
      case 'Fw': moveF(s); moveS(s); break;
      case 'b':
      case 'Bw': moveB(s); moveS(s); moveS(s); moveS(s); break;
      case 'x': rotX(s); break;
      case 'y': rotY(s); break;
      case 'z': rotZ(s); break;
      default: break;
    }
  }
  return s;
}

export function parseMoves(algorithm: string): string[] {
  return algorithm
    .replace(/[()]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((t) => /^[UDLRFBudlrfbMESxyz]w?[2'’]?$/.test(t));
}

export function applyAlgorithm(initialState: CubeState, algorithm: string): CubeState {
  const moves = parseMoves(algorithm);
  let current = cloneCube(initialState);
  for (const m of moves) {
    current = applySingleMove(current, m);
  }
  return current;
}

export function invertAlgorithm(algorithm: string): string {
  const moves = parseMoves(algorithm).reverse();
  return moves
    .map((m) => {
      if (m.endsWith('2')) return m;
      if (m.endsWith("'") || m.endsWith('’')) return m.slice(0, -1);
      return `${m}'`;
    })
    .join(' ');
}

/**
 * Generates a valid WCA-style 20-move 3x3x3 scramble.
 * Guarantees no consecutive same-face moves and no redundant parallel-axis repeats (e.g., R L R).
 */
const FACES = ['U', 'D', 'L', 'R', 'F', 'B'] as const;
const AXIS: Record<string, number> = { U: 0, D: 0, L: 1, R: 1, F: 2, B: 2 };
const MODIFIERS = ['', "'", '2'] as const;

export function generateScramble3x3(length = 20, previousScramble?: string): string {
  for (let attempt = 0; attempt < 5; attempt++) {
    const seq: string[] = [];
    let lastFace = '';
    let secondLastFace = '';

    while (seq.length < length) {
      const face = FACES[Math.floor(Math.random() * FACES.length)];
      if (face === lastFace) continue;
      if (secondLastFace && AXIS[face] === AXIS[lastFace] && face === secondLastFace) continue;
      const mod = MODIFIERS[Math.floor(Math.random() * MODIFIERS.length)];
      seq.push(`${face}${mod}`);
      secondLastFace = lastFace;
      lastFace = face;
    }

    const result = seq.join(' ');
    if (result !== previousScramble) return result;
  }
  return "R U R' U' F2 D L2 B' U2 R F' D2 U' L B2 R' D' F2 U L'";
}

// ==================== TIMER FORMATTING & WCA STATS ====================

export type SolvePenalty = 'OK' | '+2' | 'DNF';

export interface SolveRecordLike {
  id: string;
  rawTimeMs: number;
  effectiveTimeMs: number; // -1 means DNF
  penalty: SolvePenalty;
  scramble: string;
  recordedAtMs: number;
}

export function computeEffectiveTimeMs(rawTimeMs: number, penalty: SolvePenalty): number {
  if (penalty === 'DNF') return -1;
  if (penalty === '+2') return rawTimeMs + 2000;
  return rawTimeMs;
}

export function formatSolveTime(ms: number | null | undefined, penalty?: SolvePenalty): string {
  if (ms === null || ms === undefined) return '—';
  if (ms < 0 || penalty === 'DNF') return 'DNF';
  const totalCentis = Math.floor(ms / 10);
  const centis = totalCentis % 100;
  const totalSeconds = Math.floor(totalCentis / 100);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60);

  const centiStr = String(centis).padStart(2, '0');
  const suffix = penalty === '+2' ? '+' : '';
  if (minutes > 0) {
    return `${minutes}:${String(seconds).padStart(2, '0')}.${centiStr}${suffix}`;
  }
  return `${seconds}.${centiStr}${suffix}`;
}

/**
 * Computes WCA Trimmed Average of N (Ao5, Ao12, Ao50, Ao100).
 * Expects array of effective times (-1 for DNF) in chronological order (most recent last).
 */
export function computeTrimmedAverage(times: number[], n: number): number | null {
  if (times.length < n) return null;
  const slice = times.slice(times.length - n);
  const trimCount = n <= 12 ? 1 : Math.ceil(n * 0.05);
  const dnfs = slice.filter((t) => t < 0).length;
  if (dnfs > trimCount) return -1; // DNF average

  // Sort: valid times ascending, DNFs at the end (worst)
  const sorted = [...slice].sort((a, b) => {
    if (a < 0 && b < 0) return 0;
    if (a < 0) return 1;
    if (b < 0) return -1;
    return a - b;
  });

  const middle = sorted.slice(trimCount, n - trimCount);
  if (middle.some((t) => t < 0)) return -1;
  const sum = middle.reduce((acc, v) => acc + v, 0);
  return Math.round(sum / middle.length);
}

export interface TimerStatistics {
  totalSolves: number;
  validSolves: number;
  bestSingleMs: number | null;
  meanMs: number | null;
  currentAo5Ms: number | null;
  bestAo5Ms: number | null;
  currentAo12Ms: number | null;
  bestAo12Ms: number | null;
  currentAo50Ms: number | null;
  currentAo100Ms: number | null;
  ao5Series: { index: number; ao5: number | null; single: number }[];
}

export function calculateTimerStatistics(solvesChronological: SolveRecordLike[]): TimerStatistics {
  const times = solvesChronological.map((s) => s.effectiveTimeMs);
  const validTimes = times.filter((t) => t > 0);
  const bestSingleMs = validTimes.length > 0 ? Math.min(...validTimes) : null;
  const meanMs = validTimes.length > 0 ? Math.round(validTimes.reduce((a, b) => a + b, 0) / validTimes.length) : null;

  let bestAo5: number | null = null;
  let bestAo12: number | null = null;
  const ao5Series: { index: number; ao5: number | null; single: number }[] = [];

  for (let i = 0; i < times.length; i++) {
    const sub = times.slice(0, i + 1);
    const ao5 = computeTrimmedAverage(sub, 5);
    const ao12 = computeTrimmedAverage(sub, 12);
    if (ao5 !== null && ao5 > 0 && (bestAo5 === null || ao5 < bestAo5)) {
      bestAo5 = ao5;
    }
    if (ao12 !== null && ao12 > 0 && (bestAo12 === null || ao12 < bestAo12)) {
      bestAo12 = ao12;
    }
    ao5Series.push({
      index: i + 1,
      ao5: ao5 !== null && ao5 > 0 ? ao5 : null,
      single: times[i],
    });
  }

  return {
    totalSolves: solvesChronological.length,
    validSolves: validTimes.length,
    bestSingleMs,
    meanMs,
    currentAo5Ms: computeTrimmedAverage(times, 5),
    bestAo5Ms: bestAo5,
    currentAo12Ms: computeTrimmedAverage(times, 12),
    bestAo12Ms: bestAo12,
    currentAo50Ms: computeTrimmedAverage(times, 50),
    currentAo100Ms: computeTrimmedAverage(times, 100),
    ao5Series,
  };
}
