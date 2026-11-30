"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Leaf,
  Volume2,
  Send,
  Lightbulb,
  Check,
  Languages,
  ClipboardCheck,
  Sun,
  Cloud,
  Droplets,
  Award,
  Compass,
  Mic,
} from "lucide-react";
import {
  Book,
  Mission,
  State,
  ta,
  isSample,
  missionTitle,
  getPref,
  pref,
  friendlyError,
} from "../lib/verse";
import { api, post, Reply, Health } from "../lib/studio";
import { sampleIntroduction, sampleNarration } from "../lib/sample-narration";
import Voice, { Playback } from "./Voice";
import { Sprout } from "./Island";
type Activity = {
  ta: string;
  choices: string[];
  hint: string;
  skill: string;
  model: string;
  id?: string;
};
type Result = {
  earned: number;
  max: number;
  mastered: boolean;
  evidence: { point: string; evidence: string | null }[];
  model: string;
};
type EnglishResult = { correct: boolean; suggestNext: boolean; model: string };
type Props = {
  assess: boolean;
  book: Book;
  mission: Mission;
  stage: number;
  health: Health | null;
  state: State;
  refresh: () => Promise<void>;
  setStage: (v: number) => void;
  notify: (v: string) => void;
};
const modeText = (mode: string) =>
  /local model/i.test(mode)
    ? "உள்ளூர் AI பதில்"
    : /sample|authored|curated/i.test(mode)
      ? "தொகுக்கப்பட்ட மாதிரிப் பதில்"
      : /translat/i.test(mode)
        ? "உள்ளூர் மொழிபெயர்ப்பு"
        : "மூலப் பக்க வாசிப்பு";
