import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import confetti from 'canvas-confetti';
import {
  formatBs,
  trialDetail,
  trialResult,
  trialColumns,
  trialLabels,
  totalKeys,
  sumTrialRows,
  type TrialDetail,
  type TrialSubmission,
} from '@contikids/shared';
import { BackLink, Waddles } from '../../components/ui';
import { api, ApiError } from '../../lib/api';
import { studentKey } from '../../lib/queries';
import { QueryError } from '../QueryState';
import { AmountPad } from './AmountPad';
import { asAmount } from './amount';
import './journal.css';
import './trial-balance.css';

function Scale({ title, left, right }: { title: string; left: number; right: number }) {
  const tilt = Math.sign(right - left);
  return (
    <div className="trial-scale">
      <strong>
        {title} ·{' '}
        {tilt === 0 ? 'Iguales' : tilt > 0 ? 'Pesa más la derecha' : 'Pesa más la izquierda'}
      </strong>
      <div>
        <span>{formatBs(left)}</span>
        <svg viewBox="0 0 120 62" aria-hidden="true">
          <path fill="var(--color-teal-shadow)" d="M56 20h8l4 34h17v6H35v-6h17Z" />
          <g style={{ transform: 'rotate(' + tilt * 11 + 'deg)' }}>
            <path d="M21 19H99" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
            {[21, 99].map((x) => (
              <g key={x} transform={'rotate(' + -tilt * 11 + ' ' + x + ' 19)'}>
                <path
                  d={'M' + (x - 16) + ' 40l16 -21 16 21'}
                  stroke="currentColor"
                  strokeWidth="2"
                  fill="none"
                />
                <path
                  d={'M' + (x - 18) + ' 39h36q-3 12 -18 12t-18 -12'}
                  fill="var(--color-yellow)"
                  stroke="currentColor"
                  strokeWidth="2"
                />
              </g>
            ))}
          </g>
          <circle
            cx="60"
            cy="19"
            r="7"
            fill="var(--color-sky-a)"
            stroke="currentColor"
            strokeWidth="3"
          />
        </svg>
        <span>{formatBs(right)}</span>
      </div>
    </div>
  );
}

