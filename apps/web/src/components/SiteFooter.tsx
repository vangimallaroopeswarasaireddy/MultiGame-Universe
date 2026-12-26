import { useState } from 'react';
import { Shield, Smartphone, X } from 'lucide-react';
import { BrandMark, type AppRoute } from './ui/DesignSystem';

interface SiteFooterProps {
  onNavigate: (route: AppRoute) => void;
}

type InfoModalKey = 'about' | 'privacy' | 'android' | null;

const INFO_CONTENT: Record<
  Exclude<InfoModalKey, null>,
  { title: string; subtitle: string; points: string[] }
> = {
  about: {
    title: 'About MultiGame Universe',
    subtitle: 'Full-Stack Web & Android Gaming Platform',
    points: [
      'Built as a pnpm + Turborepo monorepo: React 19 + Vite + Tailwind CSS (Web), React Native + Expo SDK 53 (Android only), NestJS + Socket.IO (API), and PostgreSQL + Prisma (Database).',
      'All 14 games are now playable on Web (Chess, Ludo, Tic Tac Toe, Carrom, Snake, Prism Cards, Sudoku, 2048, Quiz, Pool / Billiards, Arrow Puzzle, Block Blaster, Bubble Shooter HD 3, and Merge Block). Tic Tac Toe also supports server-authoritative Online 1v1 with ELO/XP persistence and native Android play.',
      'MultiGame Universe keeps development transparent — only titles backed by real engines, interactive UI, and automated tests are marked Playable.',
    ],
  },
  privacy: {
    title: 'Privacy & Security',
    subtitle: 'Web & Android · Google OAuth 2.0',
    points: [
      'Authentication uses Google Sign-In verified cryptographically on the NestJS server via google-auth-library — no passwords are stored and no login is ever simulated.',
      'Sessions use random 256-bit opaque tokens stored strictly as SHA-256 hashes inside PostgreSQL, with immediate revocation on sign-out.',
      'Web keeps session tokens in sessionStorage (cleared when the tab closes); Android stores tokens in hardware-backed expo-secure-store.',
      'Zero third-party advertising trackers and zero paid services are enabled.',
    ],
  },
  android: {
    title: 'Android Companion App',
    subtitle: 'React Native + Expo SDK 53 (Android ONLY)',
    points: [
      'No hosted APK download is published yet during active milestone development.',
      'Run locally on an Android Emulator or physical Android device with: pnpm dev:mobile (API base defaults to http://10.0.2.2:3000/api/v1).',
      'Build profiles for internal APK (preview) and Play Store AAB (production) are configured in apps/mobile/eas.json.',
      'iOS and Apple Sign-In are intentionally excluded from this platform.',
    ],
  },
};

