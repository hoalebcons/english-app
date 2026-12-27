import * as SQLite from 'expo-sqlite';
import type { NewSentenceInput, Sentence, Tag } from '../types';

const DB_NAME = 'my_english.db';

const DEFAULT_TAGS = [
  { name: 'Daily', sortOrder: 1, isAll: 0 },
  { name: 'Business', sortOrder: 2, isAll: 0 },
  { name: 'Travel', sortOrder: 3, isAll: 0 },
  { name: 'All', sortOrder: 4, isAll: 1 },
] as const;

interface TagRow {
  id: number;
  name: string;
  sort_order: number;
  is_all: number;
}

interface SentenceRow {
  id: number;
  sentence: string;
  missing_word: string;
  word_start: number;
  word_end: number;
  vietnamese_meaning: string;
  created_at: number;
}

interface SentenceTagRow {
  sentence_id: number;
  tag_id: number;
  tag_name: string;
  tag_sort_order: number;
  tag_is_all: number;
}

let dbInstance: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function mapTagRow(row: TagRow): Tag {
  return {
    id: row.id,
    name: row.name,
    sortOrder: row.sort_order,
    isAll: row.is_all === 1,
  };
}

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const db = await SQLite.openDatabaseAsync(DB_NAME);
    await db.execAsync(`
      PRAGMA foreign_keys = ON;
      PRAGMA journal_mode = WAL;

      CREATE TABLE IF NOT EXISTS tags (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE COLLATE NOCASE,
        sort_order INTEGER NOT NULL DEFAULT 0,
        is_all INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS sentences (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sentence TEXT NOT NULL,
        missing_word TEXT NOT NULL,
        word_start INTEGER NOT NULL,
        word_end INTEGER NOT NULL,
        vietnamese_meaning TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS sentence_tags (
        sentence_id INTEGER NOT NULL,
        tag_id INTEGER NOT NULL,
        PRIMARY KEY (sentence_id, tag_id),
        FOREIGN KEY (sentence_id) REFERENCES sentences(id) ON DELETE CASCADE,
        FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_sentences_created_at
        ON sentences(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_sentence_tags_tag_id
        ON sentence_tags(tag_id);
    `);

    const countRow = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM tags',
    );
    if (!countRow || countRow.count === 0) {
      await db.withTransactionAsync(async () => {
        for (const tag of DEFAULT_TAGS) {
          await db.runAsync(
            'INSERT OR IGNORE INTO tags (name, sort_order, is_all) VALUES (?, ?, ?)',
            tag.name,
            tag.sortOrder,
            tag.isAll,
          );
        }
      });
    } else {
      // Ensure the built-in All filter tag always exists.
      const allTag = await db.getFirstAsync<TagRow>(
        'SELECT * FROM tags WHERE is_all = 1 LIMIT 1',
      );
      if (!allTag) {
        const existingAllByName = await db.getFirstAsync<TagRow>(
          'SELECT * FROM tags WHERE LOWER(name) = LOWER(?) LIMIT 1',
          'All',
        );
        if (existingAllByName) {
          await db.runAsync(
            'UPDATE tags SET is_all = 1, sort_order = 9999 WHERE id = ?',
            existingAllByName.id,
          );
        } else {
          await db.runAsync(
            'INSERT INTO tags (name, sort_order, is_all) VALUES (?, ?, 1)',
            'All',
            9999,
          );
        }
      }
    }

    dbInstance = db;
    return db;
  })();

  try {
    return await initPromise;
  } catch (error) {
    initPromise = null;
    throw error;
  }
}

export async function fetchAllTags(): Promise<Tag[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<TagRow>(
    'SELECT id, name, sort_order, is_all FROM tags ORDER BY is_all ASC, sort_order ASC, id ASC',
  );
  return rows.map(mapTagRow);
}

export async function createTag(rawName: string): Promise<Tag> {
  const name = rawName.trim();
  if (!name) {
    throw new Error('Enter a tag name.');
  }

  const db = await getDatabase();
  const existing = await db.getFirstAsync<TagRow>(
    'SELECT id, name, sort_order, is_all FROM tags WHERE LOWER(name) = LOWER(?)',
    name,
  );
  if (existing) {
    throw new Error('Tag already exists.');
  }

  const maxOrderRow = await db.getFirstAsync<{ max_order: number | null }>(
    'SELECT MAX(sort_order) as max_order FROM tags WHERE is_all = 0',
  );
  const nextOrder = (maxOrderRow?.max_order ?? 0) + 1;

  const result = await db.runAsync(
    'INSERT INTO tags (name, sort_order, is_all) VALUES (?, ?, 0)',
    name,
    nextOrder,
  );

  // Keep built-in All tag ordered after newly added tags.
  await db.runAsync(
    'UPDATE tags SET sort_order = ? WHERE is_all = 1',
    nextOrder + 1,
  );

  return {
    id: result.lastInsertRowId,
    name,
    sortOrder: nextOrder,
    isAll: false,
  };
}

