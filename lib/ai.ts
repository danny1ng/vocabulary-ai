import { GoogleGenerativeAI } from "@google/generative-ai"
import { Ollama } from "ollama"

const isDev = process.env.NODE_ENV === "development"

const DEFAULT_GEMINI_MODELS = [
  "gemma-3-4b-it",
  "gemma-3-12b-it",
  "gemma-3-27b-it",
  "gemini-2.5-flash",
] as const

function resolveGeminiModels(): string[] {
  const explicitSingle = process.env.GEMINI_MODEL?.trim()
  if (explicitSingle) return [explicitSingle]

  const explicitList = process.env.GEMINI_MODELS
    ?.split(",")
    .map((item) => item.trim())
    .filter(Boolean)
  if (explicitList?.length) return explicitList

  return [...DEFAULT_GEMINI_MODELS]
}

const GEMINI_MODELS = resolveGeminiModels()

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  ru: "Russian",
  de: "German",
  fr: "French",
  es: "Spanish",
  it: "Italian",
  zh: "Chinese",
  ja: "Japanese",
  uk: "Ukrainian",
  pl: "Polish",
  pt: "Portuguese",
  tr: "Turkish",
  ko: "Korean",
  ar: "Arabic",
}

function langName(code: string): string {
  return LANGUAGE_NAMES[code] ?? code
}

async function generateWithOllama(prompt: string): Promise<string> {
  const ollama = new Ollama({ host: process.env.OLLAMA_BASE_URL || "http://localhost:11434" })
  const model = process.env.OLLAMA_MODEL || "llama3.2"

  const response = await ollama.chat({
    model,
    messages: [{ role: "user", content: prompt }],
  })

  return response.message.content
}

async function generateWithGemini(prompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set")

  const genAI = new GoogleGenerativeAI(apiKey)
  const failures: string[] = []

  for (const modelName of GEMINI_MODELS) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName })
      const result = await model.generateContent(prompt)
      return result.response.text()
    } catch (error) {
      const status = extractGeminiStatus(error)
      failures.push(`${modelName}:${status ?? "unknown"}`)

      if (!isGeminiModelFallbackStatus(status)) {
        throw error
      }

      console.warn(`[ai] gemini model fallback from ${modelName} (status=${status ?? "unknown"})`)
    }
  }

  throw new Error(`All Gemini fallback models failed: ${failures.join(", ")}`)
}

function isGeminiModelFallbackStatus(status: number | undefined): boolean {
  return status === 400 || status === 403 || status === 404 || status === 429
}

function extractGeminiStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined
  const status = (error as { status?: unknown }).status
  if (typeof status === "number") return status

  const message = (error as { message?: unknown }).message
  if (typeof message !== "string") return undefined
  const match = message.match(/\[(\d{3})\s/)
  return match ? Number(match[1]) : undefined
}

function generate(prompt: string): Promise<string> {
  return isDev ? generateWithOllama(prompt) : generateWithGemini(prompt)
}

export type ExamplePair = {
  text: string
  translation: string
}

function tryParseJsonArray(text: string): unknown[] | null {
  try {
    const parsed = JSON.parse(text)
    return Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

function extractJsonArray(text: string): unknown[] | null {
  const direct = tryParseJsonArray(text)
  if (direct) return direct

  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)
  if (fenced?.[1]) return tryParseJsonArray(fenced[1])

  const firstBracket = text.indexOf("[")
  const lastBracket = text.lastIndexOf("]")
  if (firstBracket >= 0 && lastBracket > firstBracket) {
    return tryParseJsonArray(text.slice(firstBracket, lastBracket + 1))
  }

  return null
}

function tryParseJsonObject(text: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(text)
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null
    return parsed as Record<string, unknown>
  } catch {
    return null
  }
}

function extractJsonObject(text: string): Record<string, unknown> | null {
  const direct = tryParseJsonObject(text)
  if (direct) return direct

  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)
  if (fenced?.[1]) {
    const parsed = tryParseJsonObject(fenced[1])
    if (parsed) return parsed
  }

  const firstBrace = text.indexOf("{")
  const lastBrace = text.lastIndexOf("}")
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return tryParseJsonObject(text.slice(firstBrace, lastBrace + 1))
  }

  return null
}

