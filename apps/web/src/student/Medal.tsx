import { useState } from 'react';
import { StarIcon } from './icons';

// El seed reserva estas rutas para el arte definitivo. Mientras llega se usa el rombo local.
const badgePaths = Object.keys(import.meta.glob('/public/badges/*.webp'));

export function Medal({
  color,
  imagePath,
  size = 100,
}: {
  color: string;
  imagePath?: string;
  size?: number;
}) {
  const [failedPath, setFailedPath] = useState<string>();
  if (imagePath && failedPath !== imagePath && badgePaths.includes('/public' + imagePath)) {
    return (
      <img
        src={imagePath}
        width={size}
        height={size}
        loading="lazy"
        alt=""
        onError={() => setFailedPath(imagePath)}
      />
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 108 100" aria-hidden="true">
      <path d="m34 56-9 39 17-9 10 10 8-37m-5-3 10 40 9-11 16 7-15-41" fill="var(--color-blue)" />
      <rect
        x="25"
        y="12"
        width="58"
        height="58"
        rx="12"
        transform="rotate(45 54 41)"
        fill={color}
        stroke="var(--color-gold)"
        strokeWidth="5"
      />
      <StarIcon x="32" y="19" width="44" height="44" />
    </svg>
  );
}
