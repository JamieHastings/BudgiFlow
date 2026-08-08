import React from 'react';
import Svg, { Circle, Ellipse, Path, Line } from 'react-native-svg';

/**
 * Budgie — the BudgiFlow mascot.
 * A cartoon budgerigar (parakeet) drawn in SVG.
 *
 * ViewBox: 0 0 100 130
 * Colours match the app theme:
 *   - Body:  #43D9AD / #2DB08C  (accent teal)
 *   - Cere:  #7B7FF0            (blue — male budgie)
 *   - Cheek: #6C63FF            (app primary purple)
 *   - Beak:  #F4A628            (yellow-orange)
 */

interface Props {
  size?: number; // width in px; height = size * 1.3
}

export function BudgieAvatar({ size = 80 }: Props) {
  const w = size;
  const h = size * 1.3;

  return (
    <Svg viewBox="0 0 100 130" width={w} height={h}>

      {/* ── Tail feathers ─────────────────────────────── */}
      <Path
        d="M 34 112 Q 26 126 23 132 Q 36 120 42 117 Z"
        fill="#2DB08C"
      />
      <Path
        d="M 50 116 Q 49 130 50 134 Q 51 130 50 116 Z"
        fill="#2DB08C"
        opacity={0.75}
      />
      <Path
        d="M 66 112 Q 74 126 77 132 Q 64 120 58 117 Z"
        fill="#2DB08C"
      />

      {/* ── Body ──────────────────────────────────────── */}
      <Ellipse cx={50} cy={90} rx={24} ry={27} fill="#43D9AD" />

      {/* Wing shading — left */}
      <Path
        d="M 26 80 Q 20 93 23 108 Q 32 99 34 82 Z"
        fill="#2DB08C"
        opacity={0.65}
      />
      {/* Wing shading — right */}
      <Path
        d="M 74 80 Q 80 93 77 108 Q 68 99 66 82 Z"
        fill="#2DB08C"
        opacity={0.65}
      />
      {/* Chest highlight */}
      <Path
        d="M 42 73 Q 50 71 58 73 Q 54 96 50 103 Q 46 96 42 73 Z"
        fill="#7EECD0"
        opacity={0.35}
      />

      {/* ── Head ──────────────────────────────────────── */}
      <Circle cx={50} cy={39} r={28} fill="#5BDDB6" />

      {/* Head top-shading (darker cap) */}
      <Path
        d="M 22 39 Q 22 14 50 12 Q 78 14 78 39 Q 68 29 50 27 Q 32 29 22 39 Z"
        fill="#2DB08C"
        opacity={0.30}
      />

      {/* ── Crown feathers ────────────────────────────── */}
      <Path d="M 38 13 Q 35 2 40 0 Q 44 6 41 13 Z" fill="#43D9AD" />
      <Path d="M 46 12 Q 46 1 51 0 Q 55 5 53 12 Z" fill="#2DB08C" />
      <Path d="M 56 13 Q 57 2 62 3 Q 60 9 58 14 Z" fill="#43D9AD" />

      {/* ── Left eye ──────────────────────────────────── */}
      <Circle cx={36} cy={34} r={9}   fill="#FFFFFF" />
      <Circle cx={36} cy={34} r={6.5} fill="#89CFF0" />
      <Circle cx={37} cy={34} r={4.5} fill="#1A1A2E" />
      {/* catchlight */}
      <Circle cx={39} cy={31} r={1.5} fill="#FFFFFF" />

      {/* ── Right eye ─────────────────────────────────── */}
      <Circle cx={64} cy={34} r={9}   fill="#FFFFFF" />
      <Circle cx={64} cy={34} r={6.5} fill="#89CFF0" />
      <Circle cx={65} cy={34} r={4.5} fill="#1A1A2E" />
      <Circle cx={67} cy={31} r={1.5} fill="#FFFFFF" />

      {/* ── Cere (fleshy part above beak, blue = male) ── */}
      <Ellipse cx={50} cy={51} rx={8} ry={4.5} fill="#7B7FF0" />
      <Ellipse cx={46} cy={50} rx={2.5} ry={1.8} fill="#6C63FF" opacity={0.55} />
      <Ellipse cx={54} cy={50} rx={2.5} ry={1.8} fill="#6C63FF" opacity={0.55} />

      {/* ── Beak ─────────────────────────────────────── */}
      {/* Upper mandible */}
      <Path
        d="M 43 54 L 57 54 Q 56 63 50 65 Q 44 63 43 54 Z"
        fill="#F4A628"
      />
      {/* Lower mandible */}
      <Path
        d="M 44 58 L 56 58 Q 55 64 50 65 Q 45 64 44 58 Z"
        fill="#D4871A"
      />
      {/* Centre ridge */}
      <Line x1={50} y1={54} x2={50} y2={65} stroke="#C07010" strokeWidth={0.8} />

      {/* ── Left cheek patches (3 purple spots) ───────── */}
      <Circle cx={22} cy={47} r={3.2} fill="#6C63FF" />
      <Circle cx={19} cy={54} r={3.2} fill="#6C63FF" />
      <Circle cx={26} cy={57} r={3.2} fill="#6C63FF" />

      {/* ── Right cheek patches ───────────────────────── */}
      <Circle cx={78} cy={47} r={3.2} fill="#6C63FF" />
      <Circle cx={81} cy={54} r={3.2} fill="#6C63FF" />
      <Circle cx={74} cy={57} r={3.2} fill="#6C63FF" />

    </Svg>
  );
}
