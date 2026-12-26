import { useState } from 'react';
import type { GameDto } from '@multigame/shared';

interface GameArtworkProps {
  game: GameDto;
  className?: string;
}

function GeometricFallback({ slug }: { slug: string }) {
  switch (slug) {
    case 'tic-tac-toe':
      return (
        <div className="relative flex h-full w-full items-center justify-center bg-[#101626]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(118,87,255,0.22),transparent_70%)]" />
          <svg viewBox="0 0 240 180" className="relative h-36 w-48" aria-hidden="true">
            <line x1="90" y1="22" x2="90" y2="158" stroke="#2D3B59" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="150" y1="22" x2="150" y2="158" stroke="#2D3B59" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="38" y1="68" x2="202" y2="68" stroke="#2D3B59" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="38" y1="114" x2="202" y2="114" stroke="#2D3B59" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M52 34 L76 56 M76 34 L52 56" stroke="#7657FF" strokeWidth="5" strokeLinecap="round" />
            <path d="M108 80 L132 102 M132 80 L108 102" stroke="#7657FF" strokeWidth="5" strokeLinecap="round" />
            <path d="M164 126 L188 148 M188 126 L164 148" stroke="#7657FF" strokeWidth="5" strokeLinecap="round" />
            <line x1="48" y1="30" x2="192" y2="152" stroke="#36D9E8" strokeWidth="2" strokeDasharray="5 5" opacity="0.65" />
            <circle cx="120" cy="45" r="12" fill="none" stroke="#258BFF" strokeWidth="4.5" />
            <circle cx="64" cy="137" r="12" fill="none" stroke="#258BFF" strokeWidth="4.5" />
          </svg>
        </div>
      );
    case 'snake':
      return (
        <div className="relative flex h-full w-full items-center justify-center bg-[#0C1322]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_65%_40%,rgba(54,217,232,0.16),transparent_70%)]" />
          <svg viewBox="0 0 240 180" className="relative h-36 w-48" aria-hidden="true">
            {Array.from({ length: 7 }).map((_, r) =>
              Array.from({ length: 10 }).map((__, c) => (
                <rect key={`${r}-${c}`} x={28 + c * 18} y={24 + r * 18} width="14" height="14" rx="3" fill="#151E30" />
              )),
            )}
            <rect x="64" y="96" width="14" height="14" rx="3" fill="#523AC8" />
            <rect x="82" y="96" width="14" height="14" rx="3" fill="#6448EB" />
            <rect x="100" y="96" width="14" height="14" rx="3" fill="#7657FF" />
            <rect x="100" y="78" width="14" height="14" rx="3" fill="#7657FF" />
            <rect x="100" y="60" width="14" height="14" rx="3" fill="#258BFF" />
            <rect x="118" y="60" width="14" height="14" rx="3" fill="#258BFF" />
            <rect x="136" y="60" width="14" height="14" rx="3" fill="#36D9E8" />
            <circle cx="179" cy="67" r="6" fill="#28C98A" />
          </svg>
        </div>
      );
    case 'sudoku':
      return (
        <div className="relative flex h-full w-full items-center justify-center bg-[#101626]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_35%_65%,rgba(118,87,255,0.16),transparent_70%)]" />
          <div className="relative grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-[#151E30] p-2.5 font-mono text-sm tabular-nums">
            {['5', '3', '·', '6', '·', '9', '·', '8', '4'].map((val, idx) => (
              <div
                key={idx}
                className={`flex h-9 w-9 items-center justify-center rounded-lg border text-base font-medium ${
                  val === '·'
                    ? 'border-white/5 bg-[#080B14] text-[#4E5E7A]'
                    : idx === 4 || idx === 7
                      ? 'border-[#7657FF]/50 bg-[#7657FF]/20 text-[#36D9E8]'
                      : 'border-white/10 bg-[#101626] text-[#F5F7FF]'
                }`}
              >
                {val}
              </div>
            ))}
          </div>
        </div>
      );
    case '2048':
      return (
        <div className="relative flex h-full w-full items-center justify-center bg-[#101626]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_60%_60%,rgba(37,139,255,0.2),transparent_65%)]" />
          <div className="relative grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-[#151E30] p-2.5 font-display font-semibold tabular-nums">
            {[
              { v: '16', c: 'bg-[#1D2A44] text-[#F5F7FF]' },
              { v: '64', c: 'bg-[#293B6B] text-[#F5F7FF]' },
              { v: '128', c: 'bg-[#258BFF]/75 text-[#F5F7FF]' },
              { v: '256', c: 'bg-[#5A42DB] text-[#F5F7FF]' },
              { v: '512', c: 'bg-[#258BFF] text-[#F5F7FF]' },
              { v: '2048', c: 'bg-[#7657FF] text-[#F5F7FF]' },
            ].map((tile) => (
              <div key={tile.v} className={`flex h-11 w-12 items-center justify-center rounded-lg text-xs tracking-tight ${tile.c}`}>
                {tile.v}
              </div>
            ))}
          </div>
        </div>
      );
    case 'arrow-puzzle':
      return (
        <div className="relative flex h-full w-full items-center justify-center bg-[#0C1322]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_45%_45%,rgba(54,217,232,0.18),transparent_70%)]" />
          <div className="relative grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-[#151E30] p-3">
            {['→', '↑', '→', '↓', '←', '↑', '←', '↓', '→'].map((glyph, idx) => (
              <div
                key={idx}
                className={`flex h-9 w-9 items-center justify-center rounded-lg border font-display text-lg font-bold ${
                  idx % 4 === 0
                    ? 'border-[#36D9E8]/55 bg-[#36D9E8]/15 text-[#36D9E8]'
                    : idx % 3 === 0
                      ? 'border-[#F5B841]/50 bg-[#F5B841]/15 text-[#FDE68A]'
                      : idx % 2 === 0
                        ? 'border-[#7657FF]/50 bg-[#7657FF]/15 text-[#C4B5FD]'
                        : 'border-[#28C98A]/50 bg-[#28C98A]/15 text-[#6EE7B7]'
                }`}
              >
                {glyph}
              </div>
            ))}
          </div>
        </div>
      );
    case 'block-blaster':
      return (
        <div className="relative flex h-full w-full items-center justify-center bg-[#0E1424]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_55%_45%,rgba(245,184,65,0.18),transparent_70%)]" />
          <div className="relative grid grid-cols-4 gap-1.5 rounded-xl border border-white/10 bg-[#151E30] p-3">
            {[1, 1, 2, 0, 1, 3, 2, 2, 4, 3, 3, 5, 0, 4, 4, 5].map((c, idx) => (
              <div
                key={idx}
                className={`h-7 w-7 rounded-md border ${
                  c === 1
                    ? 'border-[#FCA5A5]/60 bg-[#EF4444]'
                    : c === 2
                      ? 'border-[#93C5FD]/60 bg-[#3B82F6]'
                      : c === 3
                        ? 'border-[#86EFAC]/60 bg-[#22C55E]'
                        : c === 4
                          ? 'border-[#FDE68A]/60 bg-[#F5B841]'
                          : c === 5
                            ? 'border-[#D8B4FE]/60 bg-[#A855F7]'
                            : 'border-white/5 bg-[#080B14]'
                }`}
              />
            ))}
          </div>
        </div>
      );
    case 'bubble-shooter':
      return (
        <div className="relative flex h-full w-full items-center justify-center bg-[#0B1221]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(168,85,247,0.22),transparent_70%)]" />
          <svg viewBox="0 0 240 180" className="relative h-36 w-48" aria-hidden="true">
            {[
              [60, 42, '#EF4444'],
              [96, 42, '#EF4444'],
              [132, 42, '#3B82F6'],
              [168, 42, '#22C55E'],
              [78, 72, '#F5B841'],
              [114, 72, '#A855F7'],
              [150, 72, '#06B6D4'],
              [96, 102, '#EF4444'],
              [132, 102, '#22C55E'],
              [120, 146, '#3B82F6'],
            ].map(([cx, cy, fill], i) => (
              <g key={i}>
                <circle cx={Number(cx)} cy={Number(cy)} r="16" fill={String(fill)} opacity="0.92" />
                <circle cx={Number(cx) - 5} cy={Number(cy) - 5} r="4.5" fill="#FFFFFF" opacity="0.55" />
              </g>
            ))}
            <line x1="120" y1="146" x2="132" y2="54" stroke="#36D9E8" strokeWidth="2" strokeDasharray="5 6" opacity="0.7" />
          </svg>
        </div>
      );
    case 'merge-block':
      return (
        <div className="relative flex h-full w-full items-center justify-center bg-[#0D1426]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(54,217,232,0.18),transparent_70%)]" />
          <div className="relative grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-[#151E30] p-3 font-display font-bold tabular-nums">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#3B82F6]/50 bg-[#1F3561] text-sm text-[#DBEAFE]">
              4
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#36D9E8]/60 bg-[#0F4C5C] text-sm text-[#CFFAFE] ring-2 ring-[#F5B841]/70">
              8
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#36D9E8]/60 bg-[#0F4C5C] text-sm text-[#CFFAFE] ring-2 ring-[#F5B841]/70">
              8
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#28C98A]/65 bg-[#166534] text-sm text-[#DCFCE7]">
              16
            </div>
          </div>
        </div>
      );
    case 'quiz':
    default:
      return (
        <div className="relative flex h-full w-full items-center justify-center bg-[#101626]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(37,139,255,0.2),transparent_68%)]" />
          <div className="relative w-48 space-y-2 rounded-xl border border-white/10 bg-[#151E30] p-3.5">
            <div className="h-2 w-28 rounded-full bg-white/25" />
            <div className="h-2 w-36 rounded-full bg-white/12" />
            <div className="grid grid-cols-2 gap-1.5 pt-2">
              <div className="flex h-7 items-center justify-center rounded-md border border-[#36D9E8]/50 bg-[#258BFF]/20 font-mono text-[11px] text-[#36D9E8]">A</div>
              <div className="flex h-7 items-center justify-center rounded-md border border-white/10 bg-[#101626] font-mono text-[11px] text-[#9AA7BC]">B</div>
              <div className="flex h-7 items-center justify-center rounded-md border border-white/10 bg-[#101626] font-mono text-[11px] text-[#9AA7BC]">C</div>
              <div className="flex h-7 items-center justify-center rounded-md border border-white/10 bg-[#101626] font-mono text-[11px] text-[#9AA7BC]">D</div>
            </div>
          </div>
        </div>
      );
  }
}

export function GameArtwork({ game, className = '' }: GameArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (game.coverImage && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#101626] ${className}`}>
        <img
          src={game.coverImage}
          alt={`${game.name} artwork`}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#151E30]/85 via-transparent to-transparent" />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <GeometricFallback slug={game.slug} />
    </div>
  );
}
