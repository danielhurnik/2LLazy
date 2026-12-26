import fs from "fs/promises";
import path from "path";
import { ollamaEmbed } from "@/lib/ollama";
import { isRecord } from "@/lib/guards";

export type VoiceLang = "cs" | "en";

export type VoiceSampleSource = "user" | "edited" | "chat";

export interface VoiceSample {
  lang: VoiceLang;
  text: string;
  source?: VoiceSampleSource;
}

export interface VoiceConfig {
  tone: string[];
  limits: { minWords: number; maxWords: number; paragraphs: number };
  neverSay: string[];
  neverDo: string[];
  samples: VoiceSample[];
  calibration: { approvedSamplesNeeded: number };
}

export interface VoiceVerdict {
  ok: boolean;
  similarity: number | null;
  threshold: number | null;
}

const VOICE_FILE = path.resolve(process.cwd(), "config", "voice.json");
const VOICE_LOCAL_FILE = path.resolve(process.cwd(), "config", "voice.local.json");
const VOICE_CACHE_MS = 10_000;
const SIMILARITY_MARGIN = 0.08;
const SMALL_POOL_EXTRA_MARGIN = 0.05;
const SMALL_POOL_SIZE = 10;
const SIMILARITY_FLOOR = 0.5;
const SIMILARITY_CAP = 0.85;
const MIN_SAMPLES_FOR_GUARD = 5;
const MAX_SAMPLES_IN_PROMPT = 3;
const EDITED_MIN_WORDS = 15;
const EDITED_MIN_SHARE = 0.2;

const DEFAULT_VOICE: VoiceConfig = {
  tone: [],
  limits: { minWords: 40, maxWords: 80, paragraphs: 2 },
  neverSay: [],
  neverDo: [],
  samples: [],
  calibration: { approvedSamplesNeeded: 10 },
};

let cached: { at: number; config: VoiceConfig } | null = null;
const embeddingCache = new Map<string, number[]>();

function sampleOf(value: unknown): VoiceSample | null {
  if (!isRecord(value) || typeof value.text !== "string" || !value.text.trim()) return null;
  const source: VoiceSampleSource = value.source === "edited" ? "edited" : value.source === "chat" ? "chat" : "user";
  return { lang: value.lang === "en" ? "en" : "cs", text: value.text.trim(), source };
}

export function applicationStyleSamples(config: VoiceConfig, lang: VoiceLang): VoiceSample[] {
  return config.samples.filter((s) => s.lang === lang && s.source !== "chat");
}

function parseVoice(raw: unknown): VoiceConfig {
  if (!isRecord(raw)) return DEFAULT_VOICE;
  const limits = isRecord(raw.limits) ? raw.limits : {};
  const calibration = isRecord(raw.calibration) ? raw.calibration : {};
  const strings = (value: unknown) => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : []);
  return {
    tone: strings(raw.tone),
    limits: {
      minWords: typeof limits.minWords === "number" ? limits.minWords : DEFAULT_VOICE.limits.minWords,
      maxWords: typeof limits.maxWords === "number" ? limits.maxWords : DEFAULT_VOICE.limits.maxWords,
      paragraphs: typeof limits.paragraphs === "number" ? limits.paragraphs : DEFAULT_VOICE.limits.paragraphs,
    },
    neverSay: strings(raw.neverSay),
    neverDo: strings(raw.neverDo),
    samples: Array.isArray(raw.samples) ? raw.samples.map(sampleOf).filter((s): s is VoiceSample => s !== null) : [],
    calibration: {
      approvedSamplesNeeded:
        typeof calibration.approvedSamplesNeeded === "number" ? calibration.approvedSamplesNeeded : DEFAULT_VOICE.calibration.approvedSamplesNeeded,
    },
  };
}

