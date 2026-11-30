/** Original vector scenery, shared by the cover and the editable island. */
import { useId } from "react";
export type Gift = "tree" | "garden" | "greenhouse";
export function Sprout({ state = "idle" }: { state?: string }) {
  return (
    <svg
      className={"sprout " + state}
      viewBox="0 0 100 100"
      aria-label="துளிர், உங்கள் கற்றல் வழிகாட்டி"
      role="img"
    >
      <ellipse cx="51" cy="85" rx="31" ry="5" fill="#315948" opacity=".16" />
      <path
        d="M49 34Q51 16 63 12"
        stroke="#175e46"
        strokeWidth="5"
        fill="none"
      />
      <path d="M49 29Q31 29 27 12Q47 10 49 29" fill="#79ce80" />
      <path d="M52 23Q52 6 74 8Q70 24 52 23" fill="#459f65" />
      <path
        d="M25 66Q15 76 11 62M76 65Q91 60 89 51"
        fill="none"
        stroke="#774da8"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M36 78l-4 6m30-7 5 6"
        stroke="#674491"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M23 54Q23 30 48 29Q73 28 78 51L76 69Q70 80 49 81Q27 81 23 67Z"
        fill="#ac87ea"
        stroke="#67479a"
        strokeWidth="2.5"
      />
      <path
        d="M31 55Q33 42 49 42Q68 42 70 55Q71 70 51 72Q31 72 31 55"
        fill="#fff3dc"
      />
      <g fill="#303349">
        <ellipse cx="41" cy="54" rx="2.8" ry="4" />
        <ellipse cx="61" cy="54" rx="2.8" ry="4" />
      </g>
      <path
        d="M47 60q4 5 9-1"
        fill="none"
        stroke="#42364d"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <g fill="#edb6ab">
        <ellipse cx="36" cy="60" rx="4" ry="2" />
        <ellipse cx="66" cy="60" rx="4" ry="2" />
      </g>
    </svg>
  );
}
function Pine({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="3" cy="1" rx="13" ry="4" fill="#528f6c" opacity=".4" />
      <path d="M-2 1V-29h5V1Z" fill="#796347" />
      <path
        d="M0-78 -16-36 -10-37 -22-15Q-5-7 20-18L11-38l5 1Z"
        fill="#318b6b"
      />
      <path d="M0-78 0-12 20-18 11-38l5 1Z" fill="#216e59" />
      <path d="M0-62-9-37 0-38Z" fill="#80c594" />
    </g>
  );
}
export function ObjectArt({ kind }: { kind: Gift }) {
  return (
    <g>
      {kind === "tree" ? (
        <>
          <path
            d="M-2 1v-35m1 22-13-9m14 2 11-13"
            stroke="#7d5b47"
            strokeWidth="5"
          />
          <path
            d="M-22-27Q-34-40-21-53Q-21-67-7-69Q7-81 20-66Q34-63 29-48Q39-33 22-28Q5-17-5-25Q-15-19-22-27"
            fill="#458c65"
          />
          <path
            d="M-26-39Q-29-51-18-55Q-18-65-6-66Q5-76 17-65Q28-61 24-52Q28-43 17-39Q6-32-3-38Q-15-30-26-39"
            fill="#76b76b"
          />
          <path
            d="M-16-53q5-8 11-8m9-1 7 1"
            stroke="#a9d98a"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
        </>
      ) : kind === "greenhouse" ? (
        <>
          <path d="M-35-3l42 12 34-15-46-12Z" fill="#887992" />
          <path
            d="M-34-7v-28l16-19 39 9 16 24v20L7 11Z"
            fill="#b2e7d8"
            stroke="#567b75"
            strokeWidth="2"
          />
          <path
            d="M-34-35 6-24l15-21M6-24v34M-18-54l40 10m-39 13v34m-10-47 41 10m-32 16 39 11M22-37l10 16-22 9v19m10-34 1 27"
            fill="none"
            stroke="#54867c"
            strokeWidth="2"
          />
          <path d="M-25-16q5-13 10 2m3 4q6-17 11-2" fill="#569563" />
        </>
      ) : (
        <>
          <path d="M-35-3l30 14 40-14-32-12Z" fill="#9b7659" />
          {[-21, -7, 7, 20].map((x, i) => (
            <g key={x} transform={`translate(${x} ${(i % 2) * 6 - 4})`}>
              <path
                d="M0 2v-17m0 13q-10-8-8-11q7 0 8 9"
                stroke="#4d966a"
                fill="#65b16c"
              />
              <g fill={i % 2 ? "#cb79aa" : "#ffc56c"}>
                {[0, 72, 144, 216, 288].map((a) => (
                  <ellipse
                    key={a}
                    cx="0"
                    cy="-20"
                    rx="3"
                    ry="5"
                    transform={`rotate(${a} 0 -15)`}
                  />
                ))}
              </g>
              <circle cy="-15" r="3" fill="#fff2ad" />
            </g>
          ))}
        </>
      )}
    </g>
  );
}
const slots = [
  [177, 117],
  [237, 112],
  [306, 130],
  [125, 145],
  [204, 157],
  [278, 162],
];
export function Island({
  cover = false,
  items = [],
  select,
  onSlot,
}: {
  cover?: boolean;
  items?: { slot: number | null; reward: Gift | null }[];
  select?: boolean;
  onSlot?: (n: number) => void;
}) {
  const id = useId().replace(/:/g, "");
  const land =
    "M76 139Q65 132 82 121L116 105Q123 96 145 94L177 78Q192 73 213 79L246 75Q264 76 281 84L306 88Q318 91 322 100L357 112Q378 120 365 133L337 145Q334 154 314 157L281 172Q267 182 243 178L213 186Q193 190 173 182L152 178Q139 177 130 168L103 163Q90 161 88 151Z";
  return (
    <svg
      className={"island " + (cover ? "cover" : "")}
      viewBox="0 0 440 255"
      role={onSlot ? "group" : "img"}
      aria-label={
        cover ? "அறிவுத் தீவின் கற்பனை ஓவியம்" : "உங்கள் அறிவுத் தீவு"
      }
    >
      <defs>
        <linearGradient id={id + "soil"} x2="0.8" y2="1">
          <stop stopColor="#b38665" />
          <stop offset="1" stopColor="#82685d" />
        </linearGradient>
        <linearGradient id={id + "turf"} x2=".9" y2=".85">
          <stop stopColor="#bde790" />
          <stop offset="1" stopColor="#7ac39b" />
        </linearGradient>
      </defs>
      <g fill="#fff" opacity=".78">
        <path d="M33 75q-5-7 3-11q1-10 13-8q9-8 15 2q12-1 12 9q9 1 6 8Z" />
        <path d="M343 58q-4-6 3-10q0-14 12-13q12-8 18 4q14-1 15 9q12 0 10 10Z" />
        <path d="M363 183q0-8 10-8q4-12 15-7q8-4 13 5q10-1 12 10Z" />
      </g>
      <g fill="#e4d4f9">
        <path
          d="m75 52 2 6 6 2-6 2-2 6-2-6-6-2 6-2Zm248-29 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"
          fill="#aa8ddd"
        />
        <circle cx="94" cy="37" r="2" />
        <circle cx="377" cy="88" r="3" />
      </g>
      <ellipse cx="221" cy="225" rx="98" ry="8" fill="#8775b1" opacity=".13" />
      <path
        d="M72 131 88 163 120 179 139 199 173 207 193 220 221 213 243 217 279 203 303 199 319 178 344 168 365 131Z"
        fill={`url(#${id}soil)`}
      />
      <path
        d="M92 146l28 17 17 32-17-16-32-16Zm47 18 25 8 9 34-30-12Zm51 14 22 2-18 40-12-15Zm47-2 20-10-13 49-20-3Zm48-11 23-12-4 44-25 7Zm43-19 17-9-2 31-23 10Z"
        fill="#66594f"
        opacity=".34"
      />
      <path d={land} transform="translate(0 6)" fill="#518c67" />
      <path d={land} fill={`url(#${id}turf)`} />
      <path
        d="M151 103q15 6 38 4t39 7q12 10-10 20t-10 41l-17 6q-17-27 4-43t11-19q-13-6-28-4t-31-8Z"
        fill="#68c8d4"
      />
      <path d="M191 181q9 4 17-4l-4 30-9 8Z" fill="#86dce5" />
      <path d="m198 185-1 22m5-25-1 16" stroke="#d0f6f7" strokeWidth="2" />
      <Pine x={118} y={123} s={0.45} />
      <Pine x={131} y={118} s={0.58} />
      <Pine x={330} y={120} s={0.45} />
      <Pine x={343} y={123} s={0.31} />
      {[
        [101, 141],
        [151, 155],
        [243, 93],
        [298, 150],
        [166, 131],
        [276, 97],
        [243, 163],
      ].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="m-4 0-2-4 4 3 2-6 1 5 4-3-2 5" fill="#65a775" />
          <circle cx="6" r="1.4" fill="#fef1a1" />
        </g>
      ))}
      {cover ? (
        <>
          <g transform="translate(178 109) scale(.65)">
            <ObjectArt kind="tree" />
          </g>
          <g transform="translate(275 121) scale(.97)">
            <ObjectArt kind="greenhouse" />
          </g>
          <g transform="translate(165 158) scale(.67)">
            <ObjectArt kind="garden" />
          </g>
          <path d="m184 127 28 6m-27-9 28 6" stroke="#846346" strokeWidth="3" />
        </>
      ) : (
        slots.map(([x, y], n) => {
          const obj = items.find((i) => i.slot === n)?.reward;
          return (
            <g
              key={n}
              transform={`translate(${x} ${y})`}
              role={onSlot ? "button" : undefined}
              tabIndex={onSlot ? 0 : undefined}
              aria-label={`இடம் ${n + 1}`}
              data-testid={"slot-" + n}
              onClick={() => onSlot?.(n)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSlot?.(n);
                }
              }}
              className={onSlot ? "slot" : ""}
            >
              <ellipse
                rx="21"
                ry="10"
                fill={select ? "#f8ebca" : "#a1cf89"}
                stroke={select ? "#7654aa" : "#79ac80"}
                strokeDasharray="3 3"
              />
              {obj ? (
                <g transform="scale(.72)">
                  <ObjectArt kind={obj} />
                </g>
              ) : (
                <text textAnchor="middle" y="4" fontSize="12" fill="#385a41">
                  {n + 1}
                </text>
              )}
              <rect x="-22" y="-31" width="44" height="44" fill="transparent" />
            </g>
          );
        })
      )}
    </svg>
  );
}
