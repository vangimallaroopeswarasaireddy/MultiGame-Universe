import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Home, Gamepad2, Users, Trophy, User } from 'lucide-react';
import { STATUS_META } from '@multigame/design-system';
import type { GameDto } from '@multigame/shared';

export type AppRoute =
  | 'home'
  | 'games'
  | 'play-chess'
  | 'play-ludo'
  | 'play-tic-tac-toe'
  | 'play-carrom'
  | 'play-snake'
  | 'play-prism-cards'
  | 'play-sudoku'
  | 'play-2048'
  | 'play-quiz'
  | 'play-pool'
  | 'play-arrow-puzzle'
  | 'play-block-blaster'
  | 'play-bubble-shooter'
  | 'play-merge-block'
  | 'rooms'
  | 'rankings'
  | 'tournaments'
  | 'friends'
  | 'achievements'
  | 'history'
  | 'profile'
  | 'login'
  | 'admin';

export const STATUS_DISPLAY: Record<GameDto['status'], { label: string; className: string }> = {
  playable: {
    label: STATUS_META.playable.label,
    className: STATUS_META.playable.tailwindText,
  },
  in_development: {
    label: STATUS_META.in_development.label,
    className: STATUS_META.in_development.tailwindText,
  },
  planned: {
    label: STATUS_META.planned.label,
    className: STATUS_META.planned.tailwindText,
  },
};

export function BrandMark({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" fill="none">
      <defs>
        <linearGradient id="mgBrandGrad" x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7657FF" />
          <stop offset="55%" stopColor="#258BFF" />
          <stop offset="100%" stopColor="#36D9E8" />
        </linearGradient>
      </defs>
      <path
        d="M16 3L27.2 9.5V22.5L16 29L4.8 22.5V9.5L16 3Z"
        stroke="url(#mgBrandGrad)"
        strokeWidth="2.2"
        strokeLinejoin="round"
        fill="#101626"
      />
      <path
        d="M11 19V13L16 17L21 13V19"
        stroke="#F5F7FF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#7657FF] text-[#F5F7FF] hover:bg-[#6746F0] active:scale-[0.99] focus-visible:outline-[#36D9E8]',
  secondary:
    'border border-white/12 bg-[#151E30] text-[#F5F7FF] hover:border-white/25 hover:bg-[#1B263C] focus-visible:outline-[#258BFF]',
  ghost:
    'text-[#9AA7BC] hover:bg-white/5 hover:text-[#F5F7FF] focus-visible:outline-[#7657FF]',
  danger:
    'border border-[#FF5C72]/35 bg-[#FF5C72]/10 text-[#FF5C72] hover:bg-[#FF5C72]/20 focus-visible:outline-[#FF5C72]',
};

const SIZE_STYLES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-11 px-6 text-sm',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap transition-[background-color,border-color,color,transform] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_STYLES[variant]} ${SIZE_STYLES[size]} ${className}`}
      {...rest}
    />
  );
}

export function SurfaceCard({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-white/8 bg-[#151E30] ${className}`}>{children}</div>
  );
}

export function SkeletonCard({ className = 'h-80' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-2xl border border-white/6 bg-[#101626] ${className}`}
    />
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="space-y-2.5 p-10 text-center sm:p-12">
      <p className="font-display text-base font-semibold text-[#F5F7FF]">{title}</p>
      <p className="mx-auto max-w-md text-sm leading-relaxed text-[#9AA7BC]">{description}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[#FF5C72]/35 bg-[#FF5C72]/10 px-4 py-3 text-sm text-[#FFC2CA]"
    >
      {message}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#080B14]/80 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-white/12 bg-[#151E30] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="confirm-dialog-title" className="font-display text-lg font-semibold text-[#F5F7FF]">
          {title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#9AA7BC]">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <Button variant="secondary" size="sm" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant="danger" size="sm" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

const MOBILE_TABS: Array<{ key: AppRoute; label: string; Icon: typeof Home }> = [
  { key: 'home', label: 'Home', Icon: Home },
  { key: 'games', label: 'Games', Icon: Gamepad2 },
  { key: 'rooms', label: 'Rooms', Icon: Users },
  { key: 'rankings', label: 'Rankings', Icon: Trophy },
  { key: 'profile', label: 'Profile', Icon: User },
];

export function MobileBottomNav({
  route,
  onNavigate,
}: {
  route: AppRoute;
  onNavigate: (next: AppRoute) => void;
}) {
  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#101626]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <div className="grid grid-cols-5">
        {MOBILE_TABS.map(({ key, label, Icon }) => {
          const active = route === key || (key === 'rankings' && route === 'tournaments');
          return (
            <button
              key={key}
              type="button"
              onClick={() => onNavigate(key)}
              className={`flex min-h-[54px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#36D9E8] ${
                active ? 'text-[#F5F7FF]' : 'text-[#9AA7BC]'
              }`}
            >
              <Icon
                className={`h-4 w-4 ${active ? 'text-[#36D9E8]' : 'text-[#9AA7BC]'}`}
                aria-hidden="true"
              />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
