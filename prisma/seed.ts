// Creates the shared demo account, or resets it if it already exists.
import "dotenv/config"
import { DEMO_EMAIL } from "../lib/demo"
import { prisma } from "../lib/prisma"

type Status = "NEW" | "LEARNING" | "KNOWN" | "DIFFICULT"
type SeedWord = [word: string, translation: string, status: Status, example: string, exampleTranslation: string]

const GROUPS: { name: string; description: string; words: SeedWord[] }[] = [
  {
    name: "Travel",
    description: "Getting around and finding your way",
    words: [
      ["der Bahnhof", "train station", "KNOWN", "Der Bahnhof ist nur fünf Minuten entfernt.", "The train station is only five minutes away."],
      ["die Fahrkarte", "ticket", "LEARNING", "Ich habe meine Fahrkarte online gekauft.", "I bought my ticket online."],
      ["der Flughafen", "airport", "KNOWN", "Wir treffen uns am Flughafen.", "We are meeting at the airport."],
      ["die Unterkunft", "accommodation", "DIFFICULT", "Die Unterkunft liegt direkt am See.", "The accommodation is right by the lake."],
      ["umsteigen", "to change (trains)", "LEARNING", "Sie müssen in Köln umsteigen.", "You have to change trains in Cologne."],
      ["die Verspätung", "delay", "NEW", "Der Zug hat zwanzig Minuten Verspätung.", "The train is twenty minutes late."],
    ],
  },
  {
    name: "Food & Drink",
    description: "Restaurants, cafés and cooking",
    words: [
      ["das Frühstück", "breakfast", "KNOWN", "Zum Frühstück esse ich gern Müsli.", "I like to eat muesli for breakfast."],
      ["die Rechnung", "bill", "KNOWN", "Können wir bitte die Rechnung haben?", "Could we have the bill, please?"],
      ["der Löffel", "spoon", "NEW", "Der Löffel liegt neben dem Teller.", "The spoon is next to the plate."],
      ["lecker", "delicious", "KNOWN", "Die Suppe schmeckt sehr lecker.", "The soup tastes delicious."],
      ["bestellen", "to order", "LEARNING", "Möchten Sie schon bestellen?", "Would you like to order now?"],
      ["das Gewürz", "spice", "DIFFICULT", "Dieses Gewürz kommt aus Indien.", "This spice comes from India."],
    ],
  },
  {
    name: "Work",
    description: "Office life and job interviews",
    words: [
      ["die Besprechung", "meeting", "LEARNING", "Die Besprechung beginnt um zehn Uhr.", "The meeting starts at ten o'clock."],
      ["der Vertrag", "contract", "LEARNING", "Sie hat den Vertrag gestern unterschrieben.", "She signed the contract yesterday."],
      ["die Erfahrung", "experience", "KNOWN", "Er hat viel Erfahrung in diesem Bereich.", "He has a lot of experience in this field."],
      ["zuverlässig", "reliable", "DIFFICULT", "Unsere Kollegin ist sehr zuverlässig.", "Our colleague is very reliable."],
      ["die Bewerbung", "job application", "NEW", "Ich habe meine Bewerbung heute abgeschickt.", "I sent off my job application today."],
      ["kündigen", "to resign", "NEW", "Er möchte zum Jahresende kündigen.", "He wants to resign at the end of the year."],
    ],
  },
  {
    name: "Nature",
    description: "Animals, plants and weather",
    words: [
      ["der Schmetterling", "butterfly", "DIFFICULT", "Ein Schmetterling sitzt auf der Blume.", "A butterfly is sitting on the flower."],
      ["der Wald", "forest", "KNOWN", "Am Sonntag gehen wir im Wald spazieren.", "On Sunday we go for a walk in the forest."],
      ["das Gewitter", "thunderstorm", "LEARNING", "Heute Abend gibt es ein Gewitter.", "There will be a thunderstorm this evening."],
      ["das Eichhörnchen", "squirrel", "NEW", "Das Eichhörnchen sammelt Nüsse.", "The squirrel is collecting nuts."],
    ],
  },
]

const HOUR = 60 * 60_000
const DAY = 24 * HOUR

function buildCard(status: Status, now: number) {
  const directions = { status, forwardStatus: status, reverseStatus: status }

  switch (status) {
    case "NEW":
      return { ...directions, nextReviewAt: new Date(now) }
    case "LEARNING":
      return { ...directions, interval: 3, ease: 2.6, reviewCount: 2, nextReviewAt: new Date(now - 2 * HOUR) }
    case "DIFFICULT":
      return { ...directions, interval: 1, ease: 2.05, reviewCount: 5, nextReviewAt: new Date(now - DAY) }
    case "KNOWN":
      return { ...directions, interval: 18, ease: 2.8, reviewCount: 4, nextReviewAt: new Date(now + 9 * DAY) }
  }
}

async function main() {
  const now = Date.now()
  // Clearing the password keeps the demo reachable only through the demo button
  const profile = { name: "Demo User", password: null }

  const wordCount = await prisma.$transaction(
    async (tx) => {
      const user = await tx.user.upsert({
        where: { email: DEMO_EMAIL },
        update: profile,
        create: { email: DEMO_EMAIL, ...profile },
      })
      await tx.word.deleteMany({ where: { userId: user.id } })
      await tx.group.deleteMany({ where: { userId: user.id } })

      let created = 0
      for (const { name, description, words } of GROUPS) {
        const group = await tx.group.create({ data: { name, description, userId: user.id } })

        for (const [word, translation, status, text, exampleTranslation] of words) {
          await tx.word.create({
            data: {
              word,
              language: "de",
              userId: user.id,
              createdAt: new Date(now - created * HOUR),
              translations: { create: { text: translation, targetLanguage: "en" } },
              examples: {
                create: { text, translation: exampleTranslation, translationLanguage: "en", source: "AI" },
              },
              groups: { create: { groupId: group.id } },
              card: { create: buildCard(status, now) },
            },
          })
          created += 1
        }
      }
      return created
    },
    { timeout: 60_000 }
  )

  console.log(`Demo account ready: ${DEMO_EMAIL}, ${GROUPS.length} groups, ${wordCount} words`)
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
