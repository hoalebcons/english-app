export interface Tag {
  id: number;
  name: string;
  sortOrder: number;
  isAll: boolean;
}

export interface Sentence {
  id: number;
  sentence: string;
  missingWord: string;
  wordStart: number;
  wordEnd: number;
  vietnameseMeaning: string;
  createdAt: number;
  tags: Tag[];
}

export type ReviewTimeFilter = '7d' | '30d' | 'all';

export interface SentenceToken {
  text: string;
  start: number;
  end: number;
  isWord: boolean;
  wordIndex: number | null;
}

export interface NewSentenceInput {
  sentence: string;
  missingWord: string;
  wordStart: number;
  wordEnd: number;
  vietnameseMeaning: string;
  tagIds: number[];
}

export interface ReviewStats {
  correct: number;
  total: number;
}