function normalizeExamplePairs(raw: unknown[], count: number): ExamplePair[] {
  const pairs: ExamplePair[] = []

  for (const item of raw) {
    if (!item || typeof item !== "object") continue
    const text = typeof (item as { text?: unknown }).text === "string"
      ? (item as { text: string }).text.trim()
      : ""
    const translation = typeof (item as { translation?: unknown }).translation === "string"
      ? (item as { translation: string }).translation.trim()
      : ""

    if (text && translation) {
      pairs.push({ text, translation })
    }
    if (pairs.length === count) break
  }

  return pairs
}

export type TranslationResult = {
  translatedText: string
  alternatives: string[]
}

function normalizeTranslationResult(
  raw: Record<string, unknown>,
  maxAlternatives: number
): TranslationResult | null {
  const translatedText =
    typeof raw.translatedText === "string" ? raw.translatedText.trim() : ""

  if (!translatedText) return null

  const rawAlternatives = Array.isArray(raw.alternatives) ? raw.alternatives : []
  const seen = new Set<string>([translatedText.toLowerCase()])
  const alternatives: string[] = []

  for (const item of rawAlternatives) {
    if (typeof item !== "string") continue
    const normalized = item.trim()
    if (!normalized) continue
    const key = normalized.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    alternatives.push(normalized)
    if (alternatives.length >= maxAlternatives) break
  }

  return { translatedText, alternatives }
}

export async function generateExamplePairs(
  word: string,
  language: string,
  nativeLanguage: string,
  count = 3
): Promise<ExamplePair[]> {
  const source = langName(language)
  const target = langName(nativeLanguage)
  const prompt = `Generate ${count} natural example sentences for the ${source} word "${word}".
Write sentences in ${source} and provide translation in ${target}.
Return ONLY a JSON array. Each item must be: {"text":"<${source} sentence>","translation":"<${target} translation>"}.
No markdown, no explanations, no additional keys.`

  const text = await generate(prompt)
  const parsed = extractJsonArray(text)
  if (!parsed) return []

  return normalizeExamplePairs(parsed, count)
}

export async function generateExamples(
  word: string,
  language: string,
  count = 3
): Promise<string[]> {
  const lang = langName(language)
  const prompt = `Generate ${count} natural example sentences for the ${lang} word "${word}". Write the sentences in ${lang}.
Return only the sentences, one per line, no numbering, no explanations, no extra text.`

  const text = await generate(prompt)
  return text
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, count)
}

export async function generateCollocations(
  word: string,
  language: string
): Promise<string[]> {
  const lang = langName(language)
  const prompt = `Generate 5 common collocations or phrases with the ${lang} word "${word}". Write the collocations in ${lang}.
Return only the collocations, one per line, no numbering, no explanations, no extra text.`

  const text = await generate(prompt)
  return text
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 5)
}

export async function translateText(
  text: string,
  sourceLanguage: string,
  targetLanguage: string
): Promise<string> {
  const result = await translateTextWithAlternatives(text, sourceLanguage, targetLanguage)
  return result.translatedText
}

export async function translateTextWithAlternatives(
  text: string,
  sourceLanguage: string,
  targetLanguage: string,
  alternativesCount = 3
): Promise<TranslationResult> {
  const source = langName(sourceLanguage)
  const target = langName(targetLanguage)
  const germanNounRule =
    targetLanguage === "de"
      ? `German noun rule (MANDATORY):
- If translatedText is a singular German noun, it MUST include the correct nominative definite article: der, die, or das.
- The same applies to each alternative that is a singular German noun.
- Never return a bare singular noun without article (use "der/die/das <noun>").
- Example: "die Katze" (correct), "Katze" (incorrect).`
      : ""

  const prompt = `Translate the following text from ${source} to ${target}: "${text}".
${germanNounRule}
Return ONLY a JSON object with this shape:
{"translatedText":"<best translation>","alternatives":["<alternative>"]}.
Rules:
- translatedText must be a single best translation.
- alternatives must contain up to ${alternativesCount} distinct and context-appropriate natural alternatives in ${target}.
- alternatives must not duplicate translatedText.
- no markdown, no explanations, no additional keys.`

  const result = await generate(prompt)
  const parsed = extractJsonObject(result)
  if (parsed) {
    const normalized = normalizeTranslationResult(parsed, alternativesCount)
    if (normalized) return normalized
  }

  const translatedText = result
    .split("\n")
    .map((line) => line.trim())
    .find(Boolean)

  return {
    translatedText: translatedText ?? "",
    alternatives: [],
  }
}
