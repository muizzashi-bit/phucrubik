import React from 'react';
import { CubeState, FACE_HEX, FaceColor } from '../lib/rubikEngine';

export function BrandLogo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg width="30" height="30" viewBox="0 0 36 36" fill="none" aria-hidden="true" className="shrink-0">
        <rect x="2" y="2" width="32" height="32" rx="7" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
        {/* 3x3 micro grid stylized as letter P */}
        <rect x="7" y="7" width="6" height="6" rx="1.2" fill="#0F172A" />
        <rect x="15" y="7" width="6" height="6" rx="1.2" fill="#7C3AED" />
        <rect x="23" y="7" width="6" height="6" rx="1.2" fill="#0EA5E9" />
        <rect x="7" y="15" width="6" height="6" rx="1.2" fill="#0F172A" />
        <rect x="15" y="15" width="6" height="6" rx="1.2" fill="#8B5CF6" />
        <rect x="23" y="15" width="6" height="6" rx="1.2" fill="#10B981" />
        <rect x="7" y="23" width="6" height="6" rx="1.2" fill="#0F172A" />
        <rect x="15" y="23" width="6" height="6" rx="1.2" fill="#E2E8F0" />
        <rect x="23" y="23" width="6" height="6" rx="1.2" fill="#E2E8F0" />
      </svg>
      <span className="font-display text-lg font-bold tracking-tight text-slate-900">
        PHUC<span className="text-violet-600">RUBIK</span>WEB
      </span>
    </span>
  );
}

function StickerGrid({
  face,
  x,
  y,
  cellSize,
  gap,
}: {
  face: FaceColor[];
  x: number;
  y: number;
  cellSize: number;
  gap: number;
}) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      {face.map((color, idx) => {
        const row = Math.floor(idx / 3);
        const col = idx % 3;
        return (
          <rect
            key={idx}
            x={col * (cellSize + gap)}
            y={row * (cellSize + gap)}
            width={cellSize}
            height={cellSize}
            rx={2}
            fill={FACE_HEX[color]}
            stroke="#475569"
            strokeWidth={0.9}
          />
        );
      })}
    </g>
  );
}

/**
 * Unfolded 2D 3x3 Rubik's Cube Net accurately reflecting Scramble/Algorithm state.
 * Layout:
 *       [U]
 *   [L] [F] [R] [B]
 *       [D]
 */
export function CubeNet2D({
  state,
  cellSize = 14,
  className = '',
}: {
  state: CubeState;
  cellSize?: number;
  className?: string;
}) {
  const gap = 2;
  const faceSize = cellSize * 3 + gap * 2;
  const faceGap = 5;
  const step = faceSize + faceGap;
  const totalW = step * 4 - faceGap + 8;
  const totalH = step * 3 - faceGap + 8;

  return (
    <svg
      viewBox={`0 0 ${totalW} ${totalH}`}
      className={`w-full h-auto max-w-[300px] select-none ${className}`}
      role="img"
      aria-label="Mô phỏng trạng thái Rubik 3x3 theo công thức"
    >
      <StickerGrid face={state.U} x={4 + step} y={4} cellSize={cellSize} gap={gap} />
      <StickerGrid face={state.L} x={4} y={4 + step} cellSize={cellSize} gap={gap} />
      <StickerGrid face={state.F} x={4 + step} y={4 + step} cellSize={cellSize} gap={gap} />
      <StickerGrid face={state.R} x={4 + step * 2} y={4 + step} cellSize={cellSize} gap={gap} />
      <StickerGrid face={state.B} x={4 + step * 3} y={4 + step} cellSize={cellSize} gap={gap} />
      <StickerGrid face={state.D} x={4 + step} y={4 + step * 2} cellSize={cellSize} gap={gap} />
    </svg>
  );
}

/**
 * 3D Isometric Rubik 3x3 Viewer (shows U, F, R faces simultaneously with clean perspective).
 */