function Challenge({ data, path }: { data: TrialDetail; path: string }) {
  const cache = useQueryClient();
  const [values, setValues] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<{ accountCode: string; label: string }>();
  const cells: TrialSubmission['cells'] = [];
  const rows = data.rows.map((row) => {
    const filled = { ...row };
    for (const column of trialColumns) {
      const value = values[row.accountCode];
      if (row[column] === null && value) {
        filled[column] = asAmount(value);
        cells.push({ accountCode: row.accountCode, column, amount: asAmount(value) });
      }
    }
    return filled;
  });
  const totals = sumTrialRows(rows);
  const check = useMutation({
    mutationFn: async () =>
      trialResult.parse(await api(path + '/complete', { method: 'POST', body: { cells, totals } })),
    onSuccess: (result) => {
      if (result.correct) {
        void cache.invalidateQueries({ queryKey: studentKey });
        if (result.xpAwarded)
          void confetti({
            particleCount: 95,
            spread: 85,
            disableForReducedMotion: true,
            colors: ['#6fcfd4', '#7ed957', '#ecc911', '#ff5757'],
          });
        window.scrollTo(0, 0);
      } else
        requestAnimationFrame(() =>
          document.querySelector<HTMLElement>('.trial [aria-invalid=true]')?.focus(),
        );
    },
  });
  const success = check.data?.correct ? check.data : null;
  const summary = success?.summary ?? data.summary;
  const issues = check.data?.correct === false ? check.data.issues : [];
  const ready = cells.length === 3;
  return (
    <section className="trial">
      <header>
        <p>Balance de Comprobación · Mi puesto de limonada</p>
        <h1>¿Cuadra la balanza?</h1>
      </header>
      {summary ? (
        <div className="card-game trial-win" role="status">
          <Waddles>
            ¡Cerraste la semana! Diario → Mayor → Balance.{' '}
            {success?.xpAwarded ? '+' + success.xpAwarded + ' XP' : 'Tus XP ya están guardados.'}
          </Waddles>
          <h2>Ganancia semanal · {formatBs(summary.profit)}</h2>
          <p>
            Ventas {formatBs(summary.sales)} − Gastos {formatBs(summary.expenses)}
          </p>
        </div>
      ) : (
        <Waddles>
          {issues[0]?.message ??
            'Toca las tres casillas con lápiz. Usa las sumas del Mayor para encontrar los números que faltan.'}
        </Waddles>
      )}
      <table className="trial-table">
        <caption className="sr-only">Balance de Comprobación en bolívares</caption>
        <thead>
          <tr>
            <th scope="col">Cuenta</th>
            {trialColumns.map((c) => (
              <th key={c} scope="col">
                {trialLabels[c]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const { accountCode } = row;
            const name = row.name.split(' (')[0];
            return (
              <tr key={accountCode}>
                <th scope="row">
                  {accountCode} · {name}
                  {row.debitBalance === 0 && row.creditBalance === 0 && <small>Sin saldo</small>}
                </th>
                {trialColumns.map((column) => {
                  const label = name + ' · ' + trialLabels[column];
                  const issue = issues.find(
                    (e) => e.accountCode === accountCode && e.column === column,
                  );
                  const amount = row[column];
                  return (
                    <td key={column}>
                      <span className="trial-label">{trialLabels[column]}</span>
                      {!summary && data.rows[i]![column] === null ? (
                        <>
                          <button
                            disabled={check.isPending}
                            aria-invalid={!!issue}
                            aria-label={
                              label + ' · ' + (amount === null ? 'Completar' : formatBs(amount))
                            }
                            onClick={() => setEditing({ accountCode, label })}
                          >
                            ✎ {amount === null ? 'Completar' : formatBs(amount)}
                          </button>
                          {issue && <small role="alert">{issue.message}</small>}
                        </>
                      ) : (
                        formatBs(amount ?? 0)
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{summary || ready ? 'Totales' : 'Totales parciales'}</th>
            {trialColumns.map((column) => (
              <td
                key={column}
                className={
                  issues.some((e) => !e.accountCode && e.column === column) ? 'trial-error' : ''
                }
              >
                <span className="trial-label">{trialLabels[column]}</span>
                {formatBs(totals[totalKeys[column]])}
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
      <div className="trial-scales card-game" role="status">
        <Scale title="Sumas" left={totals.totalSumDebit} right={totals.totalSumCredit} />
        <Scale title="Saldos" left={totals.totalDebitBalance} right={totals.totalCreditBalance} />
      </div>
      {check.isError && (
        <Waddles>
          No pude revisar el Balance. Guardé tus respuestas en esta pantalla. Inténtalo otra vez.
        </Waddles>
      )}
      {summary ? (
        <Link className="btn-game" to="/mapa">
          Volver al mapa
        </Link>
      ) : (
        <button
          className="btn-game"
          disabled={!ready || check.isPending}
          onClick={() => check.mutate()}
        >
          {check.isPending
            ? 'Revisando…'
            : ready
              ? 'Comprobar el Balance'
              : 'Casillas completas · ' + cells.length + ' de 3'}
        </button>
      )}
      {editing && (
        <AmountPad
          label={editing.label}
          initial={values[editing.accountCode] ?? ''}
          close={() => setEditing(undefined)}
          save={(value) => {
            setValues({ ...values, [editing.accountCode]: value });
            check.reset();
            setEditing(undefined);
          }}
        />
      )}
    </section>
  );
}

export default function TrialBalancePage() {
  const { id } = useParams();
  const path = '/me/scenarios/' + encodeURIComponent(id ?? '') + '/trial-balance';
  const q = useQuery({
    queryKey: [...studentKey, 'trial-balance', id],
    queryFn: async () => trialDetail.parse(await api(path)),
    retry: (count, e) => !(e instanceof ApiError && e.status === 403) && count < 1,
  });
  const back = '/mayor/' + id;
  if (q.error instanceof ApiError && q.error.status === 403)
    return q.error.body?.code === 'LEDGER_REQUIRED' ? (
      <>
        <Waddles>
          ¡Ya casi llegas! Completa las cajas T del Libro Mayor para abrir el Balance.
        </Waddles>
        <Link className="btn-game" to={back}>
          Ir al Libro Mayor
        </Link>
      </>
    ) : (
      <>
        <Waddles>Este escenario todavía está cerrado.</Waddles>
        <BackLink to="/mapa">Volver al mapa</BackLink>
      </>
    );
  return (
    <>
      <BackLink to={back}>Volver al Mayor</BackLink>
      {q.isPending ? (
        <Waddles>Preparando la balanza…</Waddles>
      ) : q.isError ? (
        <QueryError onRetry={() => void q.refetch()} />
      ) : !q.data.rows.length ? (
        <Waddles>Aún no hay cuentas para comparar.</Waddles>
      ) : (
        <Challenge key={id} path={path} data={q.data} />
      )}
    </>
  );
}
