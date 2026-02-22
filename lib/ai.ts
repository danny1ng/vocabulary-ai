import { GoogleGenerativeAI } from "@google/generative-ai"
import { Ollama } from "ollama"

const isDev = process.env.NODE_ENV === "development"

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
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" })
  const result = await model.generateContent(prompt)
  return result.response.text()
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
  const source = langName(sourceLanguage)
  const target = langName(targetLanguage)
  const germanNounRule =
    targetLanguage === "de"
      ? `If the translated text is a singular German noun, include the nominative definite article (der, die, or das) before the noun.`
      : ""

  const prompt = `Translate the following text from ${source} to ${target}: "${text}".
${germanNounRule}
Return only the translated text, no quotes, no explanations, no alternatives.`

  const result = await generate(prompt)
  const firstLine = result
    .split("\n")
    .map((line) => line.trim())
    .find(Boolean)

  return firstLine ?? ""
}
