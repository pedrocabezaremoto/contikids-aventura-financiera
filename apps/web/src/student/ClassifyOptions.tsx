import { CheckIcon } from './icons';

interface Props {
  items: { text: string }[];
  buckets: string[];
  picks: (number | undefined)[];
  solution?: number[];
  disabled: boolean;
  onPick: (item: number, bucket: number) => void;
}

export function ClassifyOptions({ items, buckets, picks, solution, disabled, onPick }: Props) {
  return (
    <div className="grid gap-4">
      {items.map((item, i) => (
        <div role="group" aria-labelledby={`item-${i}`} key={i} className="card-game grid gap-2">
          <h3 id={`item-${i}`} className="flex items-center gap-2">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sky-b text-sm">
              {i + 1}
            </span>
            {item.text}
          </h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {buckets.map((bucket, j) => {
              const selected = picks[i] === j;
              const correct = solution?.[i] === j;
              return (
                <button
                  key={j}
                  type="button"
                  disabled={disabled}
                  aria-pressed={selected}
                  onClick={() => onPick(i, j)}
                  className={`flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border-2 px-3 font-display font-bold ${(solution ? correct : selected) ? 'border-teal-shadow bg-sky-b' : 'border-sky-b'}`}
                >
                  {correct && (
                    <>
                      <CheckIcon />
                      <span className="sr-only">Respuesta correcta</span>
                    </>
                  )}
                  {bucket.replace(/[📥📤]/gu, '').trim()}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
