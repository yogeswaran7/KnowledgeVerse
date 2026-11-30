"use client";
import { useState } from "react";
import Link from "next/link";
import {
  Award,
  BookOpen,
  Compass,
  Leaf,
  LockKeyhole,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Volume2,
  Check,
  GraduationCap,
  Flower2,
  SlidersHorizontal,
  Mic,
} from "lucide-react";
import { Island, ObjectArt, Gift } from "./Island";
import {
  Book,
  Mission,
  State,
  ta,
  bookTitle,
  missionTitle,
  friendlyError,
} from "../lib/verse";
import { api, Health, post } from "../lib/studio";
type Shared = {
  state: State;
  refresh: () => Promise<void>;
  notify: (m: string) => void;
};
const gifts: Gift[] = ["tree", "garden", "greenhouse"];
export function GiftArt({ gift }: { gift: Gift }) {
  return (
    <svg viewBox="-48 -84 96 102" aria-hidden="true">
      <ObjectArt kind={gift} />
    </svg>
  );
}
export function World({ state, refresh, notify }: Shared) {
  const [active, A] = useState(""),
    [card, C] = useState<Gift | null>(null),
    [busy, B] = useState(false);
  const e =
    state.entitlements.find((e) => e.lesson + ":" + e.topic === active) ||
    state.entitlements.find((e) => e.slot === null) ||
    state.entitlements[0];
  async function mutate(route: string, payload: Record<string, unknown>) {
    if (!e || busy) return;
    B(true);
    try {
      await api(route, post({ lesson: e.lesson, topic: e.topic, ...payload }));
      await refresh();
      notify(
        route === "place"
          ? "உங்கள் தீவில் சேமிக்கப்பட்டது. இப்போது ஓய்வு எடுக்கலாம்."
          : "உங்கள் நிரந்தரப் பரிசு சேமிக்கப்பட்டது. தீவில் ஓர் இடத்தைத் தேர்ந்தெடுங்கள்.",
      );
    } catch (err) {
      notify(friendlyError(err));
    } finally {
      B(false);
    }
  }
  const select = (n: number) => {
    const obj = state.entitlements.find((v) => v.slot === n);
    if (obj?.reward) {
      A(obj.lesson + ":" + obj.topic);
      C(obj.reward);
      return;
    }
    if (e?.reward && !busy) {
      void mutate("place", { slot: n });
      C(e.reward);
    } else {
      notify("பாடத்தில் தேர்ச்சி பெற்று ஒரு பரிசைத் தேர்வு செய்யுங்கள்.");
    }
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="kicker">
            <span /> அறிவுச் சேகரிப்பு
          </div>
          <h1>என் அறிவுத் தீவு</h1>
          <p>நீங்கள் கற்ற ஒவ்வொரு கருத்துக்கும் உங்கள் உலகில் ஓர் இடம்.</p>
        </div>
        <Compass className="page-mark" />
      </div>
      {e && !e.reward && (
        <section className="panel gift-panel">
          <div className="tag mint">
            <Award size={16} /> ஒளிச்சேர்க்கைத் தேர்ச்சி
          </div>
          <h2>உங்கள் பரிசைத் தேர்ந்தெடுங்கள்</h2>
          <div className="gift-options">
            {gifts.map((g) => (
              <button
                disabled={busy}
                key={g}
                data-testid={"claim-" + g}
                onClick={() => void mutate("reward", { reward: g })}
              >
                <GiftArt gift={g} />
                <b>{ta.gift[g]}</b>
              </button>
            ))}
          </div>
        </section>
      )}
      <section className="world-scene">
        <div className="section-title">
          <span className="hero-tag">
            <MapPin size={15} /> அறிவுத் தீவு
          </span>
          <span className="tag pale">
            {state.entitlements.filter((v) => v.slot !== null).length} / 6
            இடங்கள்
          </span>
        </div>
        <Island
          items={state.entitlements}
          select={Boolean(e?.reward)}
          onSlot={select}
        />
      </section>
      <section className="panel">
        <div className="kicker">
          <Flower2 size={15} /> நிரந்தரப் பரிசுகள்
        </div>
        <h2>என் சேகரிப்பு</h2>
        {!state.entitlements.length ? (
          <>
            <p>
              ஒளிச்சேர்க்கைப் பாடத்தில் புரிதலைக் காட்டியதும் ஒரு மரம், தோட்டம்
              அல்லது பசுமைக் குடிலைத் தேர்ந்தெடுக்கலாம்.
            </p>
            <Link className="primary" href="/learn/">
              <BookOpen size={17} /> பாடத்தைத் திறக்க
            </Link>
          </>
        ) : (
          <>
            <p>
              {e?.reward
                ? "பரிசைத் தேர்ந்தெடுத்து, தீவில் காலியாக உள்ள இடத்தைத் தொடுங்கள். வைத்த பரிசை மீண்டும் தொட்டு அதன் அறிவு அட்டையைப் பார்க்கலாம்."
                : "உங்கள் பரிசை இப்போது தேர்வு செய்யலாம். பிறகு திரும்பி வந்தாலும் அது உங்களுடையதே."}
            </p>
            <div className="choice-row">
              {state.entitlements.map((item) => (
                <button
                  key={item.lesson + item.topic}
                  className={item === e ? "selected" : ""}
                  onClick={() => {
                    A(item.lesson + ":" + item.topic);
                    C(item.reward);
                  }}
                >
                  {item.reward
                    ? ta.gift[item.reward]
                    : "தேர்வுக்குக் காத்திருக்கும் பரிசு"}{" "}
                  {item.slot !== null ? " · " + (item.slot + 1) : ""}
                </button>
              ))}
            </div>
          </>
        )}
        {card && (
          <div className="knowledge">
            <Leaf size={22} />
            <div>
              <b>{ta.gift[card]} · அறிவு அட்டை</b>
              <p>{ta.card[card]}</p>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
type ProfileProps = Shared & {
  grade: number;
  stage: number;
  setGrade: (s: number) => void;
  setStage: (s: number) => void;
  health: Health | null;
  revise: (b: Book, m: Mission) => void;
};
export function Profile({
  state,
  grade,
  stage,
  setGrade,
  setStage,
  health,
  refresh,
  notify,
  revise,
}: ProfileProps) {
  const [reset, R] = useState(false),
    [busy, B] = useState(false);
  const books = state.lessons.filter(
    (b) => b.id === "photosynthesis" || b.uploaded,
  );
  const latest = state.attempts.filter(
      (a, i) =>
        state.attempts.findIndex(
          (v) =>
            v.lesson === a.lesson &&
            v.topic === a.topic &&
            v.question === a.question,
        ) === i,
    ),
    weak = latest.filter((a) => a.earned < a.max);
  const done = books.reduce(
    (n, b) =>
      n +
      (b.levels || []).filter(
        (l) =>
          b.topics.some((m) => l.topics.includes(m.id) && m.core) &&
          b.topics
            .filter((m) => l.topics.includes(m.id) && m.core)
            .every((m) =>
              state.entitlements.some(
                (e) => e.topic === m.id && e.lesson === b.id,
              ),
            ),
      ).length,
    0,
  );
  const skillKeys = [
    ["recognition", "சொல்லை அடையாளம் காணுதல்"],
    ["recall", "சொல்லை நினைவுகூர்தல்"],
    ["phrase", "சொற்றொடரைப் புரிதல்"],
    ["supported", "உதவியுடன் வாக்கியம்"],
    ["independent", "தனித்து விளக்குதல்"],
  ];
  async function clear() {
    B(true);
    try {
      await api("session", { method: "DELETE" });
      Object.keys(localStorage)
        .filter((k) => k.startsWith("kv."))
        .forEach((k) => localStorage.removeItem(k));
      await refresh();
      setGrade(5);
      setStage(1);
      R(false);
      notify("இந்தச் சாதனத்தில் உங்கள் கற்றல் தரவு அழிக்கப்பட்டது.");
    } catch (err) {
      notify(friendlyError(err));
    } finally {
      B(false);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="kicker">
            <span /> கற்றல் அறிக்கை
          </div>
          <h1>என் விவரம்</h1>
          <p>நீங்கள் முயன்ற பயிற்சிகளிலிருந்து உருவான தனிப்பட்ட அறிக்கை.</p>
        </div>
        <GraduationCap className="page-mark" />
      </div>
      <div className="stats">
        {[
          [
            new Set(
              [...state.attempts, ...state.englishAttempts].map(
                (a) => a.lesson,
              ),
            ).size,
            "பயின்ற புத்தகங்கள்",
            BookOpen,
          ],
          [state.entitlements.length, "தேர்ச்சி பெற்ற கருத்துகள்", Award],
          [done, "முடித்த நிலைகள்", Compass],
          [
            state.entitlements.filter((e) => e.reward).length,
            "தேர்ந்த பரிசுகள்",
            Flower2,
          ],
        ].map(([n, label, Icon]) => {
          const I = Icon as typeof Award;
          return (
            <div key={String(label)}>
              <I size={21} />
              <strong>{String(n)}</strong>
              <span>{String(label)}</span>
            </div>
          );
        })}
      </div>
      <div className="profile-grid">
        <section className="panel">
          <div className="kicker">
            <Leaf size={15} /> பாட அறிவு
          </div>
          <h2>அறிவியல் புரிதல்</h2>
          {!latest.length ? (
            <p>இன்னும் மதிப்பிடப்படவில்லை.</p>
          ) : (
            latest.map((a) => {
              const b = books.find((v) => v.id === a.lesson),
                m = b?.topics.find((v) => v.id === a.topic),
                q = m?.questions.find((v) => v.id === a.question);
              return (
                <div
                  className="report-row"
                  key={a.lesson + a.topic + a.question}
                >
                  <div>
                    <b>{q?.ta || a.prompt}</b>
                    <small>
                      {a.guided ? "குறிப்பின் உதவியுடன்" : "தனிப்பட்ட முயற்சி"}{" "}
                      · {a.earned}/{a.max}
                    </small>
                  </div>
                  <progress max={a.max} value={a.earned} />
                </div>
              );
            })
          )}
          {weak.length > 0 && (
            <button
              className="secondary"
              onClick={() => {
                const a = weak[0],
                  b = books.find((v) => v.id === a.lesson),
                  m = b?.topics.find((t) => t.id === a.topic);
                if (b && m) revise(b, m);
              }}
            >
              <RotateCcw size={16} /> மீண்டும் பயில்க
            </button>
          )}
        </section>
        <section className="panel">
          <div className="kicker">
            <Volume2 size={15} /> ஆங்கிலப் பயிற்சி
          </div>
          <h2>மொழித் திறன்கள்</h2>
          <p>
            அறிமுகமான சொற்கள்: {state.introduced.length} · மதிப்பிட்ட சொற்கள்:{" "}
            {
              new Set(
                state.englishAttempts
                  .filter((a) => a.stage <= 2)
                  .map((a) => a.model),
              ).size
            }
          </p>
          <p>
            பயிற்சி நிலை {stage} · {ta.stages[stage - 1]}
          </p>
          {skillKeys.map(([, label], i) => {
            const a = state.englishAttempts.filter((v) => v.stage === i + 1);
            return (
              <div className="skill-row" key={label}>
                <b>{label}</b>
                <span>
                  {a.length
                    ? a.filter((v) => v.correct).length +
                      "/" +
                      a.length +
                      " · குறிப்புடன் " +
                      a.filter((v) => v.guided).length
                    : "இன்னும் மதிப்பிடப்படவில்லை"}
                </span>
              </div>
            );
          })}
        </section>
      </div>
      <section className="panel">
        <div className="kicker">
          <BookOpen size={15} /> புத்தக வாரியாக
        </div>
        <h2>பாட முன்னேற்றம்</h2>
        {books.map((b) => (
          <div key={b.id} className="report-row">
            <b>{bookTitle(b)}</b>
            <small>
              {b.levels?.length || 0} நிலைகள் ·{" "}
              {state.entitlements.filter((e) => e.lesson === b.id).length}{" "}
              தேர்ச்சி பெற்ற கருத்துகள்
            </small>
          </div>
        ))}
        {state.attempts.length > 0 && (
          <details>
            <summary>சமீபத்திய பதில்கள்</summary>
            {state.attempts.slice(0, 8).map((a, i) => {
              const b = books.find((b) => b.id === a.lesson),
                m = b?.topics.find((t) => t.id === a.topic);
              return (
                <p key={i}>
                  {new Date(a.at).toLocaleDateString("ta-IN")} ·{" "}
                  {b && m ? missionTitle(b, m) : a.section} · {a.answer} (
                  {a.earned}/{a.max})
                </p>
              );
            })}
          </details>
        )}
      </section>
      <section className="panel">
        <div className="kicker">
          <SlidersHorizontal size={15} /> விருப்பங்கள்
        </div>
        <h2>என் கற்றல் அமைப்புகள்</h2>
        <div className="fields">
          <label>
            வகுப்பு
            <select value={grade} onChange={(e) => setGrade(+e.target.value)}>
              {[3, 4, 5, 6, 7, 8, 9].map((n) => (
                <option value={n} key={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            ஆங்கிலப் பயிற்சி நிலை
            <select value={stage} onChange={(e) => setStage(+e.target.value)}>
              {ta.stages.map((s, i) => (
                <option value={i + 1} key={s}>
                  {i + 1} · {s}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>
      <section className="panel">
        <div className="kicker">
          <Mic size={15} /> சாதன வசதிகள்
        </div>
        <h2>உள்ளூர் குரல் &amp; AI</h2>
        {[
          [health?.stt.ready, "குரலை உரையாக்குதல்"],
          [health?.tts.languages?.includes("ta"), "தமிழ் ஒலி"],
          [health?.model.ready, "உள்ளூர் AI மாதிரி"],
          [
            health?.model.ready && health?.model.enabled,
            "புதிய PDF-க்கு AI பதில்",
          ],
        ].map(([v, l]) => (
          <div className="skill-row" key={String(l)}>
            <b>{l}</b>
            <span>
              {health
                ? v
                  ? "கிடைக்கிறது"
                  : "கிடைக்கவில்லை"
                : "சரிபார்க்கப்படுகிறது"}
            </span>
          </div>
        ))}
      </section>
      <section className="panel">
        <div className="kicker">
          <ShieldCheck size={15} /> தனியுரிமை
        </div>
        <h2>என் கற்றல் தரவு</h2>
        <p>
          புத்தக உரையும் பதில்களும் இந்தச் சாதனத்தில் சேமிக்கப்படும். குரல்
          பதிவுகள் சேமிக்கப்படுவதில்லை. பகிர்ந்த சாதனத்தில் மாதிரித் தரவைப்
          பயன்படுத்துங்கள்.
        </p>
        {reset ? (
          <>
            <p>புத்தகங்கள், பதில்கள், பரிசுகள் அனைத்தையும் அழிக்க வேண்டுமா?</p>
            <div className="choice-row">
              <button
                className="secondary"
                disabled={busy}
                onClick={() => void clear()}
              >
                <Check size={16} /> ஆம், அழிக்கவும்
              </button>
              <button onClick={() => R(false)}>ரத்து</button>
            </div>
          </>
        ) : (
          <button className="secondary" onClick={() => R(true)}>
            <LockKeyhole size={16} /> கற்றல் தரவை அழிக்க
          </button>
        )}
      </section>
    </>
  );
}
