import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
import confetti from 'canvas-confetti';
import {
  formatBs,
  ledgerDetail,
  ledgerResult,
  type LedgerAccount,
  type LedgerMovement,
  type LedgerSubmission,
} from '@contikids/shared';
import { BackLink, Waddles } from '../../components/ui';
import { api, ApiError } from '../../lib/api';
import { studentKey } from '../../lib/queries';
import { QueryError } from '../QueryState';
import './ledger.css';

type Side = LedgerMovement['side'];
const sides = { DEBIT: 'Debe', CREDIT: 'Haber' };
const choices = [
  ['DEBIT', 'Saldo deudor'],
  ['CREDIT', 'Saldo acreedor'],
  [null, 'Sin saldo'],
] as const;
const title = (a: LedgerAccount) => a.accountCode + ' ' + a.name.split(' (')[0];

function Row({
  line,
  name,
  active,
  select,
}: {
  line: LedgerMovement;
  name: string;
  active: boolean;
  select: () => void;
}) {
  const { setNodeRef, listeners } = useDraggable({ id: line.lineId });
  return (
    <button
      className="ledger-row"
      ref={setNodeRef}
      {...listeners}
      aria-pressed={active}
      onClick={select}
    >
      <span>
        #{line.number} · {line.dayLabel} · {sides[line.side]}
      </span>
      <strong>
        {name} · {formatBs(line.amount)}
      </strong>
    </button>
  );
}

