import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Radii, Spacing } from '../theme';
import type { ReviewStats, Sentence } from '../types';
import {
  calculateAccuracy,
  createBlank,
  isAnswerCorrect,
  pickRandomSentence,
  splitSentenceAroundTarget,
} from '../utils/sentence';
import { PlayfulButton } from './PlayfulButton';

interface ReviewModalProps {
  visible: boolean;
  sentences: Sentence[];
  filterLabel: string;
  onClose: () => void;
}

type AnswerFeedback = 'idle' | 'correct' | 'incorrect';

export function ReviewModal({
  visible,
  sentences,
  filterLabel,
  onClose,
}: ReviewModalProps) {
  const [sessionPool, setSessionPool] = useState<Sentence[]>([]);
  const [answeredIds, setAnsweredIds] = useState<number[]>([]);
  const [currentQuestionId, setCurrentQuestionId] = useState<number | null>(null);
  const [stats, setStats] = useState<ReviewStats>({ correct: 0, total: 0 });
  const [completed, setCompleted] = useState(false);

  const [answerInput, setAnswerInput] = useState('');
  const [feedback, setFeedback] = useState<AnswerFeedback>('idle');
  const [missedCurrent, setMissedCurrent] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const wasVisibleRef = useRef(false);

  // Start a fresh randomized session only when the popup opens.
  useEffect(() => {
    if (visible && !wasVisibleRef.current) {
      const snapshot = [...sentences];
      const first = pickRandomSentence(snapshot);
      setSessionPool(snapshot);
      setAnsweredIds([]);
      setCurrentQuestionId(first?.id ?? null);
      setStats({ correct: 0, total: first ? 1 : 0 });
      setCompleted(false);
      setAnswerInput('');
      setFeedback('idle');
      setMissedCurrent(false);
      setShowHint(false);
      setShowAnswer(false);
    }
    wasVisibleRef.current = visible;
  }, [visible, sentences]);

  const currentQuestion = useMemo(() => {
    if (currentQuestionId === null) return null;
    return sessionPool.find((item) => item.id === currentQuestionId) ?? null;
  }, [sessionPool, currentQuestionId]);

  const remainingCount = useMemo(() => {
    const answeredSet = new Set(answeredIds);
    return sessionPool.filter((item) => !answeredSet.has(item.id)).length;
  }, [sessionPool, answeredIds]);

  const accuracy = calculateAccuracy(stats.correct, stats.total);

  const handleSubmitAnswer = () => {
    if (!currentQuestion || !answerInput.trim()) return;

    if (isAnswerCorrect(answerInput, currentQuestion.missingWord)) {
      setFeedback('correct');
      if (!answeredIds.includes(currentQuestion.id)) {
        setAnsweredIds((prev) => [...prev, currentQuestion.id]);
        if (!missedCurrent) {
          setStats((prev) => ({
            correct: prev.correct + 1,
            total: prev.total,
          }));
        }
      }
    } else {
      setMissedCurrent(true);
      setFeedback('incorrect');
    }
  };

  const handleNext = () => {
    const next = pickRandomSentence(sessionPool, answeredIds);
    if (!next) {
      setCompleted(true);
      setCurrentQuestionId(null);
      return;
    }

    setCurrentQuestionId(next.id);
    setStats((prev) => ({
      correct: prev.correct,
      total: prev.total + 1,
    }));
    setAnswerInput('');
    setFeedback('idle');
    setMissedCurrent(false);
    setShowHint(false);
    setShowAnswer(false);
  };

  const questionParts = useMemo(() => {
    if (!currentQuestion) return null;
    return splitSentenceAroundTarget(currentQuestion);
  }, [currentQuestion]);

  const blankText = currentQuestion ? createBlank(currentQuestion.missingWord) : '';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* Header with Exit button */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Text style={styles.title}>Review</Text>
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{filterLabel}</Text>
              </View>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close review"
              style={({ pressed }) => [
                styles.closeBtn,
                pressed && styles.closeBtnPressed,
              ]}
            >
              <Ionicons name="close" size={22} color={Colors.text} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Compact Stats */}
            <View style={styles.statsCard}>
              <View style={styles.statBlock}>
                <Text style={styles.statValue}>
                  {stats.correct} / {stats.total} correct
                </Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statBlock}>
                <Text style={styles.accuracyValue}>{accuracy}% Accuracy</Text>
              </View>
            </View>

            {/* Progress Indicator */}
            {sessionPool.length > 0 && !completed ? (
              <View style={styles.progressRow}>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${Math.round(
                          (answeredIds.length / sessionPool.length) * 100,
                        )}%`,
                      },
                    ]}
                  />
                </View>
                <Text style={styles.progressText}>
                  {answeredIds.length}/{sessionPool.length}
                </Text>
              </View>
            ) : null}

            {/* Completed State (no repeating after all words are correct) */}
            {completed ? (
              <View style={styles.completeCard}>
                <View style={styles.completeIconCircle}>
                  <Ionicons name="checkmark" size={40} color={Colors.white} />
                </View>
                <Text style={styles.completeTitle}>All done!</Text>
                <Text style={styles.completeStats}>
                  {stats.correct} / {stats.total} correct · {accuracy}% Accuracy
                </Text>
                <PlayfulButton
                  label="Close"
                  onPress={onClose}
                  variant="green"
                  style={styles.completeBtn}
                />
              </View>
            ) : !currentQuestion || !questionParts ? (
              <View style={styles.emptyCard}>
                <Ionicons name="albums-outline" size={32} color={Colors.textMuted} />
                <Text style={styles.emptyTitle}>No sentences</Text>
                <PlayfulButton
                  label="Close"
                  onPress={onClose}
                  variant="neutral"
                  compact
                />
              </View>
            ) : (
              <View style={styles.quizCard}>
                {/* Question Box */}
                <View style={styles.questionBox}>
                  <View style={styles.questionMetaRow}>
                    <View style={styles.charCountBadge}>
                      <Text style={styles.charCountText}>
                        {currentQuestion.missingWord.length} letters
                      </Text>
                    </View>
                    <View style={styles.questionTags}>
                      {currentQuestion.tags.map((tag) => (
                        <View key={tag.id} style={styles.questionTagPill}>
                          <Text style={styles.questionTagText}>{tag.name}</Text>
                        </View>
                      ))}
                    </View>
                  </View>

                  <Text style={styles.questionSentence}>
                    {questionParts.before}
                    <Text style={styles.blankText}>{blankText}</Text>
                    {questionParts.after}
                  </Text>
                </View>

                {/* Answer Input */}
                <TextInput
                  value={answerInput}
                  onChangeText={(val) => {
                    setAnswerInput(val);
                    if (feedback === 'incorrect') {
                      setFeedback('idle');
                    }
                  }}
                  placeholder="Missing word..."
                  placeholderTextColor={Colors.textMuted}
                  style={[
                    styles.answerInput,
                    feedback === 'correct' && styles.answerInputCorrect,
                    feedback === 'incorrect' && styles.answerInputIncorrect,
                  ]}
                  autoCapitalize="none"
                  autoCorrect={false}
                  spellCheck={false}
                  returnKeyType="done"
                  onSubmitEditing={handleSubmitAnswer}
                  editable={feedback !== 'correct'}
                />

                <PlayfulButton
                  label="Submit"
                  onPress={handleSubmitAnswer}
                  variant={feedback === 'correct' ? 'green' : 'yellow'}
                  disabled={!answerInput.trim() || feedback === 'correct'}
                  style={styles.fullBtn}
                />

                {/* Hint & Show */}
                <View style={styles.helperButtonsRow}>
                  <PlayfulButton
                    label="Hint"
                    onPress={() => setShowHint((prev) => !prev)}
                    variant="orange"
                    compact
                    style={styles.helperBtn}
                  />
                  <PlayfulButton
                    label="Show"
                    onPress={() => setShowAnswer((prev) => !prev)}
                    variant="blue"
                    compact
                    style={styles.helperBtn}
                  />
                </View>

                {showHint ? (
                  <View style={styles.hintBox}>
                    <Ionicons name="bulb" size={16} color={Colors.hintText} />
                    <Text style={styles.hintText}>
                      {currentQuestion.vietnameseMeaning}
                    </Text>
                  </View>
                ) : null}

                {showAnswer ? (
                  <View style={styles.showBox}>
                    <Ionicons name="eye" size={16} color={Colors.infoText} />
                    <Text style={styles.showSentence}>
                      {questionParts.before}
                      <Text style={styles.showTarget}>{questionParts.target}</Text>
                      {questionParts.after}
                    </Text>
                  </View>
                ) : null}

                {feedback === 'correct' ? (
                  <View style={styles.correctBox}>
                    <View style={styles.feedbackRow}>
                      <Ionicons
                        name="checkmark-circle"
                        size={20}
                        color={Colors.successText}
                      />
                      <Text style={styles.correctText}>Correct!</Text>
                    </View>
                    <PlayfulButton
                      label={remainingCount === 0 ? 'Finish' : 'Next'}
                      onPress={handleNext}
                      variant="green"
                      compact
                      style={styles.fullBtn}
                    />
                  </View>
                ) : null}

                {feedback === 'incorrect' ? (
                  <View style={styles.incorrectBox}>
                    <Ionicons
                      name="close-circle"
                      size={20}
                      color={Colors.errorText}
                    />
                    <Text style={styles.incorrectText}>Try again</Text>
                  </View>
                ) : null}
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1.5,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.text,
  },
  filterBadge: {
    backgroundColor: Colors.yellowSoft,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.yellowBorder,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  filterBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.yellowDeepText,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceMuted,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnPressed: {
    opacity: 0.7,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.yellowSoft,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.yellowBorder,
    paddingVertical: 11,
    paddingHorizontal: Spacing.md,
  },
  statBlock: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1.5,
    height: 22,
    backgroundColor: Colors.yellowBorder,
  },
  statValue: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  accuracyValue: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.yellowDeepText,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  progressTrack: {
    flex: 1,
    height: 10,
    borderRadius: Radii.pill,
    backgroundColor: Colors.border,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radii.pill,
    backgroundColor: Colors.success,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textSecondary,
    minWidth: 36,
    textAlign: 'right',
  },
  quizCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderBottomWidth: 4,
    borderBottomColor: Colors.borderStrong,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  questionBox: {
    backgroundColor: Colors.background,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  questionMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  charCountBadge: {
    backgroundColor: Colors.yellow,
    borderRadius: Radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: Colors.yellowShadow,
  },
  charCountText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.text,
  },
  questionTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  questionTagPill: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  questionTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  questionSentence: {
    fontSize: 19,
    lineHeight: 30,
    color: Colors.text,
    fontWeight: '600',
  },
  blankText: {
    color: Colors.yellowDeepText,
    backgroundColor: Colors.yellowSoft,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  answerInput: {
    minHeight: 50,
    backgroundColor: Colors.background,
    borderWidth: 2,
    borderColor: Colors.borderStrong,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  answerInputCorrect: {
    borderColor: Colors.success,
    backgroundColor: Colors.successSoft,
  },
  answerInputIncorrect: {
    borderColor: Colors.error,
    backgroundColor: Colors.errorSoft,
  },
  fullBtn: {
    width: '100%',
  },
  helperButtonsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  helperBtn: {
    flex: 1,
  },
  hintBox: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: Colors.hintSoft,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.hint,
    paddingHorizontal: Spacing.md,
    paddingVertical: 11,
  },
  hintText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    flexShrink: 1,
  },
  showBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: Colors.infoSoft,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.info,
    paddingHorizontal: Spacing.md,
    paddingVertical: 11,
  },
  showSentence: {
    flex: 1,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.text,
    fontWeight: '500',
  },
  showTarget: {
    backgroundColor: Colors.yellow,
    fontWeight: '800',
    color: Colors.text,
  },
  correctBox: {
    backgroundColor: Colors.successSoft,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.success,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  feedbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  correctText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.successText,
  },
  incorrectBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.errorSoft,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.error,
    paddingHorizontal: Spacing.md,
    paddingVertical: 11,
  },
  incorrectText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.errorText,
  },
  completeCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderBottomWidth: 4,
    borderBottomColor: Colors.borderStrong,
    paddingVertical: Spacing.xxl + 8,
    paddingHorizontal: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.md,
  },
  completeIconCircle: {
    width: 72,
    height: 72,
    borderRadius: Radii.pill,
    backgroundColor: Colors.success,
    borderBottomWidth: 5,
    borderBottomColor: Colors.successShadow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completeTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: Colors.text,
  },
  completeStats: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  completeBtn: {
    width: '100%',
    marginTop: Spacing.sm,
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingVertical: Spacing.xxl,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    gap: Spacing.md,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textMuted,
  },
});
