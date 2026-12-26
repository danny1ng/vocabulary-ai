import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { generateExamplePairs, generateCollocations } from "@/lib/ai"
import { DEMO_AI_LIMIT, isDemoUser } from "@/lib/demo"
import { checkRateLimit } from "@/lib/rate-limit"
import { internalServerError, tooManyRequests, unauthorized, badRequest } from "@/lib/api"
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
      `ai:examples:${session.user.id}`,
      isDemoUser(session.user) ? DEMO_AI_LIMIT : { limit: 30, windowMs: 60_000 }
    )
    if (!rate.allowed) {
      status = 429
      return tooManyRequests("Too many AI requests. Please try again later.", rate.retryAfterSeconds)
    }

    const body = await request.json()
    const { word, language, nativeLanguage, type = "examples" } = body

    if (!word || !language) {
      status = 400
      return badRequest("word and language are required")
    }

    if (type === "examples") {
      if (!nativeLanguage) {
        status = 400
        return badRequest("nativeLanguage is required for examples")
      }

      const pairs = await generateExamplePairs(word, language, nativeLanguage)
      if (pairs.length === 0) {
        status = 500
        return internalServerError(new Error("empty examples payload"), "ai/examples:empty")
      }

      status = 200
      return NextResponse.json({
        results: pairs.map((pair) => ({
          ...pair,
          translationLanguage: nativeLanguage,
        })),
      })
    }

    const results = await generateCollocations(word, language)

    status = 200
    return NextResponse.json({ results })
  } catch (error) {
    status = 500
    return internalServerError(error, "ai/examples")
  } finally {
    logAiAudit({
      route: "ai/examples",
      userId,
      status,
      durationMs: Date.now() - startedAt,
    })
  }
}