function Column({
  account,
  side,
  lines,
  place,
  disabled,
}: {
  account: LedgerAccount;
  side: Side;
  lines: LedgerMovement[];
  place: () => void;
  disabled: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({
    disabled,
    id: account.accountCode + ':' + side,
    data: { account, side },
  });
  const items = lines.filter((m) => m.side === side);
  const total = items.reduce((sum, m) => sum + Math.round(m.amount * 100), 0) / 100;
  return (
    <button
      ref={setNodeRef}
      className={'ledger-column' + (isOver ? ' over' : '')}
      aria-label={title(account) + ' · ' + sides[side]}
      disabled={disabled}
      onClick={place}
    >
      <strong>{sides[side]}</strong>
      {items.map((m) => (
        <span key={m.lineId}>
          #{m.number} · {formatBs(m.amount)}
        </span>
      ))}
      {!items.length && <span>+ Aquí</span>}
      <strong>{formatBs(total)}</strong>
    </button>
  );
}

function Board({
  accounts,
  path,
  completed,
}: {
  accounts: LedgerAccount[];
  path: string;
  completed: boolean;
}) {
  const { id } = useParams();
  const cache = useQueryClient();
  const [focus, setFocus] = useState(accounts[0]!.accountCode);
  const [selected, select] = useState<number>();
  const [drag, setDrag] = useState<LedgerMovement>();
  const [placed, setPlaced] = useState<LedgerSubmission['movements']>([]);
  const [answers, setAnswers] = useState<LedgerSubmission['balances']>([]);
  const feedback = useRef<HTMLDivElement>(null);
  const [hint, say] = useState(
    'Toca un renglón y luego su lado en la cuenta T. También puedes arrastrarlo.',
  );
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 7 } }),
  );
  const review = useMutation({
    mutationFn: async () =>
      ledgerResult.parse(
        await api(path + '/complete', {
          method: 'POST',
          body: { movements: placed, balances: answers },
        }),
      ),
    onSuccess: (r) => {
      if (!r.correct) return;
      void confetti({
        particleCount: 80,
        spread: 80,
        disableForReducedMotion: true,
        colors: ['#6fcfd4', '#7ed957', '#ecc911', '#ff5757'],
      });
      void cache.invalidateQueries({ queryKey: studentKey });
      window.scrollTo(0, 0);
    },
  });
  const all = accounts
    .flatMap((a) => a.movements)
    .sort((a, b) => a.number - b.number || a.lineId - b.lineId);
  const pending = all.filter((m) => !placed.some((p) => p.lineId === m.lineId));
  const [cursor, setCursor] = useState(0);
  const index = Math.min(cursor, Math.max(0, pending.length - 1));
  const done = completed || review.data?.correct;
  function guide(message: string) {
    say(message);
    requestAnimationFrame(() => {
      const box = feedback.current;
      if (box && box.getBoundingClientRect().top < 80) box.scrollIntoView({ block: 'start' });
    });
  }
  function place(lineId: number | undefined, a: LedgerAccount, side: Side) {
    const m = pending.find((m) => m.lineId === lineId);
    if (!m) return guide('Elige primero un renglón del Diario.');
    select(m.lineId);
    if (m.accountCode !== a.accountCode)
      return guide(
        'Mira el número de la cuenta en el renglón. Busca ese mismo número en las cajas T.',
      );
    if (m.side !== side)
      return guide(
        '¡Ya encontraste la cuenta! Revisa el lado del Diario. Debe va a la izquierda y Haber a la derecha.',
      );
    setPlaced((prev) => [...prev, { lineId: m.lineId, accountCode: a.accountCode, side }]);
    select(undefined);
    setFocus(a.accountCode);
    say(
      a.movements.every((l) => l.lineId === m.lineId || placed.some((p) => p.lineId === l.lineId))
        ? '¡Cuenta llena! Compara las sumas y elige su saldo.'
        : '¡Bien! El renglón ya está en su cuenta.',
    );
  }
  function answer(a: LedgerAccount, balanceSide: Side | null) {
    if (balanceSide !== a.balanceSide)
      return guide(
        'Compara las sumas. Si gana el Debe, es deudor. Si gana el Haber, acreedor. Si empatan, queda en cero.',
      );
    if (answers.length + 1 === accounts.length) window.scrollTo(0, 0);
    setAnswers((prev) => [...prev, { accountCode: a.accountCode, balanceSide }]);
    say('¡Lo tienes! La diferencia es ' + formatBs(a.balance) + '.');
  }
  const ready = answers.length === accounts.length;
  return (
    <div className="ledger">
      <header>
        <h1>Las cajas T</h1>
        <p>
          Libro Mayor · {done ? all.length : placed.length} de {all.length} renglones
        </p>
      </header>
      {done ? (
        <div className="card-game">
          <Waddles>
            ¡Completaste el Libro Mayor!{' '}
            {review.data?.correct && review.data.xpAwarded > 0
              ? '+' + review.data.xpAwarded + ' XP'
              : 'Tus XP ya están guardados.'}
          </Waddles>
          <Link className="btn-game mt-3" to={'/balance/' + id}>
            Balance de Comprobación
          </Link>
        </div>
      ) : (
        <div ref={feedback} className="ledger-guide">
          <Waddles>{hint}</Waddles>
        </div>
      )}
      {!done && ready && (
        <button className="finish" disabled={review.isPending} onClick={() => review.mutate()}>
          {review.isPending ? 'Revisando…' : 'Comprobar el Mayor'}
        </button>
      )}
      {review.isError && (
        <Waddles>No pude revisar el Mayor. Conservas tus respuestas. Inténtalo otra vez.</Waddles>
      )}
      {review.data?.correct === false && <Waddles>{review.data.message}</Waddles>}
      <DndContext
        sensors={sensors}
        collisionDetection={pointerWithin}
        accessibility={{
          screenReaderInstructions: {
            draggable: 'Toca el movimiento y luego el Debe o el Haber de una cuenta.',
          },
          announcements: {
            onDragStart: () => 'Movimiento elegido.',
            onDragOver: ({ over }) =>
              over
                ? over.data.current?.account.name + ' ' + sides[over.data.current?.side as Side]
                : undefined,
            onDragEnd: () => 'Movimiento soltado.',
            onDragCancel: () => 'Arrastre cancelado.',
          },
        }}
        onDragStart={({ active }) => setDrag(pending.find((m) => m.lineId === active.id))}
        onDragCancel={() => setDrag(undefined)}
        onDragEnd={({ active, over }) => {
          setDrag(undefined);
          if (over?.data.current)
            place(Number(active.id), over.data.current.account, over.data.current.side);
        }}
      >
        <div className="ledger-work">
          <section className="ledger-source card-game">
            <h2>Libro Diario</h2>
            {pending.length && !done ? (
              <div className="ledger-list">
                <button
                  className="mobile-only"
                  aria-label="Renglón anterior"
                  disabled={!index}
                  onClick={() => {
                    setCursor(index - 1);
                    select(undefined);
                  }}
                >
                  ‹
                </button>
                {pending.map((m, i) => (
                  <div className={index === i ? '' : 'desktop-only'} key={m.lineId}>
                    <Row
                      line={m}
                      name={title(accounts.find((a) => a.accountCode === m.accountCode)!)}
                      active={selected === m.lineId}
                      select={() => {
                        select(m.lineId);
                        setCursor(i);
                        say(
                          'Busca la cuenta ' + m.accountCode + ' y toca el mismo lado del Diario.',
                        );
                      }}
                    />
                  </div>
                ))}
                <button
                  className="mobile-only"
                  aria-label="Renglón siguiente"
                  disabled={index === pending.length - 1}
                  onClick={() => {
                    setCursor(index + 1);
                    select(undefined);
                  }}
                >
                  ›
                </button>
              </div>
            ) : (
              <p>
                {done
                  ? '¡Todos los renglones están en su caja!'
                  : ready
                    ? '¡Listo para comprobar!'
                    : 'Elige el saldo de cada cuenta.'}
              </p>
            )}
          </section>
          <div>
            <label className="mobile-only">
              Cuenta T
              <select value={focus} onChange={(e) => setFocus(e.target.value)}>
                {accounts.map((a) => (
                  <option key={a.accountCode} value={a.accountCode}>
                    {title(a)}
                    {done || answers.some((b) => b.accountCode === a.accountCode) ? ' ✓' : ''}
                  </option>
                ))}
              </select>
            </label>
            <div className="ledger-grid">
              {accounts.map((a) => {
                const lines = a.movements.filter(
                  (m) => done || placed.some((p) => p.lineId === m.lineId),
                );
                const solved = done || answers.some((b) => b.accountCode === a.accountCode);
                return (
                  <section
                    key={a.accountCode}
                    className={
                      'card-game ledger-t ' + (focus === a.accountCode ? '' : 'desktop-only')
                    }
                    data-code={a.accountCode}
                  >
                    <h2>{title(a)}</h2>
                    <div className="ledger-sides">
                      {(['DEBIT', 'CREDIT'] as const).map((side) => (
                        <Column
                          key={side}
                          disabled={!!done || !pending.length}
                          account={a}
                          side={side}
                          lines={lines}
                          place={() => place(selected, a, side)}
                        />
                      ))}
                    </div>
                    {lines.length === a.movements.length &&
                      (solved ? (
                        <p className="solved">
                          ✓ {choices.find(([s]) => s === a.balanceSide)?.[1]} ·{' '}
                          {formatBs(a.balance)}
                        </p>
                      ) : (
                        <div className="balances">
                          <p>Diferencia · {formatBs(a.balance)}</p>
                          {choices.map(([s, label]) => (
                            <button key={label} onClick={() => answer(a, s)}>
                              {label}
                            </button>
                          ))}
                        </div>
                      ))}
                  </section>
                );
              })}
            </div>
          </div>
        </div>
        <DragOverlay>
          {drag && (
            <div className="ledger-row">
              {drag.accountCode} · {sides[drag.side]} · {formatBs(drag.amount)}
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}

export default function LedgerPage() {
  const { id } = useParams();
  const path = '/me/scenarios/' + encodeURIComponent(id ?? '') + '/ledger';
  const q = useQuery({
    queryKey: [...studentKey, 'ledger', id],
    queryFn: async () => ledgerDetail.parse(await api(path)),
    retry: (count, e) => !(e instanceof ApiError && e.status === 403) && count < 1,
  });
  return (
    <>
      <BackLink to={'/diario/' + id}>Volver al Diario</BackLink>
      {q.isPending ? (
        <Waddles>Cargando las cajas T…</Waddles>
      ) : q.isError ? (
        q.error instanceof ApiError && q.error.status === 403 ? (
          <Waddles>Este escenario todavía está cerrado.</Waddles>
        ) : (
          <QueryError onRetry={() => void q.refetch()} />
        )
      ) : !q.data.ready || !q.data.accounts.length ? (
        <Waddles>Completa los seis días del Diario para abrir las cajas T.</Waddles>
      ) : (
        <Board key={id} path={path} accounts={q.data.accounts} completed={q.data.completed} />
      )}
    </>
  );
}
