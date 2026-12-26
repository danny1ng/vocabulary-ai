// Simplified SM-2 algorithm for spaced repetition
export type ReviewResult = "know" | "hard" | "again"

export function calculateNextReview(
  interval: number,
  ease: number,
  result: ReviewResult
) {
  let newInterval = interval
  let newEase = ease

  switch (result) {
    case "know":
      newInterval = Math.round(interval * ease)
      newEase = Math.min(ease + 0.1, 4.0)
      break
    case "hard":
      newInterval = Math.max(1, Math.round(interval * 0.8))
      newEase = Math.max(1.3, ease - 0.15)
      break
    case "again":
      newInterval = 1
      newEase = Math.max(1.3, ease - 0.2)
      break
  }

  const nextReviewAt = new Date()
  nextReviewAt.setDate(nextReviewAt.getDate() + newInterval)

  return { interval: newInterval, ease: newEase, nextReviewAt }
}