export default function Journey({
  assess,
  book,
  mission: m,
  stage,
  health,
  state,
  refresh,
  setStage,
  notify,
}: Props) {
  const sample = isSample(book),
    key = book.id + "." + m.id;
  const [mode, M] = useState<"talk" | "english" | "assess">(
      assess ? "assess" : "talk",
    ),
    [text, T] = useState(""),
    [original, O] = useState(""),
    [busy, B] = useState(false),
    [reply, R] = useState<Reply | null>(null),
    [audio, P] = useState<Playback | null>(null),
    [voiceStatus, V] = useState("Ready"),
    [english, E] = useState<Activity | null>(null),
    [englishResult, ER] = useState<EnglishResult | null>(null),
    [index, I] = useState(0),
    [hint, H] = useState(false),
    [result, Q] = useState<Result | null>(null);
  const [round, setRound] = useState(0);
  const stamp = useRef(""),
    [lastQuestion, LQ] = useState(""),
    [sessionReady, SR] = useState(false);
  useEffect(() => {
    const i = Math.min(
      Math.max(0, getPref("question." + key, 0)),
      Math.max(0, m.questions.length - 1),
    );
    I(i);
    H(assess && getPref("hint." + key + "." + i, false));
    if (
      !assess &&
      getPref<string>("mode." + key, "talk") === "english" &&
      sample
    )
      M("english");
    SR(true);
  }, [key, m.questions.length, assess, sample]);
  useEffect(() => {
    if (mode !== "english") return;
    let active = true;
    E(null);
    api<Activity>("english/" + stage + "?lesson=" + encodeURIComponent(book.id))
      .then((v) => {
        if (active) E(v);
      })
      .catch((e) => {
        if (active) notify(friendlyError(e));
      });
    return () => {
      active = false;
    };
  }, [mode, stage, notify, book.id, round]);
  const q = m.questions[index],
    earned = state.entitlements.some(
      (v) => v.lesson === book.id && v.topic === m.id,
    ),
    tts = Boolean(health?.tts.languages?.includes("ta"));
  const vocab = m.glossary.slice(0, [1, 3, 4, 5, 6][stage - 1] || 1);
  const shownWords = vocab.map((w) => w.en).join("|");
  useEffect(() => {
    if (mode === "talk" && shownWords)
      void api(
        "vocabulary",
        post({ lesson: book.id, topic: m.id, words: shownWords.split("|") }),
      ).catch(() => {});
  }, [mode, shownWords, book.id, m.id]);
  const intro =
    isSample(book) && m.id === "energy"
      ? sampleIntroduction.text
      : m.ta || m.source;
  const citation =
    mode === "assess" ? (q?.page ?? m.page) : (reply?.page ?? m.page);
  const evidenceSource =
    mode === "assess" && q?.page
      ? book.topics.find((t) => t.page === q.page)
      : book.topics.find((t) => t.id === reply?.topic);
  const response = reply ? reply.tamil || reply.english : intro;
  const playbackLanguage = /[\u0B80-\u0BFF]/.test(response) ? "ta" : "en";
  const canSpeak = Boolean(health?.tts.languages?.includes(playbackLanguage));
  const fixed = sample ? sampleNarration[response] : undefined;
  function speak(value: string, lang = "ta", src?: string) {
    P({ text: value, lang, src, token: Date.now() });
  }
  function resetInput() {
    T("");
    O("");
    stamp.current = "";
    P(null);
  }
  function changeMode(next: "english" | "talk") {
    resetInput();
    H(false);
    ER(null);
    M(next);
    pref("mode." + key, next);
  }
  function changeIndex(i: number) {
    I(i);
    pref("question." + key, i);
    H(getPref("hint." + key + "." + i, false));
    Q(null);
    resetInput();
  }
  function update(value: string) {
    T(value);
    stamp.current = "";
    Q(null);
    ER(null);
  }
  async function submit(message = text) {
    if (busy || !message.trim()) return;
    B(true);
    const payload = {
      request_id: stamp.current || (stamp.current = crypto.randomUUID()),
      lesson: book.id,
      topic: m.id,
      answer: message.trim(),
      guided: hint,
      stage,
    };
    try {
      if (mode === "talk") {
        const r = await api<Reply>(
          "tutor",
          post({
            lesson: book.id,
            topic: m.id,
            message,
            stage,
            language: "ta",
          }),
        );
        LQ(message);
        R(r);
        resetInput();
        if (r.tamil && tts) speak(r.tamil);
        else if (sample && sampleNarration[r.tamil])
          speak(r.tamil, "ta", sampleNarration[r.tamil]);
      } else if (mode === "english") {
        const r = await api<EnglishResult>(
          "english",
          post({ ...payload, activity: english?.id }),
        );
        ER(r);
        await refresh();
      } else {
        const r = await api<Result>(
          "evaluate",
          post({ ...payload, question: q.id, original }),
        );
        Q(r);
        await refresh();
      }
    } catch (e) {
      notify(friendlyError(e));
    } finally {
      B(false);
    }
  }
  const capturing = [
    "Listening",
    "Transcribing",
    "Opening microphone",
  ].includes(voiceStatus);
  const voice = (
    <Voice
      key={mode}
      play={audio}
      language={mode === "english" ? "en" : "ta"}
      stt={Boolean(health?.stt.ready)}
      onStatus={V}
      onError={notify}
      onText={(s) => {
        update(s);
        O(s);
      }}
      caption={
        mode === "talk" ? "துளிருடன் பேசுங்கள்" : "உங்கள் பதிலைச் சொல்லுங்கள்"
      }
      disabled={busy}
    />
  );
  const input = (
    <label className="answer-field">
      {original
        ? "கேட்ட உரையைச் சரிபார்த்து உறுதிப்படுத்துங்கள்"
        : mode === "talk"
          ? "உங்கள் கேள்வி"
          : "உங்கள் பதில்"}
      <textarea
        data-testid="answer-input"
        value={text}
        onChange={(e) => update(e.target.value)}
        maxLength={1800}
        rows={2}
        placeholder={
          mode === "talk"
            ? "பேசுங்கள் அல்லது இங்கே எழுதுங்கள்…"
            : "பேசலாம், தேர்வு செய்யலாம் அல்லது எழுதலாம்…"
        }
      />
    </label>
  );
  function options(values: string[] | undefined) {
    return (
      <div className="answer-options">
        {values?.map((v, i) => (
          <button
            key={v}
            data-testid={"choice-" + i}
            disabled={busy || capturing}
            className={text === v ? "selected" : ""}
            onClick={() => update(v)}
          >
            <span>{String.fromCharCode(65 + i)}</span>
            {v}
            {text === v && <Check size={15} />}
          </button>
        ))}
      </div>
    );
  }
  const recordHint = () => {
    H(true);
    if (mode === "assess") pref("hint." + key + "." + index, true);
  };
  return (
    <>
      <Link className="back" href="/learn/">
        <ArrowLeft size={16} /> நூலகம்
      </Link>
      <div className="page-heading compact">
        <div>
          <div className="kicker">
            <span />{" "}
            {mode === "talk"
              ? "குரல் வகுப்பறை"
              : mode === "english"
                ? "மொழிப் பயிற்சி"
                : "பாட மதிப்பீடு"}
          </div>
          <h1>{missionTitle(book, m)}</h1>
          <p>
            {book.file} · பக்கம் {m.page}
          </p>
        </div>
        <Sprout state={busy ? "thinking" : voiceStatus.toLowerCase()} />
      </div>
      {mode === "talk" && (
        <div className="class-grid">
          <section className="panel tutor-panel">
            <div className="section-title">
              <span className="tag lavender">
                <Mic size={14} /> துளிர் வகுப்பறை
              </span>
              <span className="mode-note">
                {reply
                  ? modeText(reply.mode)
                  : sample
                    ? "தொகுக்கப்பட்ட மாதிரிப் பாடம்"
                    : "மூலப் பக்க வாசிப்பு"}
              </span>
            </div>
            {lastQuestion && (
              <p className="question-readback">{lastQuestion}</p>
            )}
            <h2>{sample ? "இலைகளின் சமையலறை" : m.title}</h2>
            <p className="lesson-text" role="status" data-testid="tutor-reply">
              {response}
            </p>
            <div className="caption-tools">
              <small>
                <BookOpen size={14} /> பக்கம் {citation}
              </small>
              {(canSpeak || fixed) && (
                <button
                  className="text-link"
                  onClick={() =>
                    speak(
                      response,
                      playbackLanguage,
                      canSpeak ? undefined : fixed,
                    )
                  }
                >
                  <Volume2 size={17} />
                  {canSpeak
                    ? playbackLanguage === "ta"
                      ? "தமிழில் கேட்க"
                      : "ஆங்கில மூலத்தைக் கேட்க"
                    : "மாதிரிப் பாட ஒலி"}
                </button>
              )}
            </div>
            {!sample && !m.ta && (
              <p className="mode-note">
                {!health?.model.enabled
                  ? "பக்க வாசிப்பு முறை. உள்ளூர் AI இயக்கப்படவில்லை."
                  : !health.model.ready
                    ? "உள்ளூர் AI கிடைக்கவில்லை. மூலப் பக்கத்தைப் படிக்கலாம்."
                    : reply && reply.mode !== "Local model"
                      ? "இந்தக் கேள்விக்கு AI பதிலை உறுதிப்படுத்த முடியவில்லை."
                      : "உங்கள் PDF பக்கத்திலிருந்து உள்ளூர் AI பதில் அளிக்கும்."}
              </p>
            )}
            {voice}
            {input}
            <div className="actions">
              <button
                className="primary"
                data-testid="tutor-send"
                disabled={busy || capturing || !text.trim()}
                onClick={() => void submit()}
              >
                <Send size={16} />
                {busy ? "பதில் தயாராகிறது…" : "கேள்வியை அனுப்பு"}
              </button>
            </div>
            <div className="prompt-choices">
              {[
                "எனக்கு இந்தப் பாடம் புரியல",
                "இன்னும் எளிதாகச் சொல்லுங்கள்",
              ].map((v) => (
                <button
                  key={v}
                  disabled={busy || capturing}
                  onClick={() => void submit(v)}
                >
                  {v}
                </button>
              ))}
            </div>
          </section>
          <aside className="class-side">
            {sample && (
              <div className="concept-card">
                <div className="kicker">
                  <Leaf size={15} /> கருத்துப் படம்
                </div>
                <h3>இலை உணவு தயாரிக்கிறது</h3>
                <div className="formula">
                  {[
                    [Sun, "ஒளி"],
                    [Droplets, "நீர்"],
                    [Cloud, "கார்பன் டைஆக்சைடு"],
                  ].map(([Icon, t]) => {
                    const J = Icon as typeof Sun;
                    return (
                      <div key={String(t)}>
                        <J />
                        <small>{String(t)}</small>
                      </div>
                    );
                  })}
                </div>
                <div className="formula-result">
                  <Leaf /> சர்க்கரை + ஆக்சிஜன்
                </div>
              </div>
            )}
            {sample && stage >= 3 && (
              <section className="panel">
                <div className="kicker">
                  <Languages size={15} /> ஆங்கிலத்தில் முயலுங்கள்
                </div>
                <p lang="en">
                  {stage === 3
                    ? "Plants use ___ to make food."
                    : stage === 4
                      ? "Why does a plant need light?"
                      : "Explain what changes when a plant is moved into shade."}
                </p>
              </section>
            )}
            {m.glossary.length > 0 && (
              <section className="panel">
                <div className="kicker">
                  <Languages size={15} /> பாடச் சொற்கள்
                </div>
                {vocab.map((w) => (
                  <div key={w.en} className="vocab">
                    <b lang="en">{w.en}</b>
                    <span>{w.ta}</span>
                  </div>
                ))}
              </section>
            )}
          </aside>
        </div>
      )}
      {mode === "english" && (
        <section className="panel activity">
          <div className="kicker">
            <Languages size={15} /> நிலை {stage} · {ta.stages[stage - 1]}
          </div>
          <h2>{english?.ta || "பயிற்சியைத் திறக்கிறோம்…"}</h2>
          {english && (
            <>
              {options(english.choices)}
              {voice}
              {input}
              <div className="actions">
                <button
                  className="primary"
                  data-testid="english-submit"
                  disabled={
                    busy || capturing || !text.trim() || !!englishResult
                  }
                  onClick={() => void submit()}
                >
                  <Check size={17} /> பதிலைச் சரிபார்
                </button>
                <button className="secondary" onClick={recordHint}>
                  <Lightbulb size={17} /> குறிப்பு
                </button>
              </div>
              {hint && <p className="hint">{english.hint}</p>}
              {englishResult && (
                <div className="feedback" role="status">
                  <b>
                    {englishResult.correct
                      ? "இந்தப் பதில் பொருந்துகிறது."
                      : "மாதிரியைப் பார்த்து மீண்டும் முயலுங்கள்."}
                  </b>
                  <p lang="en">{englishResult.model}</p>
                  {englishResult.suggestNext && stage < 5 && (
                    <button
                      className="secondary"
                      onClick={() => {
                        setStage(stage + 1);
                        ER(null);
                        H(false);
                        resetInput();
                      }}
                    >
                      அடுத்த நிலையை முயல்க
                    </button>
                  )}
                  <button
                    className="text-link"
                    onClick={() => {
                      ER(null);
                      resetInput();
                      H(false);
                      setRound((r) => r + 1);
                    }}
                  >
                    அடுத்த பயிற்சி
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}
      {sessionReady && mode === "assess" && q && (
        <section className="panel activity">
          <div className="section-title">
            <div className="kicker">
              <ClipboardCheck size={16} /> அறிவியல் புரிதல்
            </div>
            <span className="tag lavender">
              கேள்வி {index + 1} / {m.questions.length}
            </span>
          </div>
          <h2>{q.ta || q.en}</h2>
          <p>தமிழிலோ ஆங்கிலத்திலோ பதிலளிக்கலாம்.</p>
          {options(q.choices)}
          {voice}
          {input}
          <div className="actions">
            <button
              className="primary"
              data-testid="check"
              disabled={busy || capturing || !text.trim() || !!result}
              onClick={() => void submit()}
            >
              <Check size={16} /> பதிலைச் சரிபார்
            </button>
            <button className="secondary" onClick={recordHint}>
              <Lightbulb size={17} /> குறிப்பு
            </button>
          </div>
          {hint && (
            <p className="hint">
              {q.hint || "மூலப் பக்கத்தை மீண்டும் படியுங்கள்."}
            </p>
          )}
          {result && (
            <div className="feedback" data-testid="feedback" role="status">
              <b>
                {result.earned} / {result.max} கருத்துகள் பொருந்தின
              </b>
              <p>
                {result.evidence
                  .map((v) => (v.evidence ? "✓ " : "○ ") + v.point)
                  .join(" · ")}
              </p>
              {result.earned < result.max && (
                <p>விடுபட்ட கருத்தைச் சேர்த்து மீண்டும் முயலுங்கள்.</p>
              )}
              {index < m.questions.length - 1 ? (
                <button
                  className="secondary"
                  data-testid="next-question"
                  onClick={() => changeIndex(index + 1)}
                >
                  அடுத்த கேள்வி
                </button>
              ) : (
                !earned && (
                  <button
                    className="secondary"
                    data-testid="next-question"
                    onClick={() => changeIndex(0)}
                  >
                    மீண்டும் பயில்க
                  </button>
                )
              )}
            </div>
          )}
          {earned && (
            <div className="earned">
              <Award size={26} />
              <div>
                <b>ஒளிச்சேர்க்கைத் தேர்ச்சி பெற்றீர்கள்!</b>
                <p>உங்கள் புரிதலுக்கான பரிசு காத்திருக்கிறது.</p>
                <Link
                  data-testid="reward-open"
                  className="primary"
                  href="/world/"
                >
                  என் பரிசைப் பார்க்க
                </Link>
              </div>
            </div>
          )}
        </section>
      )}
      <details className="source">
        <summary>
          <BookOpen size={17} /> மூலப் பக்கம் {citation}
        </summary>
        <p>{(evidenceSource || m).source}</p>
      </details>
      <div className="next-actions">
        {mode === "talk" && sample && (
          <button
            className="secondary"
            data-testid="english-start"
            onClick={() => changeMode("english")}
          >
            <Languages size={18} /> ஆங்கிலப் பயிற்சி
          </button>
        )}
        {mode === "english" && (
          <button className="secondary" onClick={() => changeMode("talk")}>
            <Mic size={17} /> வகுப்பறைக்குத் திரும்பு
          </button>
        )}
        {mode !== "assess" && m.questions.length > 0 && (
          <Link
            className="primary"
            data-testid="assessment-start"
            href="/assess/"
          >
            <ClipboardCheck size={17} /> புரிதலைச் சரிபார்
          </Link>
        )}
        <Link className="text-link" href="/">
          <Compass size={17} /> ஓய்வு எடுக்க
        </Link>
      </div>
    </>
  );
}
