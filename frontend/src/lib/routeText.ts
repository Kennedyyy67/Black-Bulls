import type { UiLanguage } from "./i18n";

/*
 * Turn-by-turn steps arrive from the API as English sentences built from a small set of patterns
 * (backend/src/lib/routing.ts describe() and commute.ts). They are rebuilt here in the reader's language.
 * Road and route names stay as they are. A sentence that matches no pattern shows in English.
 */

type L = Exclude<UiLanguage, "en">;

const DIR: Record<string, Record<L, string>> = {
  left: { fil: "kaliwa", hil: "wala" },
  right: { fil: "kanan", hil: "tuo" },
  "slight left": { fil: "bahagyang kaliwa", hil: "medyo pa-wala" },
  "slight right": { fil: "bahagyang kanan", hil: "medyo pa-tuo" },
  "sharp left": { fil: "matalim na kaliwa", hil: "matalom nga pa-wala" },
  "sharp right": { fil: "matalim na kanan", hil: "matalom nga pa-tuo" },
  straight: { fil: "diretso", hil: "diretso" },
  ahead: { fil: "diretso", hil: "diretso" },
  "U-turn": { fil: "U-turn", hil: "U-turn" },
};
const ORDINAL = ["first", "second", "third", "fourth", "fifth", "sixth"];

const dir = (d: string, l: L) => DIR[d]?.[l] ?? d;
/** " onto Iznart Street" → " papunta sa Iznart Street" */
const onto = (road: string | undefined, l: L) => (road ? (l === "fil" ? ` papunta sa ${road}` : ` pakadto sa ${road}`) : "");
const and = (list: string, l: L) => list.replace(/ and /g, l === "fil" ? " at " : " kag ");

const RULES: Array<[RegExp, (m: RegExpMatchArray, l: L) => string]> = [
  [/^Make a U-turn(?: onto (.+))?$/, (m, l) => `Mag-U-turn${onto(m[1], l)}`],
  [/^Start on (.+)$/, (m, l) => (l === "fil" ? `Magsimula sa ${m[1]}` : `Magsugod sa ${m[1]}`)],
  [/^Start from your location$/, (_, l) => (l === "fil" ? "Magsimula sa kinaroroonan mo" : "Magsugod sa imo nahamtangan")],
  [/^Arrive at the office$/, (_, l) => (l === "fil" ? "Darating ka sa opisina" : "Makaabot ka sa opisina")],
  [/^Arrive at your waypoint$/, (_, l) => (l === "fil" ? "Darating ka sa hintuan mo" : "Makaabot ka sa imo dulungan")],
  [/^Continue straight(?: onto (.+))?$/, (m, l) => (l === "fil" ? `Dumiretso${onto(m[1], l)}` : `Diretso lang${onto(m[1], l)}`)],
  [/^Turn (.+?)(?: onto (.+))?$/, (m, l) => (l === "fil" ? `Lumiko sa ${dir(m[1], l)}${onto(m[2], l)}` : `Liko sa ${dir(m[1], l)}${onto(m[2], l)}`)],
  [/^Continue(?: (slight left|slight right|sharp left|sharp right|left|right))?(?: onto (.+))?$/, (m, l) =>
    `${l === "fil" ? "Magpatuloy" : "Padayon"}${m[1] ? ` pa-${dir(m[1], l)}` : ""}${onto(m[2], l)}`],
  [/^Merge(?: (slight left|slight right|sharp left|sharp right|left|right|straight))?(?: onto (.+))?$/, (m, l) =>
    `${l === "fil" ? "Sumabay sa daloy" : "Sumulod sa dalan"}${m[1] ? ` pa-${dir(m[1], l)}` : ""}${onto(m[2], l)}`],
  [/^Take the ramp(?: onto (.+))?$/, (m, l) => `${l === "fil" ? "Dumaan sa ramp" : "Agi sa ramp"}${onto(m[1], l)}`],
  [/^Take the exit(?: onto (.+))?$/, (m, l) => `${l === "fil" ? "Lumabas sa exit" : "Gwa sa exit"}${onto(m[1], l)}`],
  [/^Keep (.+?) at the fork(?: onto (.+))?$/, (m, l) =>
    l === "fil" ? `Manatili sa ${dir(m[1], l)} sa sangandaan${onto(m[2], l)}` : `Pabilin sa ${dir(m[1], l)} sa sangandalan${onto(m[2], l)}`],
  [/^At the roundabout, take the (?:(\w+) )?exit(?: onto (.+))?$/, (m, l) => {
    const n = m[1] ? ORDINAL.indexOf(m[1]) + 1 || Number.parseInt(m[1], 10) || 0 : 0;
    const which = n ? (l === "fil" ? `ika-${n} na labasan` : `ika-${n} nga gwaan`) : l === "fil" ? "labasan" : "gwaan";
    return l === "fil" ? `Sa rotonda, kunin ang ${which}${onto(m[2], l)}` : `Sa rotonda, kuhaa ang ${which}${onto(m[2], l)}`;
  }],
  [/^Exit the roundabout(?: onto (.+))?$/, (m, l) => `${l === "fil" ? "Lumabas sa rotonda" : "Gwa sa rotonda"}${onto(m[1], l)}`],
  [/^Go straight(?: onto (.+))?$/, (m, l) => `${l === "fil" ? "Dumiretso" : "Diretso lang"}${onto(m[1], l)}`],
  [/^Go (.+?)(?: onto (.+))?$/, (m, l) => `${l === "fil" ? "Pumunta sa" : "Kadto sa"} ${dir(m[1], l)}${onto(m[2], l)}`],
  [/^Live routing is unavailable — head toward the highlighted office$/, (_, l) =>
    l === "fil" ? "Walang live routing ngayon — tumungo sa naka-highlight na opisina" : "Wala sang live routing subong — magkadto sa naka-highlight nga opisina"],
  // jeepney trips (commute.ts)
  [/^Walk about (.+?) to a Route (\S+) jeepney \((.+)\)$/, (m, l) =>
    l === "fil" ? `Maglakad nang mga ${m[1]} papunta sa jeep ng Route ${m[2]} (${m[3]})` : `Maglakat sang mga ${m[1]} pakadto sa jeep sang Route ${m[2]} (${m[3]})`],
  [/^Ride Route (\S+) toward (.+?) for about (\S+ k?m)(?: · (.+) also serves? this trip)?$/, (m, l) =>
    l === "fil"
      ? `Sumakay sa Route ${m[1]} papunta sa ${m[2]} nang mga ${m[3]}${m[4] ? ` · may biyahe rin dito ang ${and(m[4], l)}` : ""}`
      : `Sakay sa Route ${m[1]} pakadto sa ${m[2]} sang mga ${m[3]}${m[4] ? ` · may biyahe man diri ang ${and(m[4], l)}` : ""}`],
  [/^Get off near here and walk about (.+) to the office$/, (m, l) =>
    l === "fil" ? `Bumaba malapit dito at maglakad nang mga ${m[1]} papunta sa opisina` : `Manaog malapit diri kag maglakat sang mga ${m[1]} pakadto sa opisina`],
];

/** One route step in the reader's language. */
export function routeStepIn(text: string, language: UiLanguage): string {
  if (language === "en") return text;
  for (const [re, make] of RULES) {
    const m = text.match(re);
    if (m) return make(m, language);
  }
  return text;
}
