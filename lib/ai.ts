import { GoogleGenerativeAI } from "@google/generative-ai"
import { Ollama } from "ollama"

const isDev = process.env.NODE_ENV === "development"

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

export async function generateExamples(
  word: string,
  language: string,
  count = 3
): Promise<string[]> {
  const prompt = `Generate ${count} natural example sentences for the word "${word}" in ${language}.
Return only the sentences, one per line, no numbering, no explanations.`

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
  const prompt = `Generate 5 common collocations or phrases with the word "${word}" in ${language}.
Return only the collocations, one per line, no numbering, no explanations.`

  const text = await generate(prompt)
  return text
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 5)
}
