import { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { formatBs, type JournalAccount } from '@contikids/shared';
import { asAmount } from './amount';

import { sideNames, type DraftLine, type Side } from './draft';

function AccountChip({
  account,
  active,
  select,
}: {
  account: JournalAccount;
  active: boolean;
  select: () => void;
}) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: account.code });
  return (
    <button
      ref={setNodeRef}
      {...listeners}
      type="button"
      aria-pressed={active}
      onClick={select}
      data-family={account.code[0]}
      className={'journal-chip' + (isDragging ? ' dragging' : '')}
    >
      <span>{account.code}</span> {account.name}
    </button>
  );
}

function Destination({
  side,
  selected,
  lines,
  accounts,
  add,
  edit,
  remove,
}: {
  side: Side;
  selected: string | null;
  lines: DraftLine[];
  accounts: JournalAccount[];
  add: (side: Side) => void;
  edit: (line: DraftLine) => void;
  remove: (code: string) => void;
}) {
  const { isOver, setNodeRef } = useDroppable({ id: side });
  return (
    <section
      ref={setNodeRef}
      data-side={side}
      className={'journal-destination' + (isOver ? ' over' : '')}
    >
      <h3>
        {sideNames[side]}{' '}
        <small>{side === 'debit' ? 'Entra / recibe' : 'Sale / de dónde viene'}</small>
      </h3>
      {lines
        .filter((l) => l.side === side)
        .map((line) => (
          <div key={line.accountCode} className="journal-line">
            <span>{accounts.find((a) => a.code === line.accountCode)?.name}</span>
            <button
              type="button"
              className="journal-button"
              aria-label={'Editar importe ' + line.accountCode}
              onClick={() => edit(line)}
            >
              {formatBs(asAmount(line.amount))}
            </button>
            <button
              type="button"
              className="journal-button"
              aria-label={'Quitar ' + line.accountCode}
              onClick={() => remove(line.accountCode)}
            >
              ×
            </button>
          </div>
        ))}
      <button type="button" className="journal-drop" disabled={!selected} onClick={() => add(side)}>
        {selected ? 'Poner ' + selected + ' en ' + sideNames[side] : 'Suelta una cuenta aquí'}
      </button>
    </section>
  );
}

export function AccountBoard({
  accounts,
  lines,
  edit,
  remove,
}: {
  accounts: JournalAccount[];
  lines: DraftLine[];
  edit: (line: DraftLine) => void;
  remove: (code: string) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 7 } }),
  );
  function place(code: string, side: Side) {
    setSelected(null);
    edit({
      accountCode: code,
      side,
      amount: lines.find((l) => l.accountCode === code)?.amount ?? '',
    });
  }
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      accessibility={{
        screenReaderInstructions: {
          draggable: 'Selecciona una ficha y después el botón Debe o Haber.',
        },
        announcements: {
          onDragStart: () => 'Ficha levantada.',
          onDragOver: ({ over }) => (over ? 'Sobre ' + sideNames[over.id as Side] : undefined),
          onDragEnd: () => 'Arrastre terminado.',
          onDragCancel: () => 'Arrastre cancelado.',
        },
      }}
      onDragStart={(e) => setDragging(String(e.active.id))}
      onDragCancel={() => setDragging(null)}
      onDragEnd={({ active, over }) => {
        setDragging(null);
        if (over?.id === 'debit' || over?.id === 'credit') place(String(active.id), over.id);
      }}
    >
      <h2>Banco de cuentas</h2>
      <p className="text-sm text-muted">Arrastra una ficha o tócala y elige Debe o Haber.</p>
      <div className="journal-bank" role="group" aria-label="Banco de cuentas">
        {accounts.map((a) => (
          <AccountChip
            key={a.code}
            account={a}
            active={selected === a.code}
            select={() => setSelected(selected === a.code ? null : a.code)}
          />
        ))}
      </div>
      <div className="journal-sides">
        {(['debit', 'credit'] as const).map((side) => (
          <Destination
            key={side}
            side={side}
            selected={selected}
            lines={lines}
            accounts={accounts}
            add={(s) => selected && place(selected, s)}
            edit={edit}
            remove={remove}
          />
        ))}
      </div>
      <DragOverlay>
        {dragging && (
          <span className="journal-chip overlay">
            {accounts.find((a) => a.code === dragging)?.name}
          </span>
        )}
      </DragOverlay>
    </DndContext>
  );
}
