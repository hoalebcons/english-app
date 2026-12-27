import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Colors, Radii, Spacing, Typography } from '../theme';
import type { NewSentenceInput, SentenceToken, Tag } from '../types';
import { tokenizeSentence } from '../utils/sentence';
import { PlayfulButton } from './PlayfulButton';

interface AddSentenceSectionProps {
  tags: Tag[];
  selectedTagIds: number[];
  onToggleTagId: (tagId: number) => void;
  onOpenTagManager: () => void;
  onSubmitSentence: (input: NewSentenceInput) => Promise<void>;
}

interface TokenGroup {
  key: string;
  items: SentenceToken[];
}

function groupTokensForDisplay(tokens: SentenceToken[]): TokenGroup[] {
  const groups: TokenGroup[] = [];
  let current: SentenceToken[] = [];

  for (const token of tokens) {
    if (!token.isWord && /^\s+$/.test(token.text)) {
      if (current.length > 0) {
        groups.push({ key: `g-${current[0].start}`, items: current });
        current = [];
      }
      continue;
    }

    current.push(token);
  }

  if (current.length > 0) {
    groups.push({ key: `g-${current[0].start}`, items: current });
  }

  return groups;
}

export function AddSentenceSection({
  tags,
  selectedTagIds,
  onToggleTagId,
  onOpenTagManager,
  onSubmitSentence,
}: AddSentenceSectionProps) {
  const [sentenceText, setSentenceText] = useState('');
  const [selectedTokenIndex, setSelectedTokenIndex] = useState<number | null>(null);
  const [vietnameseMeaning, setVietnameseMeaning] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const assignableTags = useMemo(() => tags.filter((tag) => !tag.isAll), [tags]);
  const tokens = useMemo(() => tokenizeSentence(sentenceText), [sentenceText]);
  const wordTokens = useMemo(() => tokens.filter((t) => t.isWord), [tokens]);
  const tokenGroups = useMemo(() => groupTokensForDisplay(tokens), [tokens]);

  const selectedToken = useMemo(() => {
    if (selectedTokenIndex === null) return null;
    return wordTokens.find((t) => t.wordIndex === selectedTokenIndex) ?? null;
  }, [selectedTokenIndex, wordTokens]);

  const handleSentenceChange = (nextText: string) => {
    const prevWord = selectedToken?.text ?? null;
    const prevIndex = selectedTokenIndex;

    setSentenceText(nextText);
    if (error) setError(null);
    if (successMsg) setSuccessMsg(null);

    if (prevIndex !== null && prevWord !== null) {
      const nextWords = tokenizeSentence(nextText).filter((t) => t.isWord);
      if (nextWords[prevIndex]?.text !== prevWord) {
        setSelectedTokenIndex(null);
      }
    }
  };

  const handleSelectWord = (wordIndex: number) => {
    setSelectedTokenIndex((prev) => (prev === wordIndex ? null : wordIndex));
    if (error) setError(null);
    if (successMsg) setSuccessMsg(null);
  };

  const handleSubmit = async () => {
    const rawTrimmedStart = sentenceText.length - sentenceText.trimStart().length;
    const trimmedSentence = sentenceText.trim();

    if (!trimmedSentence) {
      setError('Enter a sentence.');
      return;
    }

    if (!selectedToken) {
      setError('Select one word.');
      return;
    }

    const trimmedMeaning = vietnameseMeaning.trim();
    if (!trimmedMeaning) {
      setError('Enter Vietnamese meaning.');
      return;
    }

    const validSelectedTagIds = selectedTagIds.filter((id) =>
      assignableTags.some((tag) => tag.id === id),
    );
    if (validSelectedTagIds.length === 0) {
      setError(
        assignableTags.length === 0 ? 'Add a tag first.' : 'Select at least one tag.',
      );
      return;
    }

    const adjustedStart = Math.max(0, selectedToken.start - rawTrimmedStart);
    const adjustedEnd = adjustedStart + selectedToken.text.length;
    if (trimmedSentence.slice(adjustedStart, adjustedEnd) !== selectedToken.text) {
      setError('Select the word again.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSubmitSentence({
        sentence: trimmedSentence,
        missingWord: selectedToken.text,
        wordStart: adjustedStart,
        wordEnd: adjustedEnd,
        vietnameseMeaning: trimmedMeaning,
        tagIds: validSelectedTagIds,
      });

      setSentenceText('');
      setSelectedTokenIndex(null);
      setVietnameseMeaning('');
      setSuccessMsg('Added!');
      setTimeout(() => {
        setSuccessMsg((prev) => (prev === 'Added!' ? null : prev));
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionBadge}>
          <Ionicons name="add" size={20} color={Colors.yellowDeepText} />
        </View>
        <Text style={styles.sectionTitle}>Add Sentence</Text>
      </View>

      <TextInput
        value={sentenceText}
        onChangeText={handleSentenceChange}
        placeholder="English sentence..."
        placeholderTextColor={Colors.textMuted}
        style={styles.sentenceInput}
        multiline
        textAlignVertical="top"
        autoCapitalize="sentences"
        autoCorrect={false}
      />

      {wordTokens.length > 0 ? (
        <View style={styles.wordPickerBox}>
          {selectedToken ? (
            <View style={styles.selectedPill}>
              <Text style={styles.selectedPillWord}>{selectedToken.text}</Text>
              <Text style={styles.selectedPillCount}>{selectedToken.text.length}</Text>
            </View>
          ) : (
            <Text style={styles.helperLabel}>Tap one word</Text>
          )}
          <View style={styles.wordWrap}>
            {tokenGroups.map((group) => (
              <View key={group.key} style={styles.tokenGroup}>
                {group.items.map((token) => {
                  if (!token.isWord || token.wordIndex === null) {
                    return (
                      <Text key={`${token.start}-${token.end}`} style={styles.punctuation}>
                        {token.text}
                      </Text>
                    );
                  }
                  const isSelected = selectedTokenIndex === token.wordIndex;
                  return (
                    <Pressable
                      key={`${token.start}-${token.end}`}
                      onPress={() => handleSelectWord(token.wordIndex!)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      style={({ pressed }) => [
                        styles.wordChip,
                        isSelected && styles.wordChipSelected,
                        pressed && styles.wordChipPressed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.wordChipText,
                          isSelected && styles.wordChipTextSelected,
                        ]}
                      >
                        {token.text}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <TextInput
        value={vietnameseMeaning}
        onChangeText={(val) => {
          setVietnameseMeaning(val);
          if (error) setError(null);
          if (successMsg) setSuccessMsg(null);
        }}
        placeholder="Vietnamese meaning..."
        placeholderTextColor={Colors.textMuted}
        style={styles.textInput}
        returnKeyType="done"
      />

      <View style={styles.tagsRow}>
        <View style={styles.tagsWrap}>
          {assignableTags.length > 0 ? (
            assignableTags.map((tag) => {
              const isActive = selectedTagIds.includes(tag.id);
              return (
                <Pressable
                  key={tag.id}
                  onPress={() => {
                    onToggleTagId(tag.id);
                    if (error) setError(null);
                  }}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isActive }}
                  style={[styles.tagChip, isActive && styles.tagChipActive]}
                >
                  <Text
                    style={[styles.tagChipText, isActive && styles.tagChipTextActive]}
                  >
                    {tag.name}
                  </Text>
                </Pressable>
              );
            })
          ) : (
            <Pressable onPress={onOpenTagManager} style={styles.emptyTagChip}>
              <Text style={styles.emptyTagsText}>No tags</Text>
            </Pressable>
          )}
        </View>

        <Pressable
          onPress={onOpenTagManager}
          style={({ pressed }) => [
            styles.manageTagsBtn,
            pressed && styles.manageTagsBtnPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Manage tags"
        >
          <Ionicons name="settings-outline" size={15} color={Colors.yellowDeepText} />
        </Pressable>
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle" size={16} color={Colors.errorText} />
          <Text style={styles.errorBannerText}>{error}</Text>
        </View>
      ) : null}

      {successMsg ? (
        <View style={styles.successBanner}>
          <Ionicons name="checkmark-circle" size={16} color={Colors.successText} />
          <Text style={styles.successBannerText}>{successMsg}</Text>
        </View>
      ) : null}

      <PlayfulButton
        label={submitting ? 'Saving...' : 'Add Sentence'}
        onPress={handleSubmit}
        disabled={submitting}
        style={styles.submitBtn}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderBottomWidth: 4,
    borderBottomColor: Colors.borderStrong,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  sectionBadge: {
    width: 30,
    height: 30,
    borderRadius: Radii.sm,
    backgroundColor: Colors.yellowSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: Typography.sectionTitle,
    fontWeight: '800',
    color: Colors.text,
  },
  sentenceInput: {
    minHeight: 74,
    backgroundColor: Colors.background,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 11,
    fontSize: Typography.bodyLarge,
    color: Colors.text,
    lineHeight: 22,
  },
  wordPickerBox: {
    backgroundColor: Colors.background,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  helperLabel: {
    fontSize: Typography.small,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  selectedPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.yellow,
    borderRadius: Radii.pill,
    paddingHorizontal: 11,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: Colors.yellowShadow,
  },
  selectedPillWord: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
  },
  selectedPillCount: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.yellowDeepText,
    backgroundColor: Colors.yellowSoft,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radii.pill,
  },
  wordWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    rowGap: 8,
    alignItems: 'center',
  },
  tokenGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wordChip: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.sm,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    borderBottomWidth: 3,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  wordChipSelected: {
    backgroundColor: Colors.yellow,
    borderColor: Colors.yellowShadow,
  },
  wordChipPressed: {
    transform: [{ translateY: 1 }],
  },
  wordChipText: {
    fontSize: Typography.body,
    fontWeight: '600',
    color: Colors.text,
  },
  wordChipTextSelected: {
    fontWeight: '800',
    color: Colors.text,
  },
  punctuation: {
    fontSize: Typography.bodyLarge,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginLeft: 1,
  },
  textInput: {
    minHeight: 46,
    backgroundColor: Colors.background,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    fontSize: Typography.body,
    color: Colors.text,
  },
  tagsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  tagsWrap: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  tagChip: {
    backgroundColor: Colors.background,
    borderRadius: Radii.pill,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  tagChipActive: {
    backgroundColor: Colors.yellow,
    borderColor: Colors.yellowShadow,
  },
  tagChipText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  tagChipTextActive: {
    color: Colors.text,
  },
  emptyTagChip: {
    backgroundColor: Colors.yellowSoft,
    borderRadius: Radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  emptyTagsText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.yellowDeepText,
  },
  manageTagsBtn: {
    width: 34,
    height: 34,
    borderRadius: Radii.pill,
    backgroundColor: Colors.yellowSoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.yellowBorder,
  },
  manageTagsBtnPressed: {
    opacity: 0.75,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.errorSoft,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 9,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.errorText,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.successSoft,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 9,
  },
  successBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.successText,
  },
  submitBtn: {
    width: '100%',
  },
});
