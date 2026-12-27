import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Colors, Radii, Spacing, Typography } from '../theme';
import type { ReviewTimeFilter, Sentence, Tag } from '../types';
import { splitSentenceAroundTarget } from '../utils/sentence';
import { PlayfulButton } from './PlayfulButton';

interface SentenceLibrarySectionProps {
  tags: Tag[];
  sentences: Sentence[];
  totalSentenceCount: number;
  activeTimeFilter: ReviewTimeFilter;
  onSelectTimeFilter: (filter: ReviewTimeFilter) => void;
  activeFilterTagId: number | null;
  onSelectFilterTagId: (tagId: number) => void;
  onPressReview: () => void;
  onDeleteSentence: (sentenceId: number) => Promise<void>;
}

const TIME_FILTERS: { key: ReviewTimeFilter; label: string }[] = [
  { key: '7d', label: '7 Day' },
  { key: '30d', label: '30 Day' },
  { key: 'all', label: 'All' },
];

export function SentenceLibrarySection({
  tags,
  sentences,
  totalSentenceCount,
  activeTimeFilter,
  onSelectTimeFilter,
  activeFilterTagId,
  onSelectFilterTagId,
  onPressReview,
  onDeleteSentence,
}: SentenceLibrarySectionProps) {
  const [revealedIds, setRevealedIds] = useState<Record<number, boolean>>({});

  const activeTag =
    tags.find((t) => t.id === activeFilterTagId) ?? tags.find((t) => t.isAll) ?? null;

  const handleToggleReveal = (sentenceId: number) => {
    setRevealedIds((prev) => ({
      ...prev,
      [sentenceId]: !prev[sentenceId],
    }));
  };

  return (
    <View style={styles.card}>
      {/* Top Bar: Library title + count + Review button */}
      <View style={styles.sectionHeader}>
        <View style={styles.titleRow}>
          <View style={styles.sectionBadge}>
            <Ionicons name="book" size={17} color={Colors.yellowDeepText} />
          </View>
          <Text style={styles.sectionTitle}>Library</Text>
          <View style={styles.countPill}>
            <Text style={styles.countPillText}>{sentences.length}</Text>
          </View>
        </View>

        <PlayfulButton
          label="Review"
          onPress={onPressReview}
          compact
          disabled={sentences.length === 0}
          style={styles.reviewBtn}
        />
      </View>

      {/* Time Filter: 7 Day | 30 Day | All */}
      <View style={styles.timeFilterRow}>
        {TIME_FILTERS.map((item) => {
          const isActive = activeTimeFilter === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => onSelectTimeFilter(item.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              style={[
                styles.timeFilterChip,
                isActive && styles.timeFilterChipActive,
              ]}
            >
              <Text
                style={[
                  styles.timeFilterText,
                  isActive && styles.timeFilterTextActive,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Tag Filter: Daily | Business | Travel | ... | All */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {tags.map((tag) => {
          const isSelected = activeTag?.id === tag.id;
          return (
            <Pressable
              key={tag.id}
              onPress={() => onSelectFilterTagId(tag.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              style={[styles.filterChip, isSelected && styles.filterChipActive]}
            >
              <Text
                style={[
                  styles.filterChipText,
                  isSelected && styles.filterChipTextActive,
                ]}
              >
                {tag.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Sentence List */}
      {sentences.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="albums-outline" size={26} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>
            {totalSentenceCount === 0 ? 'No sentences' : 'No matches'}
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {sentences.map((item) => {
            const { before, target, after } = splitSentenceAroundTarget(item);
            const isRevealed = Boolean(revealedIds[item.id]);

            return (
              <View key={item.id} style={styles.sentenceCard}>
                <Text style={styles.sentenceText}>
                  {before}
                  <Text
                    onPress={() => handleToggleReveal(item.id)}
                    style={[
                      styles.highlightWord,
                      isRevealed && styles.highlightWordActive,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`${target}`}
                  >
                    {target}
                  </Text>
                  {after}
                </Text>

                <View style={styles.sentenceActions}>
                  <Pressable
                    onPress={() => {
                      Alert.alert(
                        'Xóa câu này?',
                        'Câu đã xóa sẽ không xuất hiện trong thư viện và phần ôn tập nữa.',
                        [
                          { text: 'Hủy', style: 'cancel' },
                          {
                            text: 'Xóa',
                            style: 'destructive',
                            onPress: () => {
                              onDeleteSentence(item.id).catch((error) => {
                                Alert.alert(
                                  'Không thể xóa câu',
                                  error instanceof Error ? error.message : 'Vui lòng thử lại.',
                                );
                              });
                            },
                          },
                        ],
                      );
                    }}
                    style={styles.deleteButton}
                    accessibilityRole="button"
                    accessibilityLabel="Xóa câu"
                  >
                    <Ionicons name="trash-outline" size={15} color={Colors.errorText} />
                    <Text style={styles.deleteButtonText}>Xóa câu</Text>
                  </Pressable>
                </View>

                {isRevealed ? (
                  <Pressable
                    onPress={() => handleToggleReveal(item.id)}
                    style={styles.meaningBox}
                  >
                    <Text style={styles.meaningWord}>{target}:</Text>
                    <Text style={styles.meaningText}>{item.vietnameseMeaning}</Text>
                  </Pressable>
                ) : null}

                {item.tags.length > 0 ? (
                  <View style={styles.tagsRow}>
                    {item.tags.map((tag) => (
                      <View key={tag.id} style={styles.tagPill}>
                        <Text style={styles.tagPillText}>{tag.name}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      )}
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
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  titleRow: {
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
  countPill: {
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  countPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  reviewBtn: {
    minWidth: 92,
  },
  timeFilterRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  timeFilterChip: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
    borderRadius: Radii.pill,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    paddingVertical: 7,
  },
  timeFilterChipActive: {
    backgroundColor: Colors.yellow,
    borderColor: Colors.yellowShadow,
  },
  timeFilterText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  timeFilterTextActive: {
    color: Colors.text,
  },
  filterRow: {
    gap: Spacing.sm,
    paddingRight: Spacing.sm,
  },
  filterChip: {
    backgroundColor: Colors.background,
    borderRadius: Radii.pill,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  filterChipActive: {
    backgroundColor: Colors.yellow,
    borderColor: Colors.yellowShadow,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  filterChipTextActive: {
    color: Colors.text,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    paddingVertical: Spacing.xl,
    gap: 6,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  list: {
    gap: Spacing.sm + 2,
  },
  sentenceCard: {
    backgroundColor: Colors.background,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  sentenceText: {
    fontSize: Typography.sentence,
    lineHeight: 25,
    color: Colors.text,
    fontWeight: '500',
  },
  highlightWord: {
    backgroundColor: Colors.yellowSoft,
    color: Colors.text,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
  highlightWordActive: {
    backgroundColor: Colors.yellow,
  },
  sentenceActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    backgroundColor: Colors.errorSoft,
  },
  deleteButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.errorText,
  },
  meaningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
    backgroundColor: Colors.yellowSoft,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.yellowBorder,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  meaningWord: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.yellowDeepText,
  },
  meaningText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    flexShrink: 1,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  tagPill: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  tagPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
});
