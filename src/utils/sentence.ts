import type { ReviewTimeFilter, Sentence, SentenceToken, Tag } from '../types';

const WORD_REGEX = /[A-Za-z]+(?:['’-][A-Za-z]+)*/g;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Splits an English sentence into word and non-word tokens with exact character offsets.
 * Preserves punctuation and spacing outside words.
 */
export function tokenizeSentence(sentence: string): SentenceToken[] {
  const tokens: SentenceToken[] = [];
  if (!sentence) return tokens;

  let lastIndex = 0;
  let wordCounter = 0;
  WORD_REGEX.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = WORD_REGEX.exec(sentence)) !== null) {
    const start = match.index;
    const text = match[0];
    const end = start + text.length;

    if (start > lastIndex) {
      tokens.push({
        text: sentence.slice(lastIndex, start),
        start: lastIndex,
        end: start,
        isWord: false,
        wordIndex: null,
      });
    }

    tokens.push({
      text,
      start,
      end,
      isWord: true,
      wordIndex: wordCounter++,
    });

    lastIndex = end;
  }

  if (lastIndex < sentence.length) {
    tokens.push({
      text: sentence.slice(lastIndex),
      start: lastIndex,
      end: sentence.length,
      isWord: false,
      wordIndex: null,
    });
  }

  return tokens;
}

/**
 * Splits a saved sentence into before, target word, and after segments using stored offsets.
 * Falls back to case-sensitive substring matching only if offsets are out of bounds.
 */
export function splitSentenceAroundTarget(sentence: Sentence): {
  before: string;
  target: string;
  after: string;
} {
  const text = sentence.sentence;
  const { wordStart, wordEnd, missingWord } = sentence;

  if (
    wordStart >= 0 &&
    wordEnd <= text.length &&
    wordStart < wordEnd &&
    text.slice(wordStart, wordEnd) === missingWord
  ) {
    return {
      before: text.slice(0, wordStart),
      target: text.slice(wordStart, wordEnd),
      after: text.slice(wordEnd),
    };
  }

  const fallbackIdx = text.indexOf(missingWord);
  if (fallbackIdx !== -1) {
    return {
      before: text.slice(0, fallbackIdx),
      target: text.slice(fallbackIdx, fallbackIdx + missingWord.length),
      after: text.slice(fallbackIdx + missingWord.length),
    };
  }

  return {
    before: text,
    target: '',
    after: '',
  };
}

/**
 * Creates the underscore blank matching the exact character count of the missing word.
 */
export function createBlank(word: string): string {
  return '_'.repeat(word.length);
}

/**
 * Compares user input against the expected missing word, ignoring case and outer spaces.
 */
export function isAnswerCorrect(userInput: string, missingWord: string): boolean {
  const normalizedUser = userInput.trim().toLowerCase();
  const normalizedExpected = missingWord.trim().toLowerCase();
  if (!normalizedExpected) return false;
  return normalizedUser === normalizedExpected;
}

/**
 * Filters sentences according to the Review time window.
 */
export function filterSentencesByTimeRange(
  sentences: Sentence[],
  filter: ReviewTimeFilter,
  now: number = Date.now(),
): Sentence[] {
  if (filter === 'all') return sentences;
  const windowDays = filter === '7d' ? 7 : 30;
  const cutoff = now - windowDays * DAY_MS;
  return sentences.filter((item) => item.createdAt >= cutoff);
}

/**
 * Filters sentences by both time range and context tag.
 */
export function filterSentences(
  sentences: Sentence[],
  timeFilter: ReviewTimeFilter,
  activeTag: Tag | null,
  now: number = Date.now(),
): Sentence[] {
  const byTime = filterSentencesByTimeRange(sentences, timeFilter, now);
  if (!activeTag || activeTag.isAll) return byTime;
  return byTime.filter((item) =>
    item.tags.some((tag) => tag.id === activeTag.id),
  );
}

/**
 * Picks a random sentence from the eligible pool.
 * Avoids repeating excluded IDs when provided.
 */
export function pickRandomSentence(
  pool: Sentence[],
  excludeIds?: number | number[] | null,
  randomFn: () => number = Math.random,
): Sentence | null {
  if (pool.length === 0) return null;

  const excludedSet = new Set(
    excludeIds === undefined || excludeIds === null
      ? []
      : Array.isArray(excludeIds)
        ? excludeIds
        : [excludeIds],
  );
  const candidates =
    excludedSet.size > 0 ? pool.filter((item) => !excludedSet.has(item.id)) : pool;

  if (candidates.length === 0) return null;
  const idx = Math.floor(randomFn() * candidates.length);
  return candidates[Math.min(idx, candidates.length - 1)];
}

/**
 * Calculates rounded percentage accuracy (0 - 100).
 */
export function calculateAccuracy(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((correct / total) * 100);
}
