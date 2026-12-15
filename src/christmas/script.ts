/** Pickle Christmas ad: shared timeline, voice-over lines and on-screen text for English and Hindi. */
import type { VoLineDef } from "../childrens-day/kit";

export type Lang = "en" | "hi";
export type AdStyle = "bokeh" | "flatlay" | "magic" | "phone" | "unbox" | "pika";
export const STYLES: readonly AdStyle[] = ["bokeh", "flatlay", "magic", "phone", "unbox", "pika"];
export const FPS = 30;
/** unbox: when the phone shows up in the opened box (also where the app voice-over starts). */
export const UNBOX_B1 = 6.2;
export const FLATLAY_B1 = 5.9;

/** Seconds. Hook -> grid demo -> template + Create Now -> results -> CTA. */
export const T = { hook: 0, gridStart: 4.5, flowStart: 14.5, results: 19.5, cta: 26.2, total: 30 } as const;

export const VOICE: Record<Lang, { voice: string; rate: string; pitch: string }> = {
  en: { voice: "en-IN-NeerjaNeural", rate: "+2%", pitch: "+0Hz" },
  hi: { voice: "hi-IN-SwaraNeural", rate: "+4%", pitch: "+0Hz" },
};

const HOOK: Record<Lang, Record<AdStyle, string>> = {
  en: {
    bokeh: "This Christmas, gift them a memory.",
    pika: "This Christmas, gift them a memory.",
    flatlay: "Build your perfect Christmas, one photo at a time.",
    magic: "Unwrap the magic of Christmas.",
    phone: "Your Christmas photos, ready in seconds.",
    unbox: "Santa has a special delivery for you.",
  },
  hi: {
    bokeh: "इस क्रिसमस, उन्हें दीजिए एक प्यारी याद।",
    pika: "इस क्रिसमस, उन्हें दीजिए एक प्यारी याद।",
    flatlay: "अपना परफ़ेक्ट क्रिसमस बनाइए, एक फ़ोटो से।",
    magic: "क्रिसमस का जादू खोलिए।",
    phone: "आपकी क्रिसमस फ़ोटोज़, बस कुछ ही सेकंड में।",
    unbox: "सांता लाए हैं आपके लिए एक ख़ास तोहफ़ा।",
  },
};

const BODY: Record<Lang, string[]> = {
  en: [
    "Open Pickle and explore dozens of Christmas templates.",
    "Pick one, add your photo, and tap Create Now.",
    "In seconds, you get magical Christmas portraits you'll love to share.",
    "Download Pickle and make this Christmas yours.",
  ],
  hi: [
    "पिकल खोलिए और क्रिसमस के ढेरों टेम्पलेट्स देखिए।",
    "एक चुनिए, अपनी फ़ोटो जोड़िए और क्रिएट नाउ दबाइए।",
    "कुछ ही सेकंड में पाइए जादुई क्रिसमस पोर्ट्रेट्स, जो शेयर करने लायक हों।",
    "पिकल डाउनलोड कीजिए और क्रिसमस अपना बनाइए।",
  ],
};

/** gift-cart (pika): own timeline, voice-over and on-screen text (client script). Seconds. */
export const PK = { cta: 26.2 } as const;
const PK_VO: Record<Lang, string[]> = {
  en: [
    "This Christmas, gift them a memory.",
    "Open Pickle and explore a magical collection of Christmas templates.",
    "Choose your favourite, add your photo and tap Create Now.",
    "Just like that, create beautiful, personalised Christmas portraits you'll love to share.",
    "Download Pickle today and make this Christmas yours.",
  ],
  hi: [
    "इस क्रिसमस अपनों को दीजिए यादों का ख़ूबसूरत तोहफ़ा।",
    "पिकल ऐप खोलिए और देखिए शानदार क्रिसमस टेम्पलेट्स का कलेक्शन।",
    "अपना पसंदीदा टेम्पलेट चुनिए, फ़ोटो ऐड कीजिए और क्रिएट नाउ पर टैप कीजिए।",
    "और बस, अपनी तस्वीरों को दीजिए एक मैजिकल क्रिसमस लुक।",
    "आज ही पिकल डाउनलोड कीजिए, और इस क्रिसमस को बनाइए यादगार।",
  ],
};
const PK_AT: Record<Lang, number[]> = { en: [0.3, 4.4, 11.0, 15.4, 25.9], hi: [0.3, 4.4, 9.2, 14.6, 25.9] };
export const PK_CAPS: Record<Lang, Record<"a" | "b" | "c" | "d" | "e", Cap>> = {
  en: {
    a: { eyebrow: "This Christmas", text: "Gift Them a Memory" },
    b: { eyebrow: "Festive Collection", text: "Discover Christmas Magic" },
    c: { eyebrow: "Step 01", text: "Choose Your Favourite Template" },
    d: { eyebrow: "Step 02", text: "Add Your Photo" },
    e: { eyebrow: "Step 03", text: "Tap Create Now" },
  },
  hi: {
    a: { eyebrow: "इस क्रिसमस", text: "दें यादों का तोहफ़ा" },
    b: { eyebrow: "क्रिसमस कलेक्शन", text: "क्रिसमस का जादू, Pickle के साथ" },
    c: { eyebrow: "चरण 01", text: "अपना पसंदीदा टेम्पलेट चुनें" },
    d: { eyebrow: "चरण 02", text: "अपनी फोटो जोड़ें" },
    e: { eyebrow: "चरण 03", text: "Create Now पर टैप करें" },
  },
};
/** Marker words in the third voice-over line that start the Add-photo and Tap steps. */
export const PK_MARK: Record<Lang, { d: string; e: string }> = { en: { d: "add", e: "tap" }, hi: { d: "फोटो", e: "क्रिएट" } };
export const PK_RESULT: Record<Lang, Cap> = {
  en: { eyebrow: "The Magic", text: "Your Picture. Christmas Perfect." },
  hi: { eyebrow: "जादू", text: "हर तस्वीर बने खास" },
};

