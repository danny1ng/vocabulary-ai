export const STUDY_MODES = ["forward", "reverse", "mixed"] as const

export type StudyMode = (typeof STUDY_MODES)[number]

export function parseStudyMode(value: string | undefined): StudyMode {
  return value === "reverse" || value === "mixed" ? value : "forward"
}
