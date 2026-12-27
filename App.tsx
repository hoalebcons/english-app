import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AddSentenceSection } from './src/components/AddSentenceSection';
import { ReviewModal } from './src/components/ReviewModal';
import { SentenceLibrarySection } from './src/components/SentenceLibrarySection';
import { TagManagerModal } from './src/components/TagManagerModal';
import {
  createTag,
  deleteTagById,
  deleteSentenceById,
  fetchAllSentences,
  fetchAllTags,
  insertSentence,
  updateTagName,
} from './src/db/database';
import { Colors, Radii, Spacing, Typography } from './src/theme';
import type { NewSentenceInput, ReviewTimeFilter, Sentence, Tag } from './src/types';
import { filterSentences } from './src/utils/sentence';

const TIME_LABELS: Record<ReviewTimeFilter, string> = {
  '7d': '7 Day',
  '30d': '30 Day',
  all: 'All',
};

function MyEnglishApp() {
  const [tags, setTags] = useState<Tag[]>([]);
  const [sentences, setSentences] = useState<Sentence[]>([]);
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);
  const [activeTimeFilter, setActiveTimeFilter] = useState<ReviewTimeFilter>('all');
  const [activeFilterTagId, setActiveFilterTagId] = useState<number | null>(null);
  const [tagModalVisible, setTagModalVisible] = useState(false);
  const [reviewModalVisible, setReviewModalVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setInitError(null);
      const [loadedTags, loadedSentences] = await Promise.all([
        fetchAllTags(),
        fetchAllSentences(),
      ]);
      setTags(loadedTags);
      setSentences(loadedSentences);

      setActiveFilterTagId((prev) => {
        if (prev !== null && loadedTags.some((t) => t.id === prev)) {
          return prev;
        }
        const allTag = loadedTags.find((t) => t.isAll);
        return allTag?.id ?? loadedTags[0]?.id ?? null;
      });

      setSelectedTagIds((prev) =>
        prev.filter((id) => loadedTags.some((t) => t.id === id && !t.isAll)),
      );
    } catch (err) {
      setInitError(
        err instanceof Error ? err.message : 'Could not load local data.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeFilterTag = useMemo(
    () =>
      tags.find((t) => t.id === activeFilterTagId) ??
      tags.find((t) => t.isAll) ??
      null,
    [tags, activeFilterTagId],
  );

  const filteredSentences = useMemo(
    () => filterSentences(sentences, activeTimeFilter, activeFilterTag),
    [sentences, activeTimeFilter, activeFilterTag],
  );

  const reviewFilterLabel = useMemo(() => {
    const timeLabel = TIME_LABELS[activeTimeFilter];
    if (!activeFilterTag || activeFilterTag.isAll) {
      return timeLabel;
    }
    return `${timeLabel} · ${activeFilterTag.name}`;
  }, [activeTimeFilter, activeFilterTag]);

  const handleToggleTagId = (tagId: number) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId)
        ? prev.filter((id) => id !== tagId)
        : [...prev, tagId],
    );
  };

  const handleSubmitSentence = async (input: NewSentenceInput) => {
    const created = await insertSentence(input);
    setSentences((prev) => [created, ...prev]);
  };

  const handleDeleteSentence = async (sentenceId: number) => {
    await deleteSentenceById(sentenceId);
    setSentences((prev) => prev.filter((item) => item.id !== sentenceId));
  };

  const handleAddTag = async (name: string) => {
    await createTag(name);
    await loadData();
  };

  const handleRenameTag = async (tagId: number, name: string) => {
    await updateTagName(tagId, name);
    await loadData();
  };

  const handleDeleteTag = async (tagId: number) => {
    await deleteTagById(tagId);
    setSelectedTagIds((prev) => prev.filter((id) => id !== tagId));
    await loadData();
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 6 : 0}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.logoCircle}>
              <Text style={styles.logoLetter}>M</Text>
            </View>
            <Text style={styles.appTitle}>My English</Text>
          </View>

          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={Colors.yellowShadow} />
            </View>
          ) : initError ? (
            <View style={styles.errorCard}>
              <Text style={styles.errorTitle}>Error</Text>
              <Text style={styles.errorMessage}>{initError}</Text>
            </View>
          ) : (
            <View style={styles.sections}>
              {/* 1. Add Sentence */}
              <AddSentenceSection
                tags={tags}
                selectedTagIds={selectedTagIds}
                onToggleTagId={handleToggleTagId}
                onOpenTagManager={() => setTagModalVisible(true)}
                onSubmitSentence={handleSubmitSentence}
              />

              {/* 2. Library (with time + tag filters and Review button) */}
              <SentenceLibrarySection
                tags={tags}
                sentences={filteredSentences}
                totalSentenceCount={sentences.length}
                activeTimeFilter={activeTimeFilter}
                onSelectTimeFilter={setActiveTimeFilter}
                activeFilterTagId={activeFilterTagId}
                onSelectFilterTagId={setActiveFilterTagId}
                onPressReview={() => setReviewModalVisible(true)}
                onDeleteSentence={handleDeleteSentence}
              />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <TagManagerModal
        visible={tagModalVisible}
        tags={tags}
        onClose={() => setTagModalVisible(false)}
        onAddTag={handleAddTag}
        onRenameTag={handleRenameTag}
        onDeleteTag={handleDeleteTag}
      />

      <ReviewModal
        visible={reviewModalVisible}
        sentences={filteredSentences}
        filterLabel={reviewFilterLabel}
        onClose={() => setReviewModalVisible(false)}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MyEnglishApp />
    </SafeAreaProvider>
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
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xxl + 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.md,
  },
  logoCircle: {
    width: 44,
    height: 44,
    borderRadius: Radii.md + 2,
    backgroundColor: Colors.yellow,
    borderWidth: 1.5,
    borderColor: Colors.yellowShadow,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoLetter: {
    fontSize: 23,
    fontWeight: '900',
    color: Colors.text,
  },
  appTitle: {
    fontSize: Typography.appTitle,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -0.4,
  },
  sections: {
    gap: Spacing.lg,
  },
  centerBox: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorCard: {
    backgroundColor: Colors.errorSoft,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
    borderColor: Colors.error,
    padding: Spacing.lg,
    gap: 6,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.errorText,
  },
  errorMessage: {
    fontSize: 14,
    color: Colors.text,
  },
});
