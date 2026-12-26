import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radii, spacing, typography } from '@multigame/design-system';
import {
  AI_BOT_NAMES,
  applyChessMove,
  createChessState,
  generateLegalChessMoves,
  pickChessBotMove,
  resignChess,
  undoChessMove,
} from '@multigame/game-engines';
import { PrimaryButton, SurfaceCard } from '../components/UiPrimitives';

const GLYPH: Record<string, string> = {
  wk: '♔', wq: '♕', wr: '♖', wb: '♗', wn: '♘', wp: '♙',
  bk: '♚', bq: '♛', br: '♜', bb: '♝', bn: '♞', bp: '♟',
};

export function ChessScreen() {
  const [state, setState] = useState(() => createChessState());
  const [selectedSq, setSelectedSq] = useState<number | null>(null);
  const botName = AI_BOT_NAMES[3]; // Navadeep

  const legal = useMemo(() => generateLegalChessMoves(state), [state]);
  const targets = useMemo(
    () =>
      new Set(
        selectedSq === null
          ? []
          : legal.filter((m) => m.from === selectedSq).map((m) => m.to),
      ),
    [legal, selectedSq],
  );

  const handleTap = (sq: number) => {
    if (state.turn !== 'w' || !['playing', 'check'].includes(state.status)) return;
    if (selectedSq !== null && targets.has(sq)) {
      const mv = legal.find((m) => m.from === selectedSq && m.to === sq);
      if (!mv) return;
      const afterWhite = applyChessMove(state, mv);
      setSelectedSq(null);
      if (afterWhite.status === 'playing' || afterWhite.status === 'check') {
        const reply = pickChessBotMove(afterWhite, 'medium');
        setState(reply ? applyChessMove(afterWhite, reply) : afterWhite);
      } else {
        setState(afterWhite);
      }
      return;
    }
    const piece = state.board[sq];
    setSelectedSq(piece && piece.color === 'w' ? sq : null);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <SurfaceCard style={styles.header}>
        <Text style={styles.title}>White: You · Black: {botName}</Text>
        <Text style={styles.meta}>
          Status: {state.status.toUpperCase()}
          {state.winner ? ` · Winner: ${state.winner === 'w' ? 'You' : botName}` : ''}
        </Text>
      </SurfaceCard>

      <View style={styles.board}>
        {state.board.map((piece, sq) => {
          const r = Math.floor(sq / 8);
          const c = sq % 8;
          const dark = (r + c) % 2 === 1;
          return (
            <TouchableOpacity
              key={sq}
              onPress={() => handleTap(sq)}
              style={[
                styles.sq,
                dark ? styles.darkSq : styles.lightSq,
                selectedSq === sq && styles.selSq,
              ]}
            >
              <Text style={[styles.piece, piece?.color === 'b' && styles.blackPiece]}>
                {piece ? GLYPH[`${piece.color}${piece.type}`] : ''}
              </Text>
              {targets.has(sq) && <View style={styles.dot} />}
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.actions}>
        <View style={styles.flexOne}>
          <PrimaryButton
            label="Undo"
            onPress={() => {
              setSelectedSq(null);
              setState((prev) => undoChessMove(undoChessMove(prev)));
            }}
          />
        </View>
        <View style={styles.flexOne}>
          <PrimaryButton
            label="Resign"
            onPress={() => setState((prev) => resignChess(prev, 'w'))}
          />
        </View>
        <View style={styles.flexOne}>
          <PrimaryButton
            label="New"
            onPress={() => {
              setSelectedSq(null);
              setState(createChessState());
            }}
          />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xxxl },
  header: { gap: 4 },
  title: { color: colors.text, fontSize: typography.size.sm, fontWeight: typography.weight.bold },
  meta: { color: colors.highlight, fontSize: typography.size.xs },
  board: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radii.sm,
    overflow: 'hidden',
  },
  sq: { width: '12.5%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  lightSq: { backgroundColor: '#2C3A56' },
  darkSq: { backgroundColor: '#182235' },
  selSq: { borderWidth: 2, borderColor: colors.highlight },
  piece: { fontSize: 22, color: '#F5F7FF' },
  blackPiece: { color: '#080B14' },
  dot: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 99,
    backgroundColor: 'rgba(54, 217, 232, 0.78)',
  },
  actions: { flexDirection: 'row', gap: spacing.xs },
  flexOne: { flex: 1 },
});
