"use client";
import { useEffect, useRef, useState } from "react";
import { Mic, Square, Volume2, Pause, Play, AudioLines } from "lucide-react";
import { capture } from "../lib/audio";
import { api, post } from "../lib/studio";
export type Playback = {
  text: string;
  lang: string;
  slow?: boolean;
  token: number;
  src?: string;
};
type Props = {
  language: string;
  stt: boolean;
  onText: (text: string) => void;
  onError: (text: string) => void;
  play: Playback | null;
  caption: string;
  onStatus?: (value: string) => void;
  disabled?: boolean;
};
export default function Voice({
  language,
  stt,
  onText,
  onError,
  play,
  caption,
  onStatus,
  disabled,
}: Props) {
  const [status, setStatus] = useState("Ready"),
    [level, setLevel] = useState(0);
  const rec = useRef<Awaited<ReturnType<typeof capture>> | null>(null),
    audio = useRef<HTMLAudioElement | null>(null);
  const generation = useRef(0),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    active = useRef(true);
  useEffect(() => onStatus?.(status), [status, onStatus]);
  const fail = useRef(onError);
  fail.current = onError;
  function stop() {
    generation.current++;
    clearTimeout(timer.current);
    rec.current?.close();
    rec.current = null;
    if (audio.current) {
      audio.current.pause();
      audio.current = null;
    }
    setStatus("Ready");
    setLevel(0);
  }
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      clearTimeout(timer.current);
      rec.current?.close();
      audio.current?.pause();
    };
  }, []);
  useEffect(() => {
    if (!play) return;
    stop();
    let url = "";
    const gen = generation.current;
    const ctl = new AbortController();
    async function run() {
      setStatus("Preparing speech");
      try {
        const r = play!.src
          ? await fetch(play!.src, { signal: ctl.signal })
          : await fetch("/api/speak", {
              ...post({
                text: play!.text,
                language: play!.lang,
                slow: play!.slow || false,
              }),
              signal: ctl.signal,
            });
        if (!r.ok) {
          throw new Error(
            (await r.json()).detail || "Speech output unavailable.",
          );
        }
        const blob = await r.blob();
        if (!active.current || generation.current !== gen) return;
        url = URL.createObjectURL(blob);
        const a = new Audio(url);
        audio.current = a;
        a.onended = () => {
          if (generation.current === gen) setStatus("Ready");
        };
        await a.play();
        if (generation.current === gen) setStatus("Speaking");
      } catch {
        if (generation.current === gen && active.current) {
          setStatus("Error");
          fail.current(
            "ஒலியை இயக்க முடியவில்லை. உரையைப் படிக்கலாம் அல்லது மீண்டும் முயலலாம்.",
          );
        }
      }
    }
    void run();
    return () => {
      ctl.abort();
      if (url) URL.revokeObjectURL(url);
      audio.current?.pause();
    };
  }, [play]);
  async function finish() {
    if (!rec.current) return;
    clearTimeout(timer.current);
    const blob = rec.current.finish();
    rec.current = null;
    setLevel(0);
    setStatus("Transcribing");
    const gen = generation.current;
    try {
      const r = await api<{ text: string; uncertain?: boolean }>(
        "transcribe?language=" + language,
        { method: "POST", body: blob },
      );
      if (!active.current || generation.current !== gen) return;
      onText(r.text);
      setStatus("Ready");
      if (r.uncertain)
        onError(
          "சில சொற்கள் தெளிவாக இல்லை. உரையைத் திருத்தி உறுதிப்படுத்துங்கள்.",
        );
    } catch {
      if (generation.current === gen) {
        setStatus("Error");
        onError(
          "தெளிவான குரலைப் பெற முடியவில்லை. அருகில் வந்து மீண்டும் பேசுங்கள் அல்லது தட்டச்சு செய்யுங்கள்.",
        );
      }
    }
  }
  async function record() {
    if (rec.current) {
      await finish();
      return;
    }
    stop();
    if (!stt) {
      setStatus("Error");
      onError(
        "உள்ளூர் குரல் அறிதல் கிடைக்கவில்லை. கீழே தட்டச்சு செய்யலாம் அல்லது ஒரு பதிலைத் தேர்வு செய்யலாம்.",
      );
      return;
    }
    const gen = generation.current;
    setStatus("Opening microphone");
    try {
      const r = await capture(setLevel);
      if (!active.current || gen !== generation.current) {
        r.close();
        return;
      }
      rec.current = r;
      setStatus("Listening");
      timer.current = setTimeout(() => void finish(), 90000);
    } catch (e) {
      if (gen !== generation.current) return;
      setStatus("Error");
      onError(
        e instanceof Error && e.name === "NotAllowedError"
          ? "மைக்ரோஃபோன் அனுமதி கிடைக்கவில்லை. உலாவியில் அனுமதியுங்கள் அல்லது கீழே தட்டச்சு செய்யுங்கள்."
          : "மைக்ரோஃபோனைத் திறக்க முடியவில்லை. தட்டச்சு செய்யலாம்.",
      );
    }
  }
  const listening = status === "Listening";
  return (
    <div className="voice-control">
      <div className="micline">
        <button
          type="button"
          className={"mic " + (listening ? "listening" : "")}
          onClick={record}
          disabled={
            disabled ||
            status === "Opening microphone" ||
            status === "Transcribing"
          }
          aria-label={listening ? "பதிவை முடிக்க" : "மைக்ரோஃபோனைத் தொடங்கு"}
        >
          {listening ? <Square /> : <Mic />}
        </button>
        <div>
          <strong>{listening ? "பதிவை முடிக்க" : caption}</strong>
          <small role="status">
            {
              (
                {
                  Ready: "தயார்",
                  "Opening microphone": "மைக்ரோஃபோனைத் திறக்கிறோம்",
                  Listening: "கேட்கிறேன்",
                  Speaking: "பேசுகிறேன்",
                  Transcribing: "குரலை உரையாக்குகிறோம்",
                  "Preparing speech": "ஒலியைத் தயாரிக்கிறோம்",
                  Error: "மீண்டும் முயலலாம்",
                  Paused: "இடைநிறுத்தம்",
                } as Record<string, string>
              )[status]
            }{" "}
            {listening ? "· 90 வினாடிகள் வரை" : ""}
          </small>
        </div>
      </div>
      {listening ? (
        <div className="meter" aria-label="மைக்ரோஃபோன் ஒலி அளவு">
          {Array.from({ length: 17 }, (_, i) => (
            <i key={i} style={{ height: 4 + level * (8 + ((i * 13) % 27)) }} />
          ))}
        </div>
      ) : (
        <AudioLines size={32} aria-hidden="true" color="#7898b2" />
      )}
      {status === "Speaking" && (
        <button
          className="icon"
          aria-label="ஒலியை இடைநிறுத்து"
          onClick={() => {
            audio.current?.pause();
            setStatus("Paused");
          }}
        >
          <Pause />
        </button>
      )}
      {status === "Paused" && (
        <button
          className="icon"
          aria-label="ஒலியைத் தொடர்க"
          onClick={() => {
            void audio.current?.play();
            setStatus("Speaking");
          }}
        >
          <Play />
        </button>
      )}
      {[
        "Speaking",
        "Paused",
        "Listening",
        "Transcribing",
        "Preparing speech",
      ].includes(status) && (
        <button className="icon" aria-label="நிறுத்து" onClick={stop}>
          <Square size={16} />
        </button>
      )}
    </div>
  );
}
export function Replay({
  onClick,
  slow = false,
}: {
  onClick: () => void;
  slow?: boolean;
}) {
  return (
    <button type="button" className="soft" onClick={onClick}>
      <Volume2 size={16} />
      {slow ? "மெதுவாகக் கேட்க" : "வாசித்துக் கேட்க"}
    </button>
  );
}
