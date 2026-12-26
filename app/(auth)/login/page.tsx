import { LoginForm } from "@/components/auth/LoginForm"
import { isDemoEnabled } from "@/lib/demo"

const ERROR_MESSAGES: Record<string, string> = {
  OAuthAccountNotLinked:
    "This email is already registered. Sign in with your password instead.",
}

type SearchParams = Promise<{ error?: string }>

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const { error } = await searchParams
  const initialError = error ? ERROR_MESSAGES[error] ?? "Sign-in failed. Please try again." : undefined

  return <LoginForm demoEnabled={isDemoEnabled()} initialError={initialError} />
}
