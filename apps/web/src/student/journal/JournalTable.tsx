import { formatBs, type JournalRow } from '@contikids/shared';

export function JournalTable({ entries }: { entries: JournalRow[] }) {
  return (
    <section className="card-game journal-table">
      <h2>Tu Libro Diario</h2>
      {!entries.length ? (
        <p>Aquí aparecerá tu primer asiento cuando lo registres.</p>
      ) : (
        <table>
          <caption className="sr-only">Asientos registrados en este escenario</caption>
          <thead>
            <tr>
              {['N.º', 'Día', 'Cuenta', 'Debe', 'Haber', 'Glosa'].map((h) => (
                <th key={h} scope="col">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          {entries.map((e) => (
            <tbody key={e.exerciseId}>
              {e.lines.map((l, i) => (
                <tr key={i}>
                  <td data-label="N.º">{e.number}</td>
                  <td data-label="Día">{e.dayLabel}</td>
                  <td data-label="Cuenta">
                    {l.account.code} · {l.account.name}
                  </td>
                  <td data-label="Debe">{l.debit ? formatBs(l.debit) : '—'}</td>
                  <td data-label="Haber">{l.credit ? formatBs(l.credit) : '—'}</td>
                  <td data-label="Glosa">{e.statement}</td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      )}
    </section>
  );
}
