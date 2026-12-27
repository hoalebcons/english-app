import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Alert,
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
import { Colors, Radii, Spacing } from '../theme';
import type { Tag } from '../types';
import { PlayfulButton } from './PlayfulButton';

interface TagManagerModalProps {
  visible: boolean;
  tags: Tag[];
  onClose: () => void;
  onAddTag: (name: string) => Promise<void>;
  onRenameTag: (tagId: number, name: string) => Promise<void>;
  onDeleteTag: (tagId: number) => Promise<void>;
}

export function TagManagerModal({
  visible,
  tags,
  onClose,
  onAddTag,
  onRenameTag,
  onDeleteTag,
}: TagManagerModalProps) {
  const [newTagName, setNewTagName] = useState('');
  const [editingTagId, setEditingTagId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleClose = () => {
    setError(null);
    setEditingTagId(null);
    setEditingName('');
    setNewTagName('');
    onClose();
  };

  const handleCreate = async () => {
    const trimmed = newTagName.trim();
    if (!trimmed) {
      setError('Enter a tag name.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onAddTag(trimmed);
      setNewTagName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add tag.');
    } finally {
      setBusy(false);
    }
  };

  const handleStartEdit = (tag: Tag) => {
    setError(null);
    setEditingTagId(tag.id);
    setEditingName(tag.name);
  };

  const handleSaveEdit = async (tagId: number) => {
    const trimmed = editingName.trim();
    if (!trimmed) {
      setError('Enter a tag name.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onRenameTag(tagId, trimmed);
      setEditingTagId(null);
      setEditingName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update tag.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = (tag: Tag) => {
    Alert.alert(`Delete "${tag.name}"?`, 'Sentences will be kept.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          setError(null);
          try {
            await onDeleteTag(tag.id);
            if (editingTagId === tag.id) {
              setEditingTagId(null);
              setEditingName('');
            }
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not delete tag.');
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <Pressable style={styles.backdropTap} onPress={handleClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.headerRow}>
            <Text style={styles.title}>Tags</Text>
            <Pressable
              onPress={handleClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close"
              style={styles.closeBtn}
            >
              <Ionicons name="close" size={22} color={Colors.text} />
            </Pressable>
          </View>

          <View style={styles.addRow}>
            <TextInput
              value={newTagName}
              onChangeText={(val) => {
                setNewTagName(val);
                if (error) setError(null);
              }}
              placeholder="New tag..."
              placeholderTextColor={Colors.textMuted}
              style={styles.input}
              returnKeyType="done"
              onSubmitEditing={handleCreate}
              maxLength={28}
            />
            <PlayfulButton
              label="Add"
              onPress={handleCreate}
              compact
              disabled={busy}
              style={styles.addBtn}
            />
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
          >
            {tags.map((tag) => {
              const isEditing = editingTagId === tag.id;
              return (
                <View key={tag.id} style={styles.tagRow}>
                  {isEditing ? (
                    <View style={styles.editContainer}>
                      <TextInput
                        value={editingName}
                        onChangeText={(val) => {
                          setEditingName(val);
                          if (error) setError(null);
                        }}
                        style={styles.editInput}
                        autoFocus
                        returnKeyType="done"
                        onSubmitEditing={() => handleSaveEdit(tag.id)}
                        maxLength={28}
                      />
                      <Pressable
                        onPress={() => handleSaveEdit(tag.id)}
                        style={[styles.iconBtn, styles.saveIconBtn]}
                        disabled={busy}
                        accessibilityLabel="Save"
                      >
                        <Ionicons name="checkmark" size={18} color={Colors.white} />
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          setEditingTagId(null);
                          setEditingName('');
                          setError(null);
                        }}
                        style={styles.iconBtn}
                        accessibilityLabel="Cancel"
                      >
                        <Ionicons name="close" size={18} color={Colors.textSecondary} />
                      </Pressable>
                    </View>
                  ) : (
                    <>
                      <View style={styles.tagNameGroup}>
                        <View style={styles.tagDot} />
                        <Text style={styles.tagName}>{tag.name}</Text>
                        {tag.isAll ? (
                          <View style={styles.defaultBadge}>
                            <Text style={styles.defaultBadgeText}>Default</Text>
                          </View>
                        ) : null}
                      </View>
                      {!tag.isAll ? (
                        <View style={styles.actions}>
                          <Pressable
                            onPress={() => handleStartEdit(tag)}
                            style={styles.iconBtn}
                            disabled={busy}
                            accessibilityLabel={`Edit ${tag.name}`}
                          >
                            <Ionicons name="pencil" size={16} color={Colors.textSecondary} />
                          </Pressable>
                          <Pressable
                            onPress={() => handleConfirmDelete(tag)}
                            style={[styles.iconBtn, styles.deleteIconBtn]}
                            disabled={busy}
                            accessibilityLabel={`Delete ${tag.name}`}
                          >
                            <Ionicons name="trash-outline" size={16} color={Colors.error} />
                          </Pressable>
                        </View>
                      ) : null}
                    </>
                  )}
                </View>
              );
            })}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'flex-end',
  },
  backdropTap: {
    flex: 1,
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xxl,
    maxHeight: '78%',
    borderTopWidth: 2,
    borderColor: Colors.border,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: Radii.pill,
    backgroundColor: Colors.borderStrong,
    alignSelf: 'center',
    marginBottom: Spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  input: {
    flex: 1,
    minHeight: 44,
    backgroundColor: Colors.background,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    fontSize: 15,
    color: Colors.text,
  },
  addBtn: {
    minWidth: 74,
  },
  errorBox: {
    backgroundColor: Colors.errorSoft,
    borderRadius: Radii.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  errorText: {
    color: Colors.errorText,
    fontSize: 13,
    fontWeight: '600',
  },
  list: {
    marginTop: Spacing.xs,
  },
  listContent: {
    gap: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.background,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    minHeight: 50,
  },
  tagNameGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
    flexWrap: 'wrap',
  },
  tagDot: {
    width: 8,
    height: 8,
    borderRadius: Radii.pill,
    backgroundColor: Colors.yellow,
  },
  tagName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  defaultBadge: {
    backgroundColor: Colors.yellowSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  defaultBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.yellowDeepText,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteIconBtn: {
    backgroundColor: Colors.errorSoft,
  },
  saveIconBtn: {
    backgroundColor: Colors.success,
  },
  editContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  editInput: {
    flex: 1,
    minHeight: 36,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.yellowShadow,
    borderRadius: Radii.sm,
    paddingHorizontal: Spacing.sm,
    fontSize: 15,
    color: Colors.text,
  },
});
