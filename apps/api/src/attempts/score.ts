import { ConflictException } from '@nestjs/common';
import { GAME_RULES, scoreCompletedQuiz } from '@contikids/shared';

export function summarizeQuiz(groups: Parameters<typeof scoreCompletedQuiz>[0]) {
  if (!groups.length) throw new ConflictException('El quiz todavía no tiene preguntas');
  if (
    groups.some(
      (answers) =>
        answers.length < GAME_RULES.maxTriesPerQuestion && !answers.some((a) => a.isCorrect),
    )
  ) {
    throw new ConflictException('Todavía quedan preguntas por completar');
  }
  return scoreCompletedQuiz(groups);
}

export function passesExam(score: number, minPassingScore: number) {
  return score >= minPassingScore;
}
