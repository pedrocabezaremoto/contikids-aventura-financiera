import { useEffect } from 'react';
import { Link } from 'react-router';
import confetti from 'canvas-confetti';
import { GAME_RULES, type ExamResult as ExamOutcome } from '@contikids/shared';
import { Waddles } from '../components/ui';
import { CoinIcon, StarIcon, XpIcon } from './icons';

import { Medal } from './Medal';

export function ExamResult({
  result,
  color,
  onRetry,
}: {
  result: ExamOutcome;
  color: string;
  onRetry: () => void;
}) {
  useEffect(() => {
    window.scrollTo(0, 0);
    if (!result.passed || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    void confetti({ particleCount: 65, spread: 80, disableForReducedMotion: true });
    return () => {
      confetti.reset();
    };
  }, [result.passed]);

  return (
    <>
      <h1 className="text-center text-2xl">
        {result.passed ? '¡Prueba aprobada!' : 'Por mejorar'}
      </h1>
      <section className="card-game flex flex-col items-center gap-3 text-center">
        {result.passed && (
          <figure className="flex flex-col items-center">
            <Medal color={color} />
            <figcaption className="rounded-full bg-yellow px-4 py-1 font-display font-extrabold text-ink">
              {result.badgeName}
            </figcaption>
          </figure>
        )}
        <p className="font-display font-extrabold">Tu nota · {result.score} %</p>
        <span
          role="img"
          aria-label={`${result.stars} estrellas de esfuerzo`}
          className="flex gap-1"
        >
          {Array.from({ length: GAME_RULES.stars.max }, (_, i) => (
            <StarIcon key={i} filled={i < result.stars} />
          ))}
        </span>
        {result.passed &&
          (result.xpAwarded || result.coinsAwarded ? (
            <div className="flex flex-wrap justify-center gap-4">
              <span className="inline-flex items-center gap-1">
                <XpIcon /> +{result.xpAwarded} XP
              </span>
              <span className="inline-flex items-center gap-1">
                <CoinIcon /> +{result.coinsAwarded} monedas
              </span>
            </div>
          ) : (
            <p>Tu medalla y tus premios ya están guardados.</p>
          ))}
      </section>
      <Waddles>
        {result.passed
          ? '¡Lo lograste! Tu siguiente isla es La balanza mágica.'
          : '¡Sigue practicando conmigo! Piensa en cuándo entra o sale dinero de tu alcancía.'}
      </Waddles>
      {result.passed ? (
        <Link to="/mapa" className="btn-game">
          Volver al mapa
        </Link>
      ) : (
        <>
          <button type="button" className="btn-game" onClick={onRetry}>
            Intentar otra vez
          </button>
          <Link to="/mapa/m1/leccion" className="btn-game btn-game--blue">
            Repasar la lección
          </Link>
        </>
      )}
    </>
  );
}
