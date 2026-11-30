import gift from '../assets/emoji/1f381.svg';
import iceCream from '../assets/emoji/1f366.svg';
import seedling from '../assets/emoji/1f331.svg';
import grandma from '../assets/emoji/1f475.svg';
import backpack from '../assets/emoji/1f392.svg';
import apple from '../assets/emoji/1f34e.svg';

import chicken from '../assets/emoji/1f414.svg';
import corn from '../assets/emoji/1f33d.svg';
import bread from '../assets/emoji/1f35e.svg';
import books from '../assets/emoji/1f4da.svg';
import gamepad from '../assets/emoji/1f3ae.svg';
import lollipop from '../assets/emoji/1f36d.svg';

const icons: Record<string, [string, string]> = {
  '🐔': [chicken, 'Gallina'],
  '🌽': [corn, 'Maíz'],
  '🍞': [bread, 'Pan'],
  '📚': [books, 'Libros'],
  '🎮': [gamepad, 'Videojuego'],
  '🍭': [lollipop, 'Golosina'],
  '🎁': [gift, 'Regalo'],
  '🍦': [iceCream, 'Helado'],
  '🌱': [seedling, 'Brote'],
  '👵': [grandma, 'Abuela'],
  '🎒': [backpack, 'Mochila'],
  '🍎': [apple, 'Manzana'],
};

export function Emoji({ symbol, decorative = false }: { symbol: string; decorative?: boolean }) {
  const icon = icons[symbol.replaceAll('\uFE0F', '')];
  if (!icon) return <span>{symbol}</span>;
  return (
    <img
      src={icon[0]}
      alt={decorative ? '' : icon[1]}
      className="inline-block size-[1.45em] object-contain"
    />
  );
}
