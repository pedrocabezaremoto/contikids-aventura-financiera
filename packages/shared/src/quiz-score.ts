import { GAME_RULES } from './game-rules';

type Answer = { isCorrect: boolean; tryNumber: number; timeSeconds: number };

/** Calificación de un intento cerrado, tanto para la API como para los perfiles de demo. */
export function scoreCompletedQuiz(groups: Answer[][]) {
  const { points, stars, maxSecondsPerAnswer } = GAME_RULES;
  let total = 0,
    correctCount = 0,
    hints = 0,
    timeSecs = 0;
  for (const answers of groups) {
    const hit = answers.find((a) => a.isCorrect);
    total += hit ? (hit.tryNumber === 1 ? points.firstTry : points.secondTry) : points.fail;
    if (hit) correctCount++;
    if (hit?.tryNumber !== 1) hints++;
    for (const answer of answers) timeSecs += Math.min(answer.timeSeconds, maxSecondsPerAnswer);
  }
  return {
    score: Math.round((100 * total) / groups.length),
    stars:
      hints === 0
        ? stars.max
        : hints / groups.length <= stars.twoStarsMaxHintRatio
          ? stars.max - 1
          : stars.min,
    correctCount,
    timeSecs,
  };
}
