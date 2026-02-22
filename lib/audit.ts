export function logAiAudit(params: {
  route: string
  userId: string
  status: number
  durationMs: number
}) {
  const { route, userId, status, durationMs } = params
  console.info(
    `[ai-audit] route=${route} userId=${userId} status=${status} durationMs=${durationMs}`
  )
}