export function SiteFooter({ onNavigate }: SiteFooterProps) {
  const [infoModal, setInfoModal] = useState<InfoModalKey>(null);

  return (
    <>
      <footer className="relative overflow-hidden border-t border-white/8 bg-[#070A12]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(40%_65%_at_12%_15%,rgba(54,217,232,0.08),transparent_70%),radial-gradient(35%_55%_at_88%_85%,rgba(118,87,255,0.08),transparent_70%)]"
        />

        <div className="relative mx-auto max-w-6xl px-6 pt-14 pb-10">
          <div className="grid gap-10 md:grid-cols-12">
            {/* Column 1: Brand & Creator Identity */}
            <div className="space-y-4 md:col-span-5">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="inline-flex items-center gap-2.5 text-left font-display text-xl font-bold tracking-tight text-[#F5F7FF] focus-visible:outline-2 focus-visible:outline-[#36D9E8]"
              >
                <BrandMark className="h-6 w-6 shrink-0" />
                <span>MultiGame Universe</span>
              </button>

              <p className="max-w-sm text-sm leading-relaxed text-[#9AA7BC]">
                Real-time multi-platform gaming ecosystem across Web and Android. Host live
                lobbies, challenge minimax AI, and climb server-verified leaderboards.
              </p>

              <div className="space-y-1 pt-2 text-xs leading-relaxed text-[#9AA7BC]">
                <p className="text-[#D8E0F0]">
                  Created &amp; developed by{' '}
                  <a
                    href="https://github.com/vangimallaroopeswarasaireddy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#F5F7FF] underline decoration-white/35 underline-offset-4 transition-colors hover:text-[#36D9E8] hover:decoration-[#36D9E8]"
                  >
                    Vangimalla Roopeswara Sai Reddy
                  </a>
                </p>
                <p>Amrita Vishwa Vidyapeetham, Chennai · B.Tech CSE (Graduation Year: 2028)</p>
                <p>Full-Stack Web and Android Application</p>
                <p className="pt-2 font-mono text-[11px] tracking-wider text-[#6B7A94] uppercase">
                  © {new Date().getFullYear()} MultiGame Universe · Open-Source First
                </p>
              </div>
            </div>

            {/* Column 2: Platform */}
            <div className="space-y-4 md:col-span-2">
              <h2 className="font-mono text-[11px] font-semibold tracking-widest text-[#F5F7FF] uppercase">
                Platform
              </h2>
              <ul className="space-y-2.5 text-sm text-[#9AA7BC]">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('home')}
                    className="transition-colors hover:text-[#F5F7FF]"
                  >
                    Home
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('games')}
                    className="transition-colors hover:text-[#F5F7FF]"
                  >
                    Game Library
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('play-tic-tac-toe')}
                    className="transition-colors hover:text-[#F5F7FF]"
                  >
                    Tic Tac Toe
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('rooms')}
                    className="transition-colors hover:text-[#F5F7FF]"
                  >
                    Draft Lobby
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('rankings')}
                    className="transition-colors hover:text-[#F5F7FF]"
                  >
                    Rankings
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('tournaments')}
                    className="transition-colors hover:text-[#F5F7FF]"
                  >
                    Tournaments
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('friends')}
                    className="transition-colors hover:text-[#F5F7FF]"
                  >
                    Friends
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('achievements')}
                    className="transition-colors hover:text-[#F5F7FF]"
                  >
                    Achievements
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('history')}
                    className="transition-colors hover:text-[#F5F7FF]"
                  >
                    Match History
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 3: Resources & Security */}
            <div className="space-y-4 md:col-span-2">
              <h2 className="font-mono text-[11px] font-semibold tracking-widest text-[#F5F7FF] uppercase">
                Resources
              </h2>
              <ul className="space-y-2.5 text-sm text-[#9AA7BC]">
                <li>
                  <button
                    type="button"
                    onClick={() => setInfoModal('about')}
                    className="transition-colors hover:text-[#F5F7FF]"
                  >
                    About Platform
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setInfoModal('privacy')}
                    className="transition-colors hover:text-[#F5F7FF]"
                  >
                    Privacy &amp; Security
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('profile')}
                    className="transition-colors hover:text-[#F5F7FF]"
                  >
                    Player Profile
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="transition-colors hover:text-[#F5F7FF]"
                  >
                    Google Sign-In
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 4: Developer & Companion */}
            <div className="space-y-4 md:col-span-3">
              <h2 className="font-mono text-[11px] font-semibold tracking-widest text-[#F5F7FF] uppercase">
                Connect &amp; Build
              </h2>
              <ul className="space-y-3 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => setInfoModal('privacy')}
                    className="inline-flex items-center gap-2 text-[#9AA7BC] transition-colors hover:text-[#F5F7FF]"
                  >
                    <Shield className="h-4 w-4 text-[#F5B841]" aria-hidden="true" />
                    <span>Security Architecture</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setInfoModal('android')}
                    className="inline-flex items-center gap-2 font-medium text-[#36D9E8] transition-colors hover:text-[#F5F7FF]"
                  >
                    <Smartphone className="h-4 w-4" aria-hidden="true" />
                    <span>Android Expo App Guide</span>
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 space-y-2 border-t border-white/8 pt-6 text-xs leading-relaxed text-[#6B7A94]">
            <p>
              <span className="font-semibold text-[#D8E0F0]">Platform Notice:</span> MultiGame
              Universe is an independent full-stack gaming platform developed for Web and
              Android only (no iOS or Apple Sign-In). Prism Cards uses 100% original branding
              and artwork. Only games with completed engines, server validation, and automated
              tests are marked Playable; all others remain honestly marked Planned.
            </p>
            <p>
              Built with open-source tooling — React, Vite, Tailwind CSS, Expo, NestJS,
              Socket.IO, PostgreSQL, and Prisma.
            </p>
          </div>
        </div>
      </footer>

      {infoModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#080B14]/80 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="footer-info-title"
          onClick={() => setInfoModal(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-white/12 bg-[#151E30] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] font-semibold tracking-wider text-[#36D9E8] uppercase">
                  {INFO_CONTENT[infoModal].subtitle}
                </p>
                <h3
                  id="footer-info-title"
                  className="mt-1 font-display text-xl font-semibold text-[#F5F7FF]"
                >
                  {INFO_CONTENT[infoModal].title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                aria-label="Close dialog"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/12 text-[#9AA7BC] transition-colors hover:bg-white/5 hover:text-[#F5F7FF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="mt-5 space-y-2.5 text-sm leading-relaxed text-[#D8E0F0]">
              {INFO_CONTENT[infoModal].points.map((pt, idx) => (
                <li key={idx} className="flex gap-2.5">
                  <span className="mt-0.5 text-[#F5B841]" aria-hidden="true">
                    •
                  </span>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
