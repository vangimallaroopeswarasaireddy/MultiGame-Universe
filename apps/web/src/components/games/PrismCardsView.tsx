import { useEffect, useState } from 'react';
import { ArrowLeft, Layers, RotateCcw } from 'lucide-react';
import {
  AI_BOT_NAMES,
  PRISM_SUITS,
  canPlayPrismCard,
  createPrismGameState,
  drawPrismCardAndPass,
  pickPrismBotAction,
  playPrismCard,
  serializePrismStateForViewer,
  type PrismCard,
  type PrismCardsState,
  type PrismSuit,
} from '@multigame/game-engines';
import { Button, SurfaceCard } from '../ui/DesignSystem';

const SUIT_BG: Record<PrismSuit | 'wild', string> = {
  crimson: 'bg-gradient-to-br from-[#DC2626] to-[#991B1B] border-[#FCA5A5]/50',
  sapphire: 'bg-gradient-to-br from-[#2563EB] to-[#1E3A8A] border-[#93C5FD]/50',
  emerald: 'bg-gradient-to-br from-[#059669] to-[#065F46] border-[#6EE7B7]/50',
  amber: 'bg-gradient-to-br from-[#D97706] to-[#92400E] border-[#FDE68A]/50',
  wild: 'bg-gradient-to-br from-[#7657FF] via-[#258BFF] to-[#F5B841] border-white/50',
};

const SUIT_CHIP: Record<PrismSuit, string> = {
  crimson: 'text-[#FCA5A5] bg-[#DC2626]/20 border-[#DC2626]/50',
  sapphire: 'text-[#93C5FD] bg-[#2563EB]/20 border-[#2563EB]/50',
  emerald: 'text-[#6EE7B7] bg-[#059669]/20 border-[#059669]/50',
  amber: 'text-[#FDE68A] bg-[#D97706]/20 border-[#D97706]/50',
};

function cardLabel(card: PrismCard): string {
  if (card.kind === 'number') return String(card.value);
  if (card.kind === 'skip') return '⊘';
  if (card.kind === 'reverse') return '⇄';
  if (card.kind === 'draw2') return '+2';
  if (card.kind === 'prism_draw4') return '+4';
  return '◈';
}

function cardSub(card: PrismCard): string {
  if (card.kind === 'number') return card.suit;
  if (card.kind === 'prism_wild') return 'WILD';
  if (card.kind === 'prism_draw4') return 'PRISM +4';
  return card.kind.toUpperCase();
}

