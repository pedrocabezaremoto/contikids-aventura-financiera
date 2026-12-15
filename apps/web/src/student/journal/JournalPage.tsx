import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import confetti from 'canvas-confetti';
import {
  formatBs,
  type JournalDetail,
  type JournalExercise,
  type JournalReview,
  type JournalRow,
} from '@contikids/shared';
import { BackLink, Waddles } from '../../components/ui';
import { api, ApiError } from '../../lib/api';
import { studentKey } from '../../lib/queries';
import { QueryError } from '../QueryState';
import { AccountBoard } from './AccountBoard';
import { sideNames, type DraftLine } from './draft';
import { AmountPad } from './AmountPad';
import { asAmount } from './amount';
import { JournalTable } from './JournalTable';
import './journal.css';

function Editor({
  scenario,
  exercise,
  change,
}: {
  scenario: JournalDetail;
  exercise: JournalExercise;
  change: (id: number) => void;
}) {
  const [hint, setHint] = useState(false);
  const [lines, setLines] = useState<DraftLine[]>([]);
  const [editing, setEditing] = useState<DraftLine | null>(null);
  const cache = useQueryClient();
  const review = useMutation({
    mutationFn: () =>
      api<JournalReview>('/exercises/' + exercise.id + '/journal-attempts', {
        method: 'POST',
        body: {
          lines: lines.map((l) => ({ accountCode: l.accountCode, [l.side]: asAmount(l.amount) })),
        },
      }),
    onSuccess: async (result) => {
      if (!result.correct) return;
      if (result.xpAwarded)
        void confetti({
          particleCount: 50,
          spread: 70,
          colors: ['#6fcfd4', '#7ed957', '#ecc911', '#ff5757'],
          disableForReducedMotion: true,
        });
      await cache.invalidateQueries({ queryKey: studentKey });
    },
  });
  const result = review.data;
  const total = (side: DraftLine['side']) =>
    lines
      .filter((l) => l.side === side)
      .reduce((n, l) => n + Math.round(asAmount(l.amount) * 100), 0) / 100;
  const debit = total('debit'),
    credit = total('credit');
  const next = scenario.exercises.find((ex) => !ex.registered && ex.id !== exercise.id);
  function save(value: string) {
    if (!editing) return;
    const updated = { ...editing, amount: value };
    setLines((current) =>
      current.some((l) => l.accountCode === updated.accountCode)
        ? current.map((l) => (l.accountCode === updated.accountCode ? updated : l))
        : [...current, updated],
    );
    review.reset();
    setEditing(null);
  }
  return (
    <div className="journal-workspace">
      <section className="card-game journal-operation">
        <span className="journal-day">
          {exercise.dayLabel} · {scenario.exercises.length} operaciones
        </span>
        <div aria-hidden="true" className="journal-illustration" />
        <h2>Registra la operación</h2>
        <p>{exercise.statement}</p>
        <button
          type="button"
          className="journal-button"
          aria-expanded={hint}
          onClick={() => setHint(!hint)}
        >
          {hint ? 'Ocultar pista' : 'Pista de Waddles'}
        </button>
        {hint && <Waddles>{exercise.hint}</Waddles>}
      </section>
      <section className="card-game journal-editor">
        {result?.correct || exercise.registered ? (
          <>
            <Waddles>
              {result?.correct && result.xpAwarded
                ? '¡Asiento registrado! +' + result.xpAwarded + ' XP.'
                : '¡Tu asiento está guardado en el Diario!'}
            </Waddles>
            {next ? (
              <button
                className="btn-game"
                onClick={() => {
                  change(next.id);
                  window.scrollTo(0, 0);
                }}
              >
                Siguiente operación
              </button>
            ) : (
              <>
                <p>¡Registraste todas las operaciones!</p>
                <Link className="btn-game" to={'/mayor/' + scenario.id}>
                  Libro Mayor · Las cajas T
                </Link>
              </>
            )}
          </>
        ) : (
          <>
            <fieldset disabled={review.isPending} className="min-w-0">
              <AccountBoard
                accounts={scenario.accounts}
                lines={lines}
                edit={setEditing}
                remove={(code) => {
                  setLines(lines.filter((l) => l.accountCode !== code));
                  review.reset();
                }}
              />
            </fieldset>
            <div className="journal-balance" role="status" aria-label="Balanza en vivo">
              <span>
                Debe <strong>{formatBs(debit)}</strong>
              </span>
              <span
                className="journal-scale"
                aria-label={debit === credit ? 'Nivelada' : 'Inclinada'}
              >
                <i
                  style={{
                    transform:
                      'rotate(' + (debit === credit ? 0 : debit > credit ? -10 : 10) + 'deg)',
                  }}
                />
                ▲
              </span>
              <span>
                Haber <strong>{formatBs(credit)}</strong>
              </span>
            </div>
            {result && !result.correct && <Waddles mood="oops">{result.message}</Waddles>}
            {review.isError && (
              <Waddles mood="oops">
                {review.error instanceof ApiError && review.error.status === 403
                  ? 'Este escenario está cerrado.'
                  : 'No pude revisar el asiento. Conservas tus fichas para volver a intentarlo.'}
              </Waddles>
            )}
            <button
              type="button"
              className="btn-game"
              disabled={review.isPending}
              onClick={() => review.mutate()}
            >
              {review.isPending ? 'Revisando…' : 'Revisar asiento'}
            </button>
          </>
        )}
      </section>
      {editing && (
        <AmountPad
          label={
            sideNames[editing.side] +
            ' · ' +
            scenario.accounts.find((a) => a.code === editing.accountCode)?.name
          }
          initial={editing.amount}
          save={save}
          close={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function Journal({ scenario, entries }: { scenario: JournalDetail; entries: JournalRow[] }) {
  const [id, change] = useState(
    () => scenario.exercises.find((e) => !e.registered)?.id ?? scenario.exercises[0]?.id,
  );
  const exercise = scenario.exercises.find((ex) => ex.id === id);
  return (
    <div className="journal-page">
      <BackLink to="/mapa">Mapa</BackLink>
      <header>
        <p>Libro Diario</p>
        <h1>{scenario.title}</h1>
      </header>
      <details className="journal-example card-game">
        <summary>Ver ejemplo</summary>
        <Waddles>Imagina que vendes una pulsera por {formatBs(15)} en efectivo.</Waddles>
        <ol>
          <li>
            <strong>1. ¿Qué recibes?</strong> Dinero. Lo guardas en Caja. Anota {formatBs(15)} en el
            Debe de Caja.
          </li>
          <li>
            <strong>2. ¿De dónde viene?</strong> De vender la pulsera. Anota {formatBs(15)} en el
            Haber de Ventas.
          </li>
          <li>
            <strong>3. Compara los lados.</strong> {formatBs(15)} en el Debe y {formatBs(15)} en el
            Haber. ¡La balanza queda nivelada!
          </li>
        </ol>
        <p>Es solo un ejemplo. Tu Diario sigue igual.</p>
      </details>
      {exercise && scenario.accounts.length ? (
        <Editor key={exercise.id} scenario={scenario} exercise={exercise} change={change} />
      ) : (
        <Waddles>Las operaciones y las cuentas de este escenario están en preparación.</Waddles>
      )}
      <JournalTable entries={entries} />
    </div>
  );
}

export function JournalPage() {
  const { id } = useParams();
  const query = useQuery({
    queryKey: [...studentKey, 'journal', id],
    retry: (count, e) => !(e instanceof ApiError && e.status === 403) && count < 1,
    queryFn: () =>
      Promise.all([
        api<JournalDetail>('/scenarios/' + encodeURIComponent(id ?? '')),
        api<JournalRow[]>('/me/scenarios/' + encodeURIComponent(id ?? '') + '/journal'),
      ]),
  });
  if (query.isPending) return <Waddles>Cargando tu Libro Diario…</Waddles>;
  if (query.isError)
    return query.error instanceof ApiError && query.error.status === 403 ? (
      <>
        <BackLink to="/mapa">Mapa</BackLink>
        <Waddles>Este escenario todavía está cerrado.</Waddles>
      </>
    ) : (
      <QueryError onRetry={() => void query.refetch()} />
    );
  return <Journal key={id} scenario={query.data[0]} entries={query.data[1]} />;
}
