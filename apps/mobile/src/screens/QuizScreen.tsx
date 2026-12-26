import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radii, spacing, typography } from '@multigame/design-system';
import {
  advanceQuizQuestion,
  answerQuizQuestion,
  createQuizSession,
} from '@multigame/game-engines';
import { PrimaryButton, SurfaceCard } from '../components/UiPrimitives';

export function QuizScreen() {
  const [session, setSession] = useState(() => createQuizSession('All', 8));
  const current = session.questions[session.currentIndex];
  const lastAnswer = session.answers[session.answers.length - 1];

  if (session.finished) {
    const correctCount = session.answers.filter((a) => a.correct).length;
    return (
      <View style={styles.container}>
        <SurfaceCard style={styles.resultCard}>
          <Text style={styles.meta}>QUIZ COMPLETE</Text>
          <Text style={styles.title}>Score: {session.score}</Text>
          <Text style={styles.body}>
            {correctCount} of {session.questions.length} answers correct.
          </Text>
          <PrimaryButton
            label="Play another quiz"
            onPress={() => setSession(createQuizSession('All', 8))}
          />
        </SurfaceCard>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <SurfaceCard style={styles.statsRow}>
        <Text style={styles.meta}>
          Q {session.currentIndex + 1} / {session.questions.length}
        </Text>
        <Text style={styles.score}>Score: {session.score}</Text>
        <Text style={styles.meta}>Streak: {session.streak}</Text>
      </SurfaceCard>

      <SurfaceCard style={styles.questionCard}>
        <Text style={styles.badge}>
          {current.category} · {current.difficulty}
        </Text>
        <Text style={styles.prompt}>{current.prompt}</Text>
      </SurfaceCard>

      <View style={styles.options}>
        {current.options.map((opt, idx) => {
          const isCorrect = session.revealed && idx === current.correctIndex;
          const isWrong =
            session.revealed &&
            lastAnswer?.selectedIndex === idx &&
            idx !== current.correctIndex;
          return (
            <TouchableOpacity
              key={idx}
              disabled={session.revealed}
              onPress={() =>
                setSession((prev) => answerQuizQuestion(prev, idx, 10))
              }
              style={[
                styles.optionBtn,
                isCorrect && styles.optionCorrect,
                isWrong && styles.optionWrong,
              ]}
            >
              <Text style={styles.optionText}>{opt}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {session.revealed && (
        <SurfaceCard style={styles.explainCard}>
          <Text style={styles.body}>{current.explanation}</Text>
          <PrimaryButton
            label={
              session.currentIndex + 1 >= session.questions.length
                ? 'View results'
                : 'Next question'
            }
            onPress={() => setSession((prev) => advanceQuizQuestion(prev))}
          />
        </SurfaceCard>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.lg,
  },
  content: {
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  meta: {
    color: colors.muted,
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
  },
  score: {
    color: colors.highlight,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
  },
  questionCard: {
    gap: spacing.sm,
  },
  badge: {
    color: colors.highlight,
    fontSize: typography.size.xs,
    textTransform: 'uppercase',
  },
  prompt: {
    color: colors.text,
    fontSize: typography.size.lg,
    fontWeight: typography.weight.semibold,
    lineHeight: 26,
  },
  options: {
    gap: spacing.sm,
  },
  optionBtn: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: spacing.md,
  },
  optionCorrect: {
    borderColor: colors.success,
    backgroundColor: 'rgba(40, 201, 138, 0.2)',
  },
  optionWrong: {
    borderColor: colors.error,
    backgroundColor: 'rgba(255, 92, 114, 0.2)',
  },
  optionText: {
    color: colors.text,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
  },
  explainCard: {
    gap: spacing.md,
  },
  resultCard: {
    gap: spacing.md,
    alignItems: 'center',
  },
  title: {
    color: colors.text,
    fontSize: typography.size.xxl,
    fontWeight: typography.weight.bold,
  },
  body: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    lineHeight: 20,
  },
});
