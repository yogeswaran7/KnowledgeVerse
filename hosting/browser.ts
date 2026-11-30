import original from "../samples/plants.json";
import english from "./english.json";
import { empty, type Book, type Mission, type State } from "../lib/verse";

const baseBook: Book = {
  ...original,
  levels: [
    {
      number: 1,
      start: 1,
      end: original.pageCount,
      blankPages: [],
      topics: original.topics.map((m) => m.id),
    },
  ],
};
const initial = (): State => structuredClone({ ...empty, lessons: [baseBook] });
const normalized = (s: string) =>
  " " +
  (
    s
      .normalize("NFKC")
      .toLowerCase()
      .match(/[a-z0-9]+|[\u0B80-\u0BFF]+/g) || []
  ).join(" ") +
  " ";
const matches = (answer: string, term: string) =>
  normalized(answer).includes(normalized(term));
type Params = {
  lesson: string;
  topic: string;
  answer: string;
  activity: string;
  question: string;
  message: string;
  stage: number;
  guided: boolean;
  request_id: string;
  words: string[];
  reward: "tree" | "garden" | "greenhouse";
  slot: number;
};
type Criterion = { label: string; aliases: string[] };
let connection: Promise<IDBDatabase> | undefined;
function open() {
  return (connection ??= new Promise((resolve, reject) => {
    const r = indexedDB.open("knowledgeverse-public-v1", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("local");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  }));
}
async function transact(write: boolean, apply: (s: State) => unknown) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("local", write ? "readwrite" : "readonly"),
      store = tx.objectStore("local"),
      read = store.get("profile");
    let result: unknown;
    read.onsuccess = () => {
      try {
        const state: State = read.result || initial();
        result = apply(state);
        if (write) store.put(state, "profile");
      } catch (e) {
        reject(e);
        tx.abort();
      }
    };
    tx.oncomplete = () => resolve(result);
    tx.onerror = tx.onabort = () =>
      reject(tx.error || new Error("இந்த உலாவியில் சேமிக்க முடியவில்லை."));
  });
}
async function extract(
  blob: Blob,
  name: string,
  signal?: AbortSignal | null,
): Promise<Book> {
  if (
    !name.toLowerCase().endsWith(".pdf") ||
    blob.size > 10 * 1024 * 1024 ||
    !blob.size
  )
    throw Error("10 MB வரை உள்ள PDF தேவை.");
  const bytes = await blob.arrayBuffer(),
    hash = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
      (n) => n.toString(16).padStart(2, "0"),
    ).join("");
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = "/hosted/pdf.worker.min.mjs";
  const loading = pdf.getDocument({
    data: bytes,
    isEvalSupported: false,
    useSystemFonts: true,
  });
  const abort = () => {
    void loading.destroy();
  };
  signal?.throwIfAborted();
  signal?.addEventListener("abort", abort, { once: true });
  try {
    const doc = await loading.promise;
    if (doc.numPages > 400) throw Error("400 பக்கங்களுக்குள் உள்ள PDF தேவை.");
    const topics: Mission[] = [],
      blank: number[] = [];
    let size = 0;
    for (let page = 1; page <= doc.numPages; page++) {
      signal?.throwIfAborted();
      const sheet = await doc.getPage(page),
        content = await sheet.getTextContent(),
        lines = content.items
          .flatMap((i) => ("str" in i ? [i.str + (i.hasEOL ? "\n" : " ")] : []))
          .join("")
          .trim();
      sheet.cleanup();
      size += lines.length;
      if (size > 350000)
        throw Error("உரை வரம்பு மீறப்பட்டது. ஒரு சிறிய PDF தேர்ந்தெடுங்கள்.");
      if (!lines) {
        blank.push(page);
        continue;
      }
      const pieces = lines.match(/[\s\S]{1,1150}(?:\s|$)|[\s\S]{1,1150}/g) || [
        lines,
      ];
      pieces.forEach((source, i) => {
        const title = lines.split("\n")[0].trim();
        const term = (
          source.match(/[a-zA-Z]{4,}|[\u0B80-\u0BFF]{3,}/g) || []
        ).sort((a, b) => b.length - a.length)[0];
        const prompt = term ? source.replace(term, "____") : "";
        topics.push({
          id: "p" + page + "-" + (i + 1),
          page,
          title:
            i === 0 && title.length <= 65
              ? title
              : "பக்கம் " + page + " · " + (i + 1),
          source,
          en: "",
          ta: "",
          glossary: [],
          questions: term
            ? [
                {
                  id: "recall",
                  page,
                  en: prompt,
                  ta: "கோடிட்ட இடத்தை நிரப்புங்கள்: " + prompt,
                  model: term,
                  kind: "recall",
                  hint: "மூலப் பக்கத்தைப் பாருங்கள்.",
                  choices: [],
                },
              ]
            : [],
        });
      });
    }
    if (!topics.length)
      throw Error("ஸ்கேன் படங்களுக்கு உரை தேவை. உரையுள்ள PDF தேர்ந்தெடுங்கள்.");
    if (
      hash ===
      "9ae3630e355ee55475d266fe18a444b55d7a221797db47df46efacedd991006a"
    )
      return { ...baseBook, uploaded: true, original: baseBook.id, file: name };
    return {
      id: "note-" + hash,
      title: name.replace(/\.pdf$/i, ""),
      file: name,
      uploaded: true,
      pageCount: doc.numPages,
      topics,
      levels: Array.from({ length: Math.ceil(doc.numPages / 20) }, (_, i) => ({
        number: i + 1,
        start: i * 20 + 1,
        end: Math.min(20 * (i + 1), doc.numPages),
        topics: topics
          .filter((m) => Math.floor((m.page - 1) / 20) === i)
          .map((m) => m.id),
        blankPages: blank.filter((n) => Math.floor((n - 1) / 20) === i),
      })),
    };
  } finally {
    signal?.removeEventListener("abort", abort);
    await loading.destroy();
  }
}
export async function hostedApi<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const u = new URL(path, "https://app.invalid/"),
    route = u.pathname.slice(1);
  if (route === "health")
    return {
      stt: { ready: false },
      tts: { ready: false, languages: [] },
      model: { ready: false, enabled: false },
      storage: "IndexedDB",
    } as T;
  const upload =
    route === "notes"
      ? await extract(
          init?.body as Blob,
          u.searchParams.get("name") || "book.pdf",
          init?.signal,
        )
      : undefined;
  init?.signal?.throwIfAborted();
  const p: Params = typeof init?.body === "string" ? JSON.parse(init.body) : {};
  return (await transact(!!init?.method && route !== "tutor", (s) => {
    if (route === "state") return s;
    if (route === "session" && init?.method === "DELETE") {
      Object.assign(s, initial());
      return { reset: true };
    }
    if (upload) {
      s.lessons = [upload, ...s.lessons.filter((b) => b.id !== upload.id)];
      return upload;
    }
    if (route.startsWith("english/")) {
      const stage = Number(route.split("/")[1]),
        n = s.englishAttempts.filter(
          (a) => a.stage === stage && a.lesson === u.searchParams.get("lesson"),
        ).length;
      return english[stage - 1][n % 3];
    }
    const book = s.lessons.find((b) => b.id === p.lesson),
      m = book?.topics.find((t) => t.id === p.topic);
    if (!book || !m) throw Error("பாடத்தைத் திறக்கவும்.");
    const ent = s.entitlements.find(
      (e) => e.lesson === p.lesson && e.topic === p.topic,
    );
    if (route === "vocabulary") {
      s.introduced = [
        ...new Set([
          ...s.introduced,
          ...p.words.filter((w) => m.glossary.some((g) => g.en === w)),
        ]),
      ];
      return {};
    }
    if (route === "tutor") {
      const generic = /explain|easy|simpl|புரியல|எளித|விளக்கு|சொல்லு/i.test(
        p.message,
      );
      const relevant = normalized(p.message)
        .trim()
        .split(" ")
        .some(
          (w) =>
            w.length > 2 &&
            normalized(
              m.source +
                " " +
                m.ta +
                " " +
                m.title +
                " " +
                m.glossary.map((g) => g.en + " " + g.ta).join(" "),
            ).includes(" " + w + " "),
        );
      const ok = generic || relevant;
      return {
        tamil: ok
          ? m.ta
          : "இந்தக் கேள்விக்கான ஆதாரம் இந்தப் பகுதியில் கிடைக்கவில்லை.",
        english: ok ? m.en || m.source : "",
        page: m.page,
        topic: m.id,
        grounded: ok,
        mode: ok && m.ta ? "Authored sample explanation" : "Source excerpt",
      };
    }
    if (route === "english") {
      const a = english[p.stage - 1]?.find((a) => a.id === p.activity);
      if (!a) throw Error("பயிற்சியைத் திறக்கவும்.");
      const prev = s.englishAttempts.find(
        (x) => "id" in x && x.id === p.request_id,
      );
      if (prev) return prev;
      const row = {
        ...p,
        id: p.request_id,
        correct:
          a.groups.every((g) => g.some((t) => matches(p.answer, t))) &&
          !/\b(not|never)\b/i.test(p.answer),
        model: a.model,
        skill: a.skill,
        at: Date.now(),
        suggestNext: false,
      };
      s.englishAttempts.unshift(row);
      const records = s.englishAttempts.filter(
        (x) => x.stage === p.stage && x.lesson === p.lesson,
      );
      row.suggestNext =
        p.stage < 5 &&
        new Set(records.map((x) => x.model)).size >= 3 &&
        new Set(
          records.filter((x) => x.correct && !x.guided).map((x) => x.model),
        ).size >= 2;
      return row;
    }
    if (route === "evaluate") {
      const prev = s.attempts.find((x) => x.id === p.request_id);
      if (prev) return prev;
      const q = m.questions.find((q) => q.id === p.question);
      if (!q) throw Error("கேள்வியைத் தேர்ந்தெடுங்கள்.");
      const points = (q as typeof q & { points?: Criterion[] }).points || [
        { label: q.model, aliases: [q.model] },
      ];
      const evidence = points.map((pt) => ({
        point: pt.label,
        evidence: /\b(not|never|no)\b|இல்லை/i.test(p.answer)
          ? null
          : pt.aliases.find((t) => matches(p.answer, t)) || null,
      }));
      const row = {
        ...p,
        id: p.request_id,
        earned: evidence.filter((e) => e.evidence).length,
        max: points.length,
        evidence,
        model: q.model,
        at: Date.now(),
        section: m.title,
        prompt: q.en,
        kind: q.kind,
        mastered: !!ent,
      };
      s.attempts.unshift(row);
      if (m.core && !ent) {
        const rows = s.attempts.filter(
          (a) => a.lesson === p.lesson && a.topic === p.topic,
        );
        const best = m.questions.map(
          (q) =>
            rows
              .filter((a) => a.question === q.id)
              .sort((a, b) => b.earned - a.earned)[0],
        );
        if (
          best.every(Boolean) &&
          best.reduce((n, a) => n + a.earned, 0) >=
            0.8 * best.reduce((n, a) => n + a.max, 0) &&
          rows.some(
            (a) =>
              !a.guided &&
              ["understanding", "application"].includes(a.kind || "") &&
              a.earned === a.max,
          )
        ) {
          s.entitlements.push({
            lesson: p.lesson,
            topic: p.topic,
            reward: null,
            slot: null,
          });
          row.mastered = true;
        }
      }
      return row;
    }
    if (
      route === "reward" &&
      ent &&
      ["tree", "garden", "greenhouse"].includes(p.reward) &&
      (!ent.reward || ent.reward === p.reward)
    ) {
      ent.reward = p.reward;
      return ent;
    }
    if (
      route === "place" &&
      ent?.reward &&
      Number.isInteger(p.slot) &&
      p.slot >= 0 &&
      p.slot < 6 &&
      !s.entitlements.some((e) => e !== ent && e.slot === p.slot)
    ) {
      ent.slot = p.slot;
      return ent;
    }
    throw Error("இந்தச் செயலை முடிக்க முடியவில்லை.");
  })) as T;
}
