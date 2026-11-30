"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState, useCallback } from "react";
import {
  House,
  BookOpen,
  Compass,
  UserRound,
  ShieldCheck,
  Leaf,
  Upload,
  ChevronRight,
  Map,
  Volume2,
  Headphones,
  HelpCircle,
  X,
  Flower2,
  BookMarked,
  FileText,
  Mountain,
  GraduationCap,
  Download,
  Check,
  Plus,
  LoaderCircle,
} from "lucide-react";
import { api, Health } from "../lib/studio";
import {
  Book,
  Mission,
  State,
  empty,
  ta,
  isSample,
  bookTitle,
  missionTitle,
  pref,
  getPref,
  friendlyError,
} from "../lib/verse";
import { Island, Sprout } from "./Island";
import Journey from "./Journey";
import { World, Profile } from "./WorldProfile";
const nav = [
  ["home", "/", House],
  ["learn", "/learn/", BookOpen],
  ["world", "/world/", Compass],
  ["profile", "/profile/", UserRound],
] as const;
const alias: Record<string, string> = {
  library: "learn",
  studio: "classroom",
  practice: "assess",
  progress: "profile",
  settings: "profile",
};
function go(path: string) {
  location.assign("/" + path + "/");
}
export default function Studio({ screen: raw }: { screen: string }) {
  const screen = alias[raw] || raw,
    section = ["classroom", "assess"].includes(screen) ? "learn" : screen;
  const [data, D] = useState<State>(empty),
    [ready, R] = useState(false),
    [health, H] = useState<Health | null>(null),
    [notice, N] = useState(""),
    [help, A] = useState(false),
    [selected, B] = useState(""),
    [selectedTopic, T] = useState(""),
    [stage, S] = useState(1),
    [grade, G] = useState(5),
    [busy, U] = useState(false),
    [drag, Z] = useState(false);
  const input = useRef<HTMLInputElement>(null),
    ctl = useRef<AbortController | null>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const refresh = useCallback(async () => {
    D({ ...empty, ...(await api<State>("state")) });
    R(true);
  }, []);
  useEffect(() => {
    void refresh().catch((e) => N(friendlyError(e)));
    api<Health>("health")
      .then(H)
      .catch(() => H(null));
    B(getPref("book", "photosynthesis"));
    T(getPref("topic", "energy"));
    S(getPref("stage", 1));
    G(getPref("grade", 5));
    const warn = () => N("இந்த உலாவியில் விருப்பங்களைச் சேமிக்க முடியவில்லை.");
    window.addEventListener("kv-storage-error", warn);
    return () => {
      window.removeEventListener("kv-storage-error", warn);
      ctl.current?.abort();
    };
  }, [refresh]);
  useEffect(() => {
    if (help) dialog.current?.showModal();
    else dialog.current?.close();
  }, [help]);
  const books = data.lessons.filter(
      (b) => b.id === "photosynthesis" || b.uploaded,
    ),
    sample = books.find((b) => b.id === "photosynthesis"),
    book = books.find((b) => b.id === selected) || sample || books[0],
    mission =
      book?.topics.find((m) => m.id === selectedTopic) || book?.topics[0];
  function choose(b: Book, m?: Mission) {
    B(b.id);
    T(m?.id || b.topics[0]?.id || "");
    pref("book", b.id);
    pref("topic", m?.id || b.topics[0]?.id || "");
  }
  function openBook(b: Book) {
    choose(b);
    if (screen !== "learn") go("learn");
    else
      document.getElementById("levels")?.scrollIntoView({ behavior: "smooth" });
  }
  async function upload(file?: File) {
    if (!file || busy) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      N("PDF கோப்பை மட்டும் தேர்வு செய்யுங்கள்.");
      return;
    }
    N("");
    U(true);
    const c = new AbortController();
    ctl.current = c;
    try {
      const b = await api<Book>("notes?name=" + encodeURIComponent(file.name), {
        method: "POST",
        body: file,
        signal: c.signal,
      });
      await refresh();
      openBook(b);
    } catch (e) {
      N(friendlyError(e));
    } finally {
      U(false);
      if (input.current) input.current.value = "";
    }
  }
  const pick = () => input.current?.click(),
    changeStage = (v: number) => {
      S(v);
      pref("stage", v);
    },
    changeGrade = (v: number) => {
      G(v);
      pref("grade", v);
    };
  return (
    <div className="shell">
      <a className="skip" href="#main">
        உள்ளடக்கத்திற்குச் செல்ல
      </a>
      <aside className="sidebar">
        <Link className="brand" href="/">
          <Image unoptimized src="/icon.svg" alt="" width={38} height={38} />
          <span>
            Knowledge<span>Verse</span>
          </span>
        </Link>
        <div className="side-rule" />
        <div className="side-label">என் பயணம்</div>
        <nav aria-label="முதன்மை வழிசெலுத்தல்">
          {nav.map(([id, url, Icon], i) => (
            <Link
              key={id}
              className={section === id ? "active" : ""}
              aria-current={section === id ? "page" : undefined}
              href={url}
            >
              <Icon />
              {ta.nav[i]}
            </Link>
          ))}
        </nav>
        <div className="side-bottom">
          <div className="side-mascot">
            <Sprout />
            <div>
              <b>துளிர்</b>
              <small>உங்கள் கற்றல் துணை</small>
            </div>
          </div>
          <button className="quiet" onClick={() => A(true)}>
            <HelpCircle size={18} /> உதவி
          </button>
        </div>
      </aside>
      <main>
        <header className="top">
          <div className="crumb">
            <Compass size={18} /> அறிவுத் தீவு <span>/</span>{" "}
            <strong>
              {
                ta.nav[
                  Math.max(
                    0,
                    nav.findIndex((n) => n[0] === section),
                  )
                ]
              }
            </strong>
          </div>
          <Link href="/" className="mobile-brand">
            <Image unoptimized src="/icon.svg" width={32} height={32} alt="" />
            KnowledgeVerse
          </Link>
          <div className="top-right">
            <span className="privacy">
              <ShieldCheck size={15} /> உள்ளூர் கற்றல்
            </span>
            <button
              className="help-icon"
              onClick={() => A(true)}
              aria-label="உதவி"
            >
              <HelpCircle size={19} />
            </button>
            <Link className="avatar" href="/profile/" aria-label="என் விவரம்">
              <Leaf size={20} />
            </Link>
          </div>
        </header>
        <div className="content" id="main" tabIndex={-1}>
          <input
            type="file"
            hidden
            accept="application/pdf,.pdf"
            data-testid="upload"
            ref={input}
            onChange={(e) => void upload(e.target.files?.[0])}
          />
          {notice && (
            <div className="notice" role="alert">
              {notice}
              <button aria-label="மூடு" onClick={() => N("")}>
                <X size={16} />
              </button>
            </div>
          )}
          {busy && (
            <div className="notice" role="status">
              <LoaderCircle className="spin" /> பக்கங்களைப் படிக்கிறோம்…{" "}
              <button onClick={() => ctl.current?.abort()}>நிறுத்து</button>
            </div>
          )}
          {screen === "home" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="kicker">
                    <span /> கற்றல் முகப்பு
                  </div>
                  <h1>வணக்கம், ஆராய்ச்சியாளரே!</h1>
                  <p>இன்று உங்கள் அறிவுத் தீவில் எதைக் கண்டுபிடிக்கலாம்?</p>
                </div>
                <Sprout />
              </div>
              <section className="hero">
                <div className="hero-text">
                  <span className="hero-tag">
                    <Compass size={15} /> அறிவுச் சாகசம்
                  </span>
                  <h2>
                    உங்கள் புத்தகம்,
                    <br />
                    <em>உங்கள் உலகம்.</em>
                  </h2>
                  <p>
                    தமிழில் கற்று, ஆங்கிலத்தில் பயின்று,
                    <br className="wide" /> உங்கள் சொந்தத் தீவை உருவாக்குங்கள்.
                  </p>
                  <button
                    className="primary"
                    data-testid="upload-open"
                    disabled={busy}
                    onClick={pick}
                  >
                    <Upload size={18} /> PDF பதிவேற்றுக
                  </button>
                </div>
                <div className="hero-art">
                  <span className="orbit" />
                  <Island cover />
                </div>
              </section>
              <details className="home-prefs">
                <summary>என் கற்றல் விருப்பங்கள் · வகுப்பு {grade}</summary>
                <div className="fields">
                  <label>
                    வகுப்பு
                    <select
                      data-testid="grade"
                      value={grade}
                      onChange={(e) => changeGrade(Number(e.target.value))}
                    >
                      {[3, 4, 5, 6, 7, 8, 9].map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    ஆங்கிலத்தில் என் வசதி
                    <select
                      data-testid="comfort"
                      value={stage}
                      onChange={(e) => changeStage(Number(e.target.value))}
                    >
                      {ta.stages.map((name, i) => (
                        <option key={name} value={i + 1}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </details>
              <section className="home-section">
                <div className="section-title">
                  <div>
                    <div className="kicker">
                      <span /> பாடப் பயணம்
                    </div>
                    <h2>
                      {data.attempts.length
                        ? "கற்றலைத் தொடருங்கள்"
                        : "கற்றலைத் தொடங்குங்கள்"}
                    </h2>
                  </div>
                  <Link className="text-link" href="/learn/">
                    நூலகம் <ChevronRight size={16} />
                  </Link>
                </div>
                <div className="home-cards">
                  <article className="sample-card">
                    <div className="book-cover">
                      <div className="book-band" />
                      <Leaf size={31} />
                      <b>
                        PLANT
                        <br />
                        SCIENCE
                      </b>
                      <small>CLASS 05</small>
                    </div>
                    <div>
                      <div className="tag mint">
                        <Leaf size={13} /> அறிவியல்
                      </div>
                      <h3>
                        {book
                          ? bookTitle(book)
                          : "தாவரங்கள் உணவு தயாரிப்பது எப்படி?"}
                      </h3>
                      <p>
                        {book?.pageCount || "—"} பக்கங்கள் ·{" "}
                        {book && isSample(book)
                          ? "தொகுக்கப்பட்ட மாதிரிப் பாடம்"
                          : "உங்கள் புத்தகம்"}
                      </p>
                      <button
                        className="text-link"
                        data-testid="sample"
                        disabled={!book}
                        onClick={() => book && openBook(book)}
                      >
                        {data.attempts.length
                          ? "பாடத்தைத் தொடர்க"
                          : "பாடத்தைத் திறக்க"}{" "}
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </article>
                  <Link className="world-card" href="/world/">
                    <div className="world-symbol">
                      <Mountain size={30} />
                    </div>
                    <div>
                      <div className="kicker">என் உலகம்</div>
                      <h3>என் அறிவுத் தீவு</h3>
                      <p>{data.entitlements.length} அறிவுப் பரிசுகள்</p>
                    </div>
                    <ChevronRight size={18} />
                  </Link>
                </div>
              </section>
            </>
          )}
          {screen === "learn" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="kicker">
                    <span /> பாடப் பயணம்
                  </div>
                  <h1>என் நூலகம்</h1>
                  <p>
                    ஒரு புத்தகத்தைத் தேர்ந்தெடுத்து, சிறு பாடங்களாகக் கற்கலாம்.
                  </p>
                </div>
                <BookMarked className="page-mark" />
              </div>
              <div
                className={"drop " + (drag ? "drag" : "")}
                onDragOver={(e) => {
                  e.preventDefault();
                  Z(true);
                }}
                onDragLeave={() => Z(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  Z(false);
                  void upload(e.dataTransfer.files[0]);
                }}
              >
                <div className="tile lavender">
                  <Upload />
                </div>
                <div>
                  <h3>புதிய புத்தகம்</h3>
                  <p>உரை உள்ள PDF கோப்பை இங்கே இடுங்கள்.</p>
                </div>
                <button className="secondary" onClick={pick} disabled={busy}>
                  <Plus size={17} /> தேர்ந்தெடு
                </button>
              </div>
              <div className="book-list">
                {books.map((b) => (
                  <button
                    key={b.id}
                    className={
                      "book-row " + (b.id === book?.id ? "chosen" : "")
                    }
                    onClick={() => choose(b)}
                  >
                    <FileText />
                    <span>
                      <b>{bookTitle(b)}</b>
                      <small>
                        {b.file} · {b.pageCount} பக்கங்கள்
                      </small>
                    </span>
                    {b.id === book?.id && <Check size={18} />}
                  </button>
                ))}
              </div>
              {book && (
                <section className="panel" id="levels">
                  <div className="section-title">
                    <div>
                      <div className="kicker">
                        <Map size={15} /> கற்றல் பாதை
                      </div>
                      <h2>{bookTitle(book)}</h2>
                    </div>
                    {isSample(book) && (
                      <a
                        aria-label="மாதிரி PDF பதிவிறக்கு"
                        className="help-icon"
                        href={process.env.NEXT_PUBLIC_KV_HOSTED==="1"?"/hosted/plants.pdf":"/api/sample/photosynthesis"}
                        download
                      >
                        <Download size={20} />
                      </a>
                    )}
                  </div>
                  <p>
                    {book.levels?.length} நிலைகள் · ஒவ்வொரு நிலைக்கும்
                    அதிகபட்சம் 20 PDF பக்கங்கள்.
                  </p>
                  {book.levels?.map((l) => (
                    <div className="level" key={l.number}>
                      <div className="level-head">
                        <span className="level-num">
                          {String(l.number).padStart(2, "0")}
                        </span>
                        <div>
                          <b>நிலை {l.number}</b>
                          <small>
                            பக்கங்கள் {l.start}–{l.end}
                          </small>
                        </div>
                      </div>
                      {book.topics
                        .filter((t) => l.topics.includes(t.id))
                        .map((m, i) => (
                          <button
                            className="mission"
                            key={m.id}
                            data-testid={"mission-" + m.id}
                            onClick={() => {
                              choose(book, m);
                              go("classroom");
                            }}
                          >
                            <span className="mission-icon">
                              <Leaf size={19} />
                            </span>
                            <span>
                              <b>{missionTitle(book, m)}</b>
                              <small>
                                பக்கம் {m.page} ·{" "}
                                {data.entitlements.some(
                                  (e) =>
                                    e.lesson === book.id && e.topic === m.id,
                                )
                                  ? "தேர்ச்சி பெற்றது"
                                  : data.attempts.some(
                                        (a) =>
                                          a.lesson === book.id &&
                                          a.topic === m.id,
                                      )
                                    ? "தொடர்ந்து பயில்க"
                                    : i === 0
                                      ? "அடுத்து கற்கலாம்"
                                      : "பாடம்"}
                              </small>
                            </span>
                            <ChevronRight size={17} />
                          </button>
                        ))}
                      {l.blankPages?.length > 0 && (
                        <small>
                          படிக்கக்கூடிய உரை இல்லாத பக்கங்கள்:{" "}
                          {l.blankPages.join(", ")}
                        </small>
                      )}
                    </div>
                  ))}
                </section>
              )}
            </>
          )}
          {["classroom", "assess"].includes(screen) && book && mission && (
            <Journey
              key={book.id + mission.id}
              assess={screen === "assess"}
              book={book}
              mission={mission}
              stage={stage}
              health={health}
              state={data}
              refresh={refresh}
              setStage={changeStage}
              notify={N}
            />
          )}
          {screen === "world" && (
            <World state={data} refresh={refresh} notify={N} />
          )}
          {screen === "profile" && (
            <Profile
              state={data}
              grade={grade}
              stage={stage}
              setGrade={changeGrade}
              setStage={changeStage}
              health={health}
              refresh={refresh}
              notify={N}
              revise={(b, m) => {
                choose(b, m);
                go("assess");
              }}
            />
          )}
          {!ready && <p role="status">பாடங்களைத் திறக்கிறோம்…</p>}
        </div>
      </main>
      <nav className="bottom" aria-label="பக்கங்கள்">
        {nav.map(([id, url, I], i) => (
          <Link
            key={id}
            href={url}
            aria-current={section === id ? "page" : undefined}
            className={section === id ? "active" : ""}
          >
            <I size={20} />
            {ta.nav[i]}
          </Link>
        ))}
      </nav>
      <dialog ref={dialog} onCancel={() => A(false)}>
        <div className="section-title">
          <h2>கற்றல் உதவி</h2>
          <button
            className="help-icon"
            aria-label="மூடு"
            onClick={() => A(false)}
          >
            <X />
          </button>
        </div>
        {[
          [
            FileText,
            "புத்தகத்தைச் சேர்க்க",
            "உரையைத் தேர்வு செய்யக்கூடிய PDF தேவை. ஸ்கேன் படங்களுக்கு OCR வசதி இல்லை.",
          ],
          [
            Headphones,
            "குரலில் பேச",
            "மைக்ரோஃபோனை அழுத்தி பேசுங்கள். முடித்ததும் பதிவை நிறுத்தி, உரையைச் சரிபாருங்கள். தட்டச்சும் செய்யலாம்.",
          ],
          [
            Volume2,
            "தமிழில் கேட்க",
            "உள்ளூர் தமிழ்க் குரல் இருந்தால் பாடத்தை வாசிக்கலாம். வசதிகளின் நிலையை என் விவரத்தில் காணலாம்.",
          ],
          [
            Flower2,
            "அறிவுப் பரிசு",
            "அறிவியல் கேள்விகளில் புரிதலைக் காட்டிய பின் ஒரு பரிசைத் தேர்வு செய்து தீவில் வைக்கலாம்.",
          ],
          [
            GraduationCap,
            "விருப்பங்கள்",
            "வகுப்பையும் ஆங்கிலப் பயிற்சி நிலையையும் என் விவரத்தில் மாற்றலாம்.",
          ],
        ].map(([Icon, title, text]) => {
          const I = Icon as typeof Upload;
          return (
            <div className="help-item" key={String(title)}>
              <I size={22} />
              <div>
                <b>{String(title)}</b>
                <p>{String(text)}</p>
              </div>
            </div>
          );
        })}
      </dialog>
    </div>
  );
}
