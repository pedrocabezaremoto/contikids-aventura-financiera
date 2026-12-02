import { useEffect, useRef, useState } from 'react';
import { editAmount } from './amount';

export function AmountPad({
  label,
  initial,
  save,
  close,
}: {
  label: string;
  initial: string;
  save: (value: string) => void;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [value, setValue] = useState(initial);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="journal-pad card-game"
      aria-labelledby="pad-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => {
        const key = e.key === 'Backspace' ? '⌫' : e.key === '.' ? ',' : e.key;
        if (/^[0-9,⌫]$/.test(key)) {
          e.preventDefault();
          setValue((v) => editAmount(v, key));
        }
      }}
    >
      <h2 id="pad-title">{label}</h2>
      <output aria-label="Importe en bolívares">Bs. {value || '0'}</output>
      <div className="journal-keys">
        {[...'123456789,0⌫'].map((key) => (
          <button
            key={key}
            type="button"
            aria-label={key === '⌫' ? 'Borrar un dígito' : key}
            onClick={() => setValue((v) => editAmount(v, key))}
          >
            {key}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="journal-button" onClick={close}>
          Cancelar
        </button>
        <button className="btn-game flex-1" onClick={() => save(value)}>
          Listo
        </button>
      </div>
    </dialog>
  );
}
