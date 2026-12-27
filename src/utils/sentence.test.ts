import assert from 'node:assert/strict';
import test from 'node:test';
import type { Sentence } from '../types';
import {
  calculateAccuracy,
  createBlank,
  filterSentencesByTimeRange,
  isAnswerCorrect,
  pickRandomSentence,
  splitSentenceAroundTarget,
  tokenizeSentence,
} from './sentence';

function makeSentence(overrides: Partial<Sentence> = {}): Sentence {
  const text = overrides.sentence ?? 'We need to investigate this issue carefully.';
  const missingWord = overrides.missingWord ?? 'investigate';
  const start = overrides.wordStart ?? text.indexOf(missingWord);
  return {
    id: overrides.id ?? 1,
    sentence: text,
    missingWord,
    wordStart: start,
    wordEnd: overrides.wordEnd ?? start + missingWord.length,
    vietnameseMeaning: overrides.vietnameseMeaning ?? 'điều tra',
    createdAt: overrides.createdAt ?? Date.now(),
    tags: overrides.tags ?? [],
  };
}

test('tokenizeSentence preserves punctuation and offsets', () => {
  const text = "I don't think it's well-known, right?";
  const tokens = tokenizeSentence(text);
  const words = tokens.filter((t) => t.isWord).map((t) => t.text);
  assert.deepEqual(words, ['I', "don't", 'think', "it's", 'well-known', 'right']);
  assert.equal(tokens.map((t) => t.text).join(''), text);
  for (const token of tokens) {
    assert.equal(text.slice(token.start, token.end), token.text);
  }
});

test('splitSentenceAroundTarget targets exact duplicate occurrence', () => {
  const text = 'She went to the park to relax.';
  const secondToStart = text.lastIndexOf('to');
  const s = makeSentence({
    sentence: text,
    missingWord: 'to',
    wordStart: secondToStart,
    wordEnd: secondToStart + 2,
  });
  const parts = splitSentenceAroundTarget(s);
  assert.equal(parts.before, 'She went to the park ');
  assert.equal(parts.target, 'to');
  assert.equal(parts.after, ' relax.');
});

test('createBlank matches exact character length', () => {
  assert.equal(createBlank('investigate'), '___________');
  assert.equal(createBlank('investigate').length, 11);
  assert.equal(createBlank('go'), '__');
});

test('isAnswerCorrect trims whitespace and ignores case', () => {
  assert.equal(isAnswerCorrect('  Investigate  ', 'investigate'), true);
  assert.equal(isAnswerCorrect('INVESTIGATE', 'investigate'), true);
  assert.equal(isAnswerCorrect('investigat', 'investigate'), false);
  assert.equal(isAnswerCorrect('', 'investigate'), false);
});

test('filterSentencesByTimeRange filters 7d, 30d, and all accurately', () => {
  const now = 1_800_000_000_000;
  const day = 24 * 60 * 60 * 1000;
  const list = [
    makeSentence({ id: 1, createdAt: now - 2 * day }),
    makeSentence({ id: 2, createdAt: now - 12 * day }),
    makeSentence({ id: 3, createdAt: now - 45 * day }),
  ];

  assert.deepEqual(
    filterSentencesByTimeRange(list, '7d', now).map((s) => s.id),
    [1],
  );
  assert.deepEqual(
    filterSentencesByTimeRange(list, '30d', now).map((s) => s.id),
    [1, 2],
  );
  assert.deepEqual(
    filterSentencesByTimeRange(list, 'all', now).map((s) => s.id),
    [1, 2, 3],
  );
});

test('pickRandomSentence avoids repeating excluded id when multiple exist', () => {
  const list = [makeSentence({ id: 1 }), makeSentence({ id: 2 }), makeSentence({ id: 3 })];
  const picked = pickRandomSentence(list, 1, () => 0);
  assert.equal(picked?.id, 2);
  assert.equal(pickRandomSentence([list[0]], 1)?.id, 1);
  assert.equal(pickRandomSentence([], null), null);
});

test('calculateAccuracy matches spec format example', () => {
  assert.equal(calculateAccuracy(8, 10), 80);
  assert.equal(calculateAccuracy(0, 0), 0);
  assert.equal(calculateAccuracy(1, 3), 33);
});