export async function updateTagName(tagId: number, rawName: string): Promise<void> {
  const name = rawName.trim();
  if (!name) {
    throw new Error('Enter a tag name.');
  }

  const db = await getDatabase();
  const target = await db.getFirstAsync<TagRow>(
    'SELECT id, name, sort_order, is_all FROM tags WHERE id = ?',
    tagId,
  );
  if (!target) {
    throw new Error('Tag not found.');
  }
  if (target.is_all === 1) {
    throw new Error('Cannot rename default All filter.');
  }

  const duplicate = await db.getFirstAsync<TagRow>(
    'SELECT id FROM tags WHERE LOWER(name) = LOWER(?) AND id != ?',
    name,
    tagId,
  );
  if (duplicate) {
    throw new Error('Tag already exists.');
  }

  await db.runAsync('UPDATE tags SET name = ? WHERE id = ?', name, tagId);
}

export async function deleteTagById(tagId: number): Promise<void> {
  const db = await getDatabase();
  const target = await db.getFirstAsync<TagRow>(
    'SELECT id, is_all FROM tags WHERE id = ?',
    tagId,
  );
  if (!target) {
    return;
  }
  if (target.is_all === 1) {
    throw new Error('Cannot delete default All filter.');
  }

  await db.runAsync('DELETE FROM tags WHERE id = ?', tagId);
}

export async function fetchAllSentences(): Promise<Sentence[]> {
  const db = await getDatabase();
  const [sentenceRows, relationRows] = await Promise.all([
    db.getAllAsync<SentenceRow>(
      `SELECT id, sentence, missing_word, word_start, word_end, vietnamese_meaning, created_at
       FROM sentences
       ORDER BY created_at DESC, id DESC`,
    ),
    db.getAllAsync<SentenceTagRow>(
      `SELECT st.sentence_id, t.id as tag_id, t.name as tag_name,
              t.sort_order as tag_sort_order, t.is_all as tag_is_all
       FROM sentence_tags st
       INNER JOIN tags t ON t.id = st.tag_id
       ORDER BY t.is_all ASC, t.sort_order ASC, t.id ASC`,
    ),
  ]);

  const tagMap = new Map<number, Tag[]>();
  for (const rel of relationRows) {
    const list = tagMap.get(rel.sentence_id) ?? [];
    list.push({
      id: rel.tag_id,
      name: rel.tag_name,
      sortOrder: rel.tag_sort_order,
      isAll: rel.tag_is_all === 1,
    });
    tagMap.set(rel.sentence_id, list);
  }

  return sentenceRows.map((row) => ({
    id: row.id,
    sentence: row.sentence,
    missingWord: row.missing_word,
    wordStart: row.word_start,
    wordEnd: row.word_end,
    vietnameseMeaning: row.vietnamese_meaning,
    createdAt: row.created_at,
    tags: tagMap.get(row.id) ?? [],
  }));
}

export async function deleteSentenceById(sentenceId: number): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    // Remove tag links explicitly before deleting the sentence.
    await db.runAsync(
      'DELETE FROM sentence_tags WHERE sentence_id = ?',
      sentenceId,
    );
    await db.runAsync('DELETE FROM sentences WHERE id = ?', sentenceId);
  });
}

export async function insertSentence(input: NewSentenceInput): Promise<Sentence> {
  const db = await getDatabase();
  const now = Date.now();
  const uniqueTagIds = Array.from(new Set(input.tagIds));
  let insertedId = 0;

  await db.withTransactionAsync(async () => {
    const result = await db.runAsync(
      `INSERT INTO sentences (
        sentence, missing_word, word_start, word_end, vietnamese_meaning, created_at
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      input.sentence,
      input.missingWord,
      input.wordStart,
      input.wordEnd,
      input.vietnameseMeaning,
      now,
    );
    insertedId = result.lastInsertRowId;

    for (const tagId of uniqueTagIds) {
      await db.runAsync(
        'INSERT OR IGNORE INTO sentence_tags (sentence_id, tag_id) VALUES (?, ?)',
        insertedId,
        tagId,
      );
    }
  });

  const tags = await db.getAllAsync<TagRow>(
    `SELECT t.id, t.name, t.sort_order, t.is_all
     FROM tags t
     INNER JOIN sentence_tags st ON st.tag_id = t.id
     WHERE st.sentence_id = ?
     ORDER BY t.is_all ASC, t.sort_order ASC, t.id ASC`,
    insertedId,
  );

  return {
    id: insertedId,
    sentence: input.sentence,
    missingWord: input.missingWord,
    wordStart: input.wordStart,
    wordEnd: input.wordEnd,
    vietnameseMeaning: input.vietnameseMeaning,
    createdAt: now,
    tags: tags.map(mapTagRow),
  };
}
