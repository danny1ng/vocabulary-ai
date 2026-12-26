export const DEMO_EMAIL = "demo@example.com"

// All demo visitors share one account, so they also share this AI quota.
export const DEMO_AI_LIMIT = { limit: 30, windowMs: 60 * 60_000 }

export function isDemoEnabled(): boolean {
  return process.env.DEMO_ENABLED === "true"
}

export function isDemoUser(user: { email?: string | null }): boolean {
  return user.email === DEMO_EMAIL
}