export function CubeIsometric3D({
  state,
  size = 190,
  className = '',
}: {
  state: CubeState;
  size?: number;
  className?: string;
}) {
  // Isometric projection vectors
  // Center vertex at (110, 105)
  const cx = 110;
  const cy = 105;
  const s = 26; // sticker step
  const dxR = 0.866 * s; // cos(30)
  const dyR = -0.5 * s; // -sin(30)
  const dxL = -0.866 * s;
  const dyL = -0.5 * s;
  const dyDown = s;

  const pad = 0.08;
  const quad = (
    p0: [number, number],
    u: [number, number],
    v: [number, number],
    row: number,
    col: number,
    fill: string
  ) => {
    const r0 = row + pad;
    const r1 = row + 1 - pad;
    const c0 = col + pad;
    const c1 = col + 1 - pad;
    const pt = (cc: number, rr: number): string =>
      `${(p0[0] + cc * u[0] + rr * v[0]).toFixed(1)},${(p0[1] + cc * u[1] + rr * v[1]).toFixed(1)}`;
    const points = `${pt(c0, r0)} ${pt(c1, r0)} ${pt(c1, r1)} ${pt(c0, r1)}`;
    return <polygon points={points} fill={fill} stroke="#334155" strokeWidth="1.4" strokeLinejoin="round" />;
  };

  // Top origin (back corner of U)
  const uOrigin: [number, number] = [cx, cy - 3 * s];
  // Front face origin (top-left corner of F)
  const fOrigin: [number, number] = [cx + 3 * dxL, cy + 3 * dyL];
  // Right face origin (top-left corner of R = top-center)
  const rOrigin: [number, number] = [cx, cy];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 220 220"
      className={`select-none ${className}`}
      role="img"
      aria-label="Khối Rubik 3x3 3D"
    >
      {/* U face: col goes right-down (+dxR, -dyR? Wait: from back corner, col goes toward R (+dxR, +0.5s), row goes toward F (+dxL, +0.5s)) */}
      {state.U.map((c, idx) => {
        const row = Math.floor(idx / 3);
        const col = idx % 3;
        return (
          <React.Fragment key={`U-${idx}`}>
            {quad(uOrigin, [dxR, -dyR], [dxL, -dyL], row, col, FACE_HEX[c])}
          </React.Fragment>
        );
      })}
      {/* F face: col goes from left edge to center (-dxL, -dyL) = (0.866s, 0.5s), row goes straight down */}
      {state.F.map((c, idx) => {
        const row = Math.floor(idx / 3);
        const col = idx % 3;
        return (
          <React.Fragment key={`F-${idx}`}>
            {quad(fOrigin, [-dxL, -dyL], [0, dyDown], row, col, FACE_HEX[c])}
          </React.Fragment>
        );
      })}
      {/* R face: col goes from center to right (+dxR, +dyR), row goes straight down */}
      {state.R.map((c, idx) => {
        const row = Math.floor(idx / 3);
        const col = idx % 3;
        return (
          <React.Fragment key={`R-${idx}`}>
            {quad(rOrigin, [dxR, dyR], [0, dyDown], row, col, FACE_HEX[c])}
          </React.Fragment>
        );
      })}
    </svg>
  );
}

/**
 * Top-down Last Layer (OLL / PLL) recognition diagram from exact CubeState.
 */
export function LastLayerTopView({
  state,
  size = 112,
}: {
  state: CubeState;
  size?: number;
}) {
  const s = 22;
  const bar = 6;
  const ox = 16;
  const oy = 16;

  return (
    <svg width={size} height={size} viewBox="0 0 104 104" className="select-none shrink-0" role="img" aria-label="Sơ đồ tầng cuối 3x3">
      {/* U Face 3x3 */}
      {state.U.map((c, idx) => {
        const r = Math.floor(idx / 3);
        const col = idx % 3;
        return (
          <rect
            key={`u-${idx}`}
            x={ox + col * (s + 2)}
            y={oy + r * (s + 2)}
            width={s}
            height={s}
            rx={2}
            fill={FACE_HEX[c]}
            stroke="#475569"
            strokeWidth={1}
          />
        );
      })}
      {/* Top edge bars (B face row 0 reversed: B[2], B[1], B[0]) */}
      {[state.B[2], state.B[1], state.B[0]].map((c, i) => (
        <rect key={`b-${i}`} x={ox + i * (s + 2)} y={oy - bar - 3} width={s} height={bar} rx={1.5} fill={FACE_HEX[c]} stroke="#475569" strokeWidth={0.5} />
      ))}
      {/* Bottom edge bars (F face row 0: F[0], F[1], F[2]) */}
      {[state.F[0], state.F[1], state.F[2]].map((c, i) => (
        <rect key={`f-${i}`} x={ox + i * (s + 2)} y={oy + 3 * (s + 2) + 1} width={s} height={bar} rx={1.5} fill={FACE_HEX[c]} stroke="#475569" strokeWidth={0.5} />
      ))}
      {/* Left edge bars (L face row 0: L[0], L[1], L[2]) */}
      {[state.L[0], state.L[1], state.L[2]].map((c, i) => (
        <rect key={`l-${i}`} x={ox - bar - 3} y={oy + i * (s + 2)} width={bar} height={s} rx={1.5} fill={FACE_HEX[c]} stroke="#475569" strokeWidth={0.5} />
      ))}
      {/* Right edge bars (R face row 0 reversed: R[2], R[1], R[0]) */}
      {[state.R[2], state.R[1], state.R[0]].map((c, i) => (
        <rect key={`r-${i}`} x={ox + 3 * (s + 2) + 1} y={oy + i * (s + 2)} width={bar} height={s} rx={1.5} fill={FACE_HEX[c]} stroke="#475569" strokeWidth={0.5} />
      ))}
    </svg>
  );
}
