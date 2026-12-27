export type Dialect = 'Fasih' | 'Mısır' | 'Şam' | 'Körfez' | 'Mağrip';
export type DialectFilter = 'Tümü' | Dialect;
export type WordPos = 'İsim' | 'Fiil' | 'Harf' | 'Bilmiyorum';
export type UsageContext = 'Günlük' | 'Resmi' | 'Sokak' | 'Akademik' | 'Ticari';
export type ThemeMode = 'light' | 'dark';
export type FontSizePreset = 'sm' | 'md' | 'lg' | 'xl';
export type ArabicFontPreset =
  | 'naskh'
  | 'bold'
  | 'tajawal'
  | 'noto_sans';

export interface MeaningEntry {
  id: string;
  text: string;
  note?: string;
  author: string;
  votes: number;
  userVote: -1 | 0 | 1;
  verified: boolean;
  createdAt: string;
}

export interface ExampleSentence {
  id: string;
  arabic: string;
  turkish: string;
  context: UsageContext;
  author: string;
  votes: number;
  userVote: 0 | 1;
}

export interface CommentReply {
  id: string;
  author: string;
  text: string;
  createdAt: string;
  hypes?: number;
  hypedByMe?: boolean;
  likes?: number;
  likedByMe?: boolean;
  replies?: CommentReply[];
}

export interface CommentTarget {
  key: string;
  type: 'form' | 'word' | 'meaning' | 'prep' | 'example';
  label: string;
  text: string;
  tr?: string;
}

export interface DiscussionComment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
  target?: CommentTarget;
  hypes?: number;
  hypedByMe?: boolean;
  likes?: number;
  likedByMe?: boolean;
  replies?: CommentReply[];
}

export interface VerbForms {
  muzari?: string;
  masdar?: string;
  emir?: string;
  maziTr?: string;
  muzariTr?: string;
  masdarTr?: string;
  emirTr?: string;
}

export interface VerbPreposition {
  id: string;
  prep: string;
  meaning: string;
}

export interface WordEntry {
  id: string;
  arabic: string;
  translit: string;
  root: string;
  pos: WordPos;
  subType?: string;
  dialect: Dialect;
  createdAt: string;
  bab?: string;
  verbForms?: VerbForms;
  plurals?: string[];
  relatedIds?: string[];
  prepositions?: VerbPreposition[];
  meanings: MeaningEntry[];
  examples: ExampleSentence[];
  comments: DiscussionComment[];
}

export interface AppSettings {
  theme: ThemeMode;
  showHareke: boolean;
  fontSize: FontSizePreset;
  fontFamily: ArabicFontPreset;
  downloadedDialects: Exclude<Dialect, 'Fasih'>[];
  showFasihPill: boolean;
  useBuiltInArabicKeyboard: boolean;
}

export interface DialectMeta {
  id: Dialect;
  description: string;
  core: boolean;
}

export const DIALECT_META: DialectMeta[] = [
  { id: 'Fasih', description: 'Standart ve Modern Arapça', core: true },
  { id: 'Mısır', description: 'Mısır ve Sudan günlük konuşması', core: false },
  { id: 'Şam', description: 'Suriye, Lübnan, Ürdün ve Filistin', core: false },
  { id: 'Körfez', description: 'Körfez ülkeleri ve Irak', core: false },
  { id: 'Mağrip', description: 'Fas, Cezayir ve Tunus', core: false },
];

export const OPTIONAL_DIALECTS: Exclude<Dialect, 'Fasih'>[] = [
  'Mısır',
  'Şam',
  'Körfez',
  'Mağrip',
];

export const DIALECT_FILTERS: DialectFilter[] = [
  'Tümü',
  'Fasih',
  'Mısır',
  'Şam',
  'Körfez',
  'Mağrip',
];

export const DIALECTS: Dialect[] = ['Fasih', 'Mısır', 'Şam', 'Körfez', 'Mağrip'];
export const POS_LIST: WordPos[] = ['İsim', 'Fiil', 'Harf', 'Bilmiyorum'];
export const CONTEXT_LIST: UsageContext[] = [
  'Günlük',
  'Resmi',
  'Sokak',
  'Akademik',
  'Ticari',
];
