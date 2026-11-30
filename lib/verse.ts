import type { Gift } from "../components/Island";
export type PageLevel = {
  number: number;
  start: number;
  end: number;
  topics: string[];
  blankPages: number[];
};
export type Quiz = {
  page?: number;
  id: string;
  en: string;
  ta: string;
  model: string;
  kind: string;
  hint: string;
  choices: string[];
};
export type Mission = {
  core?: boolean;
  id: string;
  title: string;
  page: number;
  source: string;
  en: string;
  ta: string;
  glossary: { en: string; ta: string }[];
  questions: Quiz[];
};
export type Book = {
  id: string;
  title: string;
  file: string;
  pageCount: number;
  levels: PageLevel[];
  topics: Mission[];
  uploaded?: boolean;
  original?: string;
};
export type Entitlement = {
  lesson: string;
  topic: string;
  reward: Gift | null;
  slot: number | null;
};
export type Evidence = {
  id?: string;
  lesson: string;
  topic: string;
  question: string;
  earned: number;
  max: number;
  guided: boolean;
  at: number;
  answer: string;
  prompt: string;
  section: string;
  kind?: string;
};
export type English = {
  model: string;
  stage: number;
  lesson: string;
  topic: string;
  correct: boolean;
  guided: boolean;
  skill: string;
  at: number;
  suggestNext?: boolean;
};
export type State = {
  introduced: string[];
  lessons: Book[];
  attempts: Evidence[];
  entitlements: Entitlement[];
  englishAttempts: English[];
};
export const empty: State = {
  introduced: [],
  lessons: [],
  attempts: [],
  entitlements: [],
  englishAttempts: [],
};
export const ta = {
  nav: ["முகப்பு", "கற்க", "என் உலகம்", "என் விவரம்"],
  stages: [
    "புரிதல்",
    "சொல் அறிமுகம்",
    "சொற்றொடர்",
    "உரையாடல்",
    "தனித்து விளக்குதல்",
  ],
  gift: {
    tree: "அறிவு மரம்",
    garden: "மலர்த் தோட்டம்",
    greenhouse: "பசுமைக் குடில்",
  },
  card: {
    tree: "இலைகள் சூரிய ஒளியைப் பயன்படுத்தி மரத்துக்கான உணவை உருவாக்குகின்றன.",
    garden:
      "தோட்டத்துச் செடிகள் நீரையும் கார்பன் டைஆக்சைடையும் பயன்படுத்தி உணவை உருவாக்குகின்றன.",
    greenhouse:
      "குடிலில் வளரும் செடிகளுக்கும் ஒளி, நீர், கார்பன் டைஆக்சைடு தேவை.",
  },
};
export const isSample = (b: Book) =>
  b.id === "photosynthesis" ||
  b.original === "photosynthesis" ||
  b.topics.some((t) => t.id === "energy" && Boolean(t.ta));
export const bookTitle = (b: Book) =>
  isSample(b) ? "தாவரங்கள் உணவு தயாரிப்பது எப்படி?" : b.title;
export const missionTitle = (b: Book, m: Mission) =>
  isSample(b) && m.id === "energy" ? "ஒளிச்சேர்க்கை" : m.title;
export function getPref<T>(k: string, v: T): T {
  try {
    return JSON.parse(localStorage.getItem("kv." + k) || "null") ?? v;
  } catch {
    return v;
  }
}
export function pref(k: string, v: unknown) {
  try {
    localStorage.setItem("kv." + k, JSON.stringify(v));
  } catch {
    window.dispatchEvent(new Event("kv-storage-error"));
  }
}
export function friendlyError(e: unknown) {
  const detail = e instanceof Error ? e.message : String(e);
  if (/[஀-௿]/.test(detail)) return detail;
  const s = detail.toLowerCase();
  if (s.includes("abort")) return "பதிவேற்றம் நிறுத்தப்பட்டது.";
  if (/encrypt|password/.test(s))
    return "பூட்டப்பட்ட PDF. கடவுச்சொல் இல்லாத கோப்பைத் தேர்வு செய்யுங்கள்.";
  if (/scan|empty|readable|extract|selectable/.test(s))
    return "படங்களாக உள்ள பக்கங்களைப் படிக்க முடியவில்லை. உரையைத் தேர்ந்தெடுக்கக்கூடிய PDF தேவை.";
  if (/large|limit|pages|mb/.test(s))
    return "கோப்பு அளவு அல்லது பக்க வரம்பை மீறியுள்ளது. சிறிய PDF தேர்வு செய்யுங்கள்.";
  if (/pdf|malform|corrupt/.test(s))
    return "PDF கோப்பைத் திறக்க முடியவில்லை. வேறு PDF தேர்வு செய்யுங்கள்.";
  return "இந்தச் செயலை முடிக்க முடியவில்லை. உள்ளூர் சேவையைச் சரிபார்த்து மீண்டும் முயலுங்கள்.";
}