export const linesFor = (lang: Lang, style: AdStyle): VoLineDef[] => style === "pika" ? PK_VO[lang].map((text, i) => ({ id: `P${i}`, at: PK_AT[lang][i], text })) : [
  { id: `H-${style}`, at: 0.3, text: HOOK[lang][style] },
  { id: "B1", at: style === "unbox" ? UNBOX_B1 : style === "flatlay" ? FLATLAY_B1 : T.gridStart + 0.2, text: BODY[lang][0] },
  { id: "B2", at: T.flowStart + 0.2, text: BODY[lang][1] },
  { id: "B3", at: T.results + 0.2, text: BODY[lang][2] },
  { id: "B4", at: T.cta + 0.1, text: BODY[lang][3] },
];

/** Every line of a language (all four hooks), used to generate the voice-over. */
export const allLines = (lang: Lang): VoLineDef[] => {
  const seen = new Set<string>();
  return STYLES.flatMap((s) => linesFor(lang, s)).filter((l) => !seen.has(l.id) && seen.add(l.id));
};

export interface Cap { eyebrow: string; text: string }
export const TEXT: Record<Lang, { hook: Record<AdStyle, Cap>; grid: Cap; flow: Cap; results: Cap; cta: Cap }> = {
  en: {
    hook: {
      bokeh: { eyebrow: "Pickle · Christmas", text: "Gift them a memory" },
      pika: { eyebrow: "Pickle · Christmas", text: "Gift them a memory" },
      flatlay: { eyebrow: "Pickle · Christmas", text: "Build your Christmas" },
      magic: { eyebrow: "Pickle · Christmas", text: "Unwrap the magic" },
      phone: { eyebrow: "Pickle · Christmas", text: "Photos in seconds" },
      unbox: { eyebrow: "Pickle · Christmas", text: "A gift from Santa" },
    },
    grid: { eyebrow: "Step 01", text: "Pick a template" },
    flow: { eyebrow: "Step 02", text: "Add your photo" },
    results: { eyebrow: "The result", text: "Magical portraits" },
    cta: { eyebrow: "Available now", text: "Download Pickle" },
  },
  hi: {
    hook: {
      bokeh: { eyebrow: "पिकल · क्रिसमस", text: "दीजिए एक प्यारी याद" },
      pika: { eyebrow: "पिकल · क्रिसमस", text: "दीजिए एक प्यारी याद" },
      flatlay: { eyebrow: "पिकल · क्रिसमस", text: "अपना क्रिसमस बनाइए" },
      magic: { eyebrow: "पिकल · क्रिसमस", text: "खोलिए क्रिसमस का जादू" },
      phone: { eyebrow: "पिकल · क्रिसमस", text: "फ़ोटो, सेकंडों में" },
      unbox: { eyebrow: "पिकल · क्रिसमस", text: "सांता का तोहफ़ा" },
    },
    grid: { eyebrow: "चरण 01", text: "टेम्पलेट चुनिए" },
    flow: { eyebrow: "चरण 02", text: "अपनी फ़ोटो जोड़िए" },
    results: { eyebrow: "नतीजा", text: "जादुई पोर्ट्रेट्स" },
    cta: { eyebrow: "अभी उपलब्ध", text: "Pickle डाउनलोड करें" },
  },
};
