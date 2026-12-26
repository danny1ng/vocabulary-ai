import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { translateTextWithAlternatives } from "@/lib/ai"
import { DEMO_AI_LIMIT, isDemoUser } from "@/lib/demo"
import { checkRateLimit } from "@/lib/rate-limit"
import { badRequest, internalServerError, tooManyRequests, unauthorized } from "@/lib/api"
import { logAiAudit } from "@/lib/audit"

export async function POST(request: Request) {
  const startedAt = Date.now()
  let userId = "anonymous"
  let status = 200

  try {
    const session = await auth()
    if (!session?.user?.id) {
      status = 401
      return unauthorized()
    }
    userId = session.user.id

    const rate = checkRateLimit(
      `ai:translate:${session.user.id}`,
      isDemoUser(session.user) ? DEMO_AI_LIMIT : { limit: 60, windowMs: 60_000 }
    )
    if (!rate.allowed) {
      status = 429
      return tooManyRequests("Too many AI requests. Please try again later.", rate.retryAfterSeconds)
    }

    const body = await request.json()
    const { text, sourceLanguage, targetLanguage } = body

    if (!text || !sourceLanguage || !targetLanguage) {
      status = 400
      return badRequest("text, sourceLanguage and targetLanguage are required")
    }

    const { translatedText, alternatives } = await translateTextWithAlternatives(
      text,
      sourceLanguage,
      targetLanguage,
      6
    )
    status = 200
    return NextResponse.json({ translatedText, alternatives })
  } catch (error) {
    status = 500
    return internalServerError(error, "ai/translate")
  } finally {
    logAiAudit({
      route: "ai/translate",
      userId,
      status,
      durationMs: Date.now() - startedAt,
    })
  }
}
