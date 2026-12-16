import type { Profile } from './types'
import { profileLines } from './profile'

/**
 * The text users paste into ChatGPT, Claude, Gemini, etc. The format matches parseImport().
 * Pass a profile to include the user's own details; nothing is added unless they have some.
 */
export function buildPrompt(profile?: Profile): string {
  const about = profileLines(profile)
  const aboutBlock = about.length
    ? `ABOUT ME (already answered, so do not ask me about these again):\n${about.map((l) => `- ${l}`).join('\n')}\n\n`
    : ''
  return `I want you to design a home-workout plan for me, in a strict format that the app "Setly" can import.

${aboutBlock}STEP 1: Interview me first. ${about.length ? 'Skip any question that my details above already answer. ' : ''}Ask these questions ONE AT A TIME and wait for my answer before the next one:
1. What is my main goal (strength, muscle, fat loss, general fitness, endurance)?
2. What is my experience level?
3. What equipment do I have (none, dumbbells, barbell, pull-up bar, resistance bands, ...)?
4. How many days per week can I train, and which days?
5. How long can each session be?
6. Any injuries or movements I must avoid?
7. Are there exercises I already do and want to keep?
Do not give me the plan until I have answered all of them.

STEP 2: Reply with ONLY one JSON code block and no other text, in exactly this shape:

\`\`\`json
{
  "exercises": [
    { "name": "Push-ups", "type": "reps", "group": "upper", "sets": [10, 10, 8], "restSec": 60 },
    { "name": "Plank", "type": "timed", "group": "core", "sets": [45, 45], "restSec": 45 },
    { "name": "Goblet squat", "type": "weighted", "group": "lower", "sets": [12, 12, 12], "weightKg": 16, "restSec": 90 },
    { "name": "Side plank", "type": "timed", "group": "core", "sets": [30], "perSide": true, "restSec": 30 }
  ],
  "workouts": [
    { "name": "Upper", "exercises": ["Push-ups", "Plank"] },
    { "name": "Lower", "exercises": ["Goblet squat", "Side plank"] }
  ],
  "week": {
    "monday": "Upper", "tuesday": "Lower", "wednesday": null, "thursday": "Upper",
    "friday": "Lower", "saturday": null, "sunday": null
  }
}
\`\`\`

RULES:
- "type" is "reps", "timed" or "weighted".
- "sets" is a list with ONE number per set. For "timed" the numbers are seconds; for "reps" and "weighted" they are reps.
- "group" is one of "upper", "lower", "core", "other".
- "perSide": true if the exercise is done separately on each side (one arm, one leg, stretching each hand). The numbers then mean per side. Omit it otherwise.
- "weightKg" is optional, only for "weighted", in kilograms. Leave it out if unsure.
- "restSec" is rest between sets, from 15 to 180.
- Every exercise name used in "workouts" must be defined in "exercises" with exactly the same spelling.
- In "week", each day is a workout name, or null for a rest day.
- Beginners get 4 to 7 exercises per workout. Respect my equipment, schedule and injuries.
- Use plain double quotes, no comments, no trailing commas.`
}

/** The prompt without any personal details. */
export const AI_PROMPT = buildPrompt()