export function PrismCardsView({
  playerName,
  onBack,
}: {
  playerName: string;
  onBack: () => void;
}) {
  const [state, setState] = useState<PrismCardsState>(() =>
    createPrismGameState([
      playerName || 'You',
      AI_BOT_NAMES[0],
      AI_BOT_NAMES[1],
      AI_BOT_NAMES[2],
    ]),
  );
  const [pendingWildId, setPendingWildId] = useState<string | null>(null);

  // Bot turn runner
  useEffect(() => {
    if (state.phase !== 'playing') return;
    const current = state.players[state.currentPlayerIndex];
    if (!current.isBot) return;

    const timer = window.setTimeout(() => {
      const action = pickPrismBotAction(state);
      setState((prev) =>
        action.type === 'draw'
          ? drawPrismCardAndPass(prev, current.id)
          : playPrismCard(prev, current.id, action.cardId, action.chosenSuit),
      );
    }, 650);

    return () => window.clearTimeout(timer);
  }, [state]);

  const view = serializePrismStateForViewer(state, 'p-0');
  const mySeat = view.players[0];
  const myHand = mySeat.hand ?? [];
  const isMyTurn = state.phase === 'playing' && view.currentPlayerIndex === 0;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const lower = e.key.toLowerCase();
      if (lower === 'd' && state.phase === 'playing' && state.currentPlayerIndex === 0) {
        e.preventDefault();
        setState((prev) => drawPrismCardAndPass(prev, 'p-0'));
      } else if (lower === 'r') {
        e.preventDefault();
        setPendingWildId(null);
        setState(
          createPrismGameState([
            playerName || 'You',
            AI_BOT_NAMES[0],
            AI_BOT_NAMES[1],
            AI_BOT_NAMES[2],
          ]),
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [playerName, state.phase, state.currentPlayerIndex]);

  const handleCardClick = (card: PrismCard) => {
    if (!isMyTurn) return;
    if (!canPlayPrismCard(card, view.topCard, view.activeSuit)) return;
    if (card.suit === 'wild') {
      setPendingWildId(card.id);
      return;
    }
    setState((prev) => playPrismCard(prev, 'p-0', card.id));
  };

  return (
    <section className="mg-page-enter mx-auto max-w-6xl space-y-4 px-6 py-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#101626] px-2.5 py-1.5 text-xs font-medium text-[#9AA7BC] hover:text-[#F5F7FF]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Games</span>
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold leading-tight text-[#F5F7FF]">
              Prism Cards
            </h1>
            <p className="text-xs text-[#9AA7BC]">
              Click a glowing card to play · <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">D</kbd> draw · <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">R</kbd> new deal
            </p>
          </div>
        </div>

        <Button
          size="sm"
          onClick={() => {
            setPendingWildId(null);
            setState(
              createPrismGameState([
                playerName || 'You',
                AI_BOT_NAMES[0],
                AI_BOT_NAMES[1],
                AI_BOT_NAMES[2],
              ]),
            );
          }}
        >
          <RotateCcw className="h-4 w-4" />
          <span>New deal</span>
        </Button>
      </div>

      {/* Opponents (card counts only — zero hidden card leakage) */}
      <div className="grid grid-cols-3 gap-3">
        {view.players.slice(1).map((opp, idx) => {
          const active = view.currentPlayerIndex === idx + 1 && view.phase === 'playing';
          return (
            <SurfaceCard
              key={opp.id}
              className={`flex items-center justify-between p-4 ${
                active ? 'border-[#F5B841] bg-[#F5B841]/10' : ''
              }`}
            >
              <div>
                <p className="font-display text-sm font-semibold text-[#F5F7FF]">{opp.name}</p>
                <p className="text-[11px] text-[#9AA7BC]">
                  {active ? 'Thinking...' : 'Bot seat'}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#0C1220] px-2.5 py-1 font-mono text-xs font-bold text-[#36D9E8] tabular-nums">
                <Layers className="h-3.5 w-3.5" />
                {opp.cardCount}
              </span>
            </SurfaceCard>
          );
        })}
      </div>

      {/* Table Center */}
      <SurfaceCard className="flex flex-col items-center justify-center gap-4 p-5">
        <p className="text-center text-sm font-medium text-[#D8E0F0]">{view.statusMessage}</p>

        <div className="flex flex-wrap items-center justify-center gap-6">
          <button
            type="button"
            disabled={!isMyTurn}
            onClick={() => setState((prev) => drawPrismCardAndPass(prev, 'p-0'))}
            className={`flex h-32 w-24 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-white/25 bg-[#0C1220] font-mono text-xs text-[#9AA7BC] transition-colors ${
              isMyTurn ? 'cursor-pointer hover:border-[#36D9E8] hover:text-[#F5F7FF]' : 'opacity-60'
            }`}
          >
            <Layers className="mb-1.5 h-5 w-5" />
            <span>DRAW (D)</span>
            <span className="mt-1 text-[10px]">{view.drawPileCount} left</span>
          </button>

          <div
            className={`flex h-32 w-24 flex-col items-center justify-between rounded-2xl border-2 p-2.5 text-[#F5F7FF] shadow-xl ${
              SUIT_BG[view.topCard.suit]
            }`}
          >
            <span className="self-start font-mono text-[10px] uppercase">
              {cardSub(view.topCard)}
            </span>
            <span className="font-display text-4xl font-bold">{cardLabel(view.topCard)}</span>
            <span className="self-end font-mono text-[10px] uppercase">
              {view.direction === 1 ? 'CW' : 'CCW'}
            </span>
          </div>

          <div className="space-y-2 text-center">
            <p className="font-mono text-[10px] tracking-widest text-[#9AA7BC] uppercase">
              Active suit
            </p>
            <span
              className={`inline-block rounded-full border px-3.5 py-1 font-mono text-xs font-bold uppercase ${
                SUIT_CHIP[view.activeSuit]
              }`}
            >
              {view.activeSuit}
            </span>
          </div>
        </div>

        {pendingWildId && (
          <div className="space-y-2 rounded-xl border border-white/15 bg-[#0C1220] p-4 text-center">
            <p className="text-xs font-semibold text-[#F5F7FF]">Choose active Prism suit:</p>
            <div className="flex flex-wrap justify-center gap-2">
              {PRISM_SUITS.map((suit) => (
                <button
                  key={suit}
                  type="button"
                  onClick={() => {
                    const id = pendingWildId;
                    setPendingWildId(null);
                    setState((prev) => playPrismCard(prev, 'p-0', id, suit));
                  }}
                  className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-bold uppercase ${SUIT_CHIP[suit]}`}
                >
                  {suit}
                </button>
              ))}
            </div>
          </div>
        )}
      </SurfaceCard>

      {/* Player Hand */}
      <SurfaceCard className="space-y-3 p-5">
        <div className="flex items-center justify-between">
          <p className="font-display text-sm font-semibold text-[#F5F7FF]">
            Your hand ({myHand.length} cards){' '}
            {myHand.length === 1 && (
              <span className="ml-2 rounded-full bg-[#F5B841]/20 px-2 py-0.5 font-mono text-[10px] text-[#F5B841]">
                LAST CARD!
              </span>
            )}
          </p>
          <span className={`font-mono text-xs ${isMyTurn ? 'text-[#28C98A]' : 'text-[#9AA7BC]'}`}>
            {view.phase === 'finished'
              ? view.winnerId === 'p-0'
                ? 'You won!'
                : 'Round finished'
              : isMyTurn
                ? 'Your turn — play a glowing card or draw'
                : 'Waiting for bots...'}
          </span>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {myHand.map((card) => {
            const playable = isMyTurn && canPlayPrismCard(card, view.topCard, view.activeSuit);
            return (
              <button
                key={card.id}
                type="button"
                disabled={!playable}
                onClick={() => handleCardClick(card)}
                className={`flex h-28 w-20 flex-col items-center justify-between rounded-xl border-2 p-2.5 text-[#F5F7FF] transition-transform ${
                  SUIT_BG[card.suit]
                } ${
                  playable
                    ? 'cursor-pointer ring-2 ring-[#F5B841]/70 hover:-translate-y-1.5'
                    : 'cursor-default opacity-50'
                }`}
              >
                <span className="self-start font-mono text-[9px] uppercase">
                  {cardSub(card)}
                </span>
                <span className="font-display text-2xl font-bold">{cardLabel(card)}</span>
                <span className="h-2 w-2 rounded-full bg-white/70" />
              </button>
            );
          })}
        </div>
      </SurfaceCard>
    </section>
  );
}