async function readJsonRecord(file: string): Promise<Record<string, unknown>> {
  try {
    const parsed: unknown = JSON.parse(await fs.readFile(file, "utf8"));
    return isRecord(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export async function loadVoice(): Promise<VoiceConfig> {
  if (cached && Date.now() - cached.at < VOICE_CACHE_MS) return cached.config;
  const shared = parseVoice(await readJsonRecord(VOICE_FILE));
  const personal = parseVoice(await readJsonRecord(VOICE_LOCAL_FILE));
  const config: VoiceConfig = {
    ...shared,
    tone: [...shared.tone, ...personal.tone],
    neverSay: [...new Set([...shared.neverSay, ...personal.neverSay])],
    samples: [...shared.samples, ...personal.samples],
  };
  cached = { at: Date.now(), config };
  return config;
}

export async function addVoiceSample(sample: VoiceSample): Promise<void> {
  const text = sample.text.trim();
  if (!text) return;
  const raw = await readJsonRecord(VOICE_LOCAL_FILE);
  const samples = Array.isArray(raw.samples) ? raw.samples.map(sampleOf).filter((s): s is VoiceSample => s !== null) : [];
  if (samples.some((s) => s.text === text)) return;
  samples.push({ lang: sample.lang, text, source: sample.source ?? "user" });
  await fs.writeFile(VOICE_LOCAL_FILE, `${JSON.stringify({ ...raw, samples }, null, 2)}\n`);
  cached = null;
}

export function calibrationActive(config: VoiceConfig): boolean {
  return config.samples.filter((s) => s.source !== "chat").length < config.calibration.approvedSamplesNeeded;
}

function shuffled<T>(items: T[]): T[] {
  const pool = [...items];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}

export function samplesForPrompt(config: VoiceConfig, lang: VoiceLang): VoiceSample[] {
  const ofLang = applicationStyleSamples(config, lang);
  const handWritten = shuffled(ofLang.filter((s) => s.source === "user"));
  const edited = shuffled(ofLang.filter((s) => s.source === "edited"));
  return [...handWritten, ...edited].slice(0, MAX_SAMPLES_IN_PROMPT);
}

function wordBigrams(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  const out = new Set<string>();
  for (let i = 0; i + 1 < words.length; i += 1) out.add(`${words[i]} ${words[i + 1]}`);
  return out;
}

export function textSimilarity(a: string, b: string): number {
  const left = wordBigrams(a);
  const right = wordBigrams(b);
  if (left.size === 0 && right.size === 0) return 1;
  let shared = 0;
  for (const gram of left) if (right.has(gram)) shared += 1;
  return (2 * shared) / (left.size + right.size || 1);
}

function wordBag(text: string): Map<string, number> {
  const bag = new Map<string, number>();
  for (const word of text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean)) {
    bag.set(word, (bag.get(word) ?? 0) + 1);
  }
  return bag;
}

export function changedWordCount(draft: string, final: string): number {
  const before = wordBag(draft);
  const after = wordBag(final);
  let added = 0;
  let removed = 0;
  for (const [word, count] of after) added += Math.max(0, count - (before.get(word) ?? 0));
  for (const [word, count] of before) removed += Math.max(0, count - (after.get(word) ?? 0));
  return Math.max(added, removed);
}

export function meaningfullyEdited(draft: string | null, final: string): boolean {
  if (!final.trim()) return false;
  if (!draft) return true;
  const finalWords = final.split(/\s+/).filter(Boolean).length;
  const needed = Math.max(EDITED_MIN_WORDS, Math.ceil(finalWords * EDITED_MIN_SHARE));
  return changedWordCount(draft, final) >= needed;
}

export function cosine(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i += 1) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

export function centroid(vectors: number[][]): number[] {
  const size = vectors[0]?.length ?? 0;
  const sum = new Array<number>(size).fill(0);
  for (const vector of vectors) for (let i = 0; i < size; i += 1) sum[i] += vector[i] ?? 0;
  return sum.map((v) => v / Math.max(1, vectors.length));
}

export function thresholdFromSamples(vectors: number[][]): number {
  if (vectors.length < 2) return SIMILARITY_FLOOR;
  const leaveOneOut = vectors.map((vector, i) => cosine(vector, centroid(vectors.filter((_, j) => j !== i))));
  const mean = leaveOneOut.reduce((s, v) => s + v, 0) / leaveOneOut.length;
  const margin = SIMILARITY_MARGIN + (vectors.length < SMALL_POOL_SIZE ? SMALL_POOL_EXTRA_MARGIN : 0);
  return Math.min(SIMILARITY_CAP, Math.max(SIMILARITY_FLOOR, mean - margin));
}

async function embeddingsFor(texts: string[]): Promise<number[][]> {
  const missing = texts.filter((t) => !embeddingCache.has(t));
  if (missing.length > 0) {
    const vectors = await ollamaEmbed(missing);
    missing.forEach((text, i) => {
      if (vectors[i]) embeddingCache.set(text, vectors[i]);
    });
  }
  return texts.map((t) => embeddingCache.get(t) ?? []);
}

export async function voiceGuard(draft: string, lang: VoiceLang, config: VoiceConfig): Promise<VoiceVerdict> {
  const samples = applicationStyleSamples(config, lang).map((s) => s.text);
  if (samples.length < MIN_SAMPLES_FOR_GUARD) return { ok: true, similarity: null, threshold: null };
  try {
    const [draftVector, ...sampleVectors] = await embeddingsFor([draft, ...samples]);
    if (!draftVector.length || sampleVectors.some((v) => !v.length)) return { ok: true, similarity: null, threshold: null };
    const threshold = thresholdFromSamples(sampleVectors);
    const similarity = cosine(draftVector, centroid(sampleVectors));
    return { ok: similarity >= threshold, similarity: Number(similarity.toFixed(3)), threshold: Number(threshold.toFixed(3)) };
  } catch {
    return { ok: true, similarity: null, threshold: null };
  }
}
