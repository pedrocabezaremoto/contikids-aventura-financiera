import type { CatalogBadge, ModuleDetail, ProgressStatus, SubmoduleType } from '@contikids/shared';
import { GAME_RULES } from '@contikids/shared';
import { useNavigate } from 'react-router';
import { useAuth } from '../auth/auth-context';
import { Avatar, Waddles } from '../components/ui';
import { useProfile, useRewards } from '../lib/queries';
import { CheckIcon, CoinIcon, LockIcon, TrophyIcon, XpIcon } from './icons';
import { Medal } from './Medal';
import { QueryError } from './QueryState';

const activityNames: Record<SubmoduleType, string> = {
  LESSON: 'Lección',
  QUIZ: 'Quiz',
  EXAM: 'Prueba',
};
const statusNames: Record<ProgressStatus, string> = {
  COMPLETED: 'Completado',
  IN_PROGRESS: 'Abierto',
  LOCKED: 'Bloqueado',
};
const dateFormat = new Intl.DateTimeFormat('es-VE', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

function Balance({ coins, xp, badges }: { coins: number; xp: number; badges?: number }) {
  return (
    <dl className="card-game flex flex-wrap justify-around gap-3 text-center">
      {[
        { label: 'Monedas Waddles', value: coins, icon: <CoinIcon /> },
        { label: 'XP', value: xp, icon: <XpIcon /> },
        ...(badges === undefined
          ? []
          : [{ label: 'Medallas', value: badges, icon: <TrophyIcon /> }]),
      ].map(({ label, value, icon }) => (
        <div key={label} className="flex flex-col-reverse items-center">
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="flex items-center gap-1 font-display text-xl font-extrabold tabular-nums">
            {icon}
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function BadgeCard({ badge }: { badge: CatalogBadge }) {
  const earned = badge.earnedAt !== null;
  return (
    <li
      className={`card-game flex items-center gap-3 border-2 lg:flex-col lg:text-center ${earned ? 'border-gold' : 'border-sky-b'}`}
    >
      <div className={earned ? '' : 'grayscale'}>
        <Medal
          color={badge.moduleColor ?? 'var(--color-teal)'}
          imagePath={badge.imagePath}
          size={64}
        />
      </div>
      <div className="min-w-0">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${earned ? 'bg-yellow text-ink' : 'bg-sky-b text-muted'}`}
        >
          {earned ? <CheckIcon width={15} height={15} /> : <LockIcon width={15} height={15} />}
          {earned ? 'Ganada' : 'Bloqueada'}
          {badge.moduleCode && ` · ${badge.moduleCode}`}
        </span>
        <h3 className="my-1 leading-tight">{badge.name}</h3>
        <p className="text-sm text-muted">
          {badge.earnedAt ? (
            <time dateTime={badge.earnedAt}>{dateFormat.format(new Date(badge.earnedAt))}</time>
          ) : badge.moduleCode ? (
            `Aprueba la prueba de ${badge.moduleCode}.`
          ) : (
            'Tu profe te indicará cómo conseguirla.'
          )}
        </p>
      </div>
    </li>
  );
}

function rewardName(key: string) {
  const [activity, module] = key.split(':');
  if (activity === 'JOURNAL') return 'Asiento del Libro Diario';
  return activity && Object.hasOwn(activityNames, activity) && module
    ? `${activityNames[activity as SubmoduleType]} de ${module}`
    : 'Premio de la aventura';
}

export function RewardsPage() {
  const rewards = useRewards();
  if (rewards.isPending) return <Waddles>Cargando tus recompensas…</Waddles>;
  if (rewards.isError) return <QueryError onRetry={() => void rewards.refetch()} />;
  const { coins, xp, badges, stars, recent } = rewards.data;
  const earned = badges.filter((badge) => badge.earnedAt).length;
  return (
    <>
      <h1 className="text-2xl">Tus recompensas</h1>
      <Balance coins={coins} xp={xp} />
      <section>
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h2 className="text-xl">Mis medallas</h2>
          <span className="text-sm">
            {earned} de {badges.length}
          </span>
        </div>
        {!badges.length ? (
          <Waddles>Todavía no hay medallas en la vitrina.</Waddles>
        ) : (
          <ul className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            {badges.map((badge) => (
              <BadgeCard key={badge.id} badge={badge} />
            ))}
          </ul>
        )}
      </section>
      <section className="card-game">
        <h2 className="text-xl">Estrellas por módulo</h2>
        {stars.length ? (
          <table className="mt-3 w-full text-left text-sm">
            <caption className="mb-2 text-left text-muted">
              Tu mejor resultado en cada actividad.
            </caption>
            <thead>
              <tr>
                <th scope="col">Módulo</th>
                <th scope="col">Quiz</th>
                <th scope="col">Prueba</th>
              </tr>
            </thead>
            <tbody>
              {stars.map((s) => (
                <tr key={s.moduleCode} className="border-t border-sky-b">
                  <th scope="row" className="max-w-36 py-2 pr-2">
                    {s.moduleCode} · {s.title}
                  </th>
                  {[s.quiz, s.exam].map((value, i) => (
                    <td key={i} className="px-1 tabular-nums">
                      {value === null ? (
                        <span aria-label="Sin estrellas">—</span>
                      ) : (
                        `${value}/${GAME_RULES.stars.max}`
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="mt-2 text-muted">Todavía no hay módulos con estrellas.</p>
        )}
      </section>
      <section className="card-game">
        <h2 className="text-xl">Últimos premios</h2>
        {recent.length ? (
          <ol className="mt-2 divide-y divide-sky-b">
            {recent.map((reward) => (
              <li
                key={reward.key}
                className="flex flex-wrap items-center justify-between gap-2 py-2"
              >
                <div>
                  <strong>{rewardName(reward.key)}</strong>
                  <time dateTime={reward.createdAt} className="block text-xs text-muted">
                    {dateFormat.format(new Date(reward.createdAt))}
                  </time>
                </div>
                <span className="text-sm">
                  +{reward.xp} XP · +{reward.coins} monedas
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-2 text-muted">Completa tu primera lección para ganar XP.</p>
        )}
      </section>
    </>
  );
}

function ModuleProgressCard({ detail: { module, submodules } }: { detail: ModuleDetail }) {
  return (
    <li className="card-game">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="leading-tight">
          {module.code} · {module.title}
        </h3>
        <strong className="shrink-0 text-sm">{module.percent} %</strong>
      </div>
      <progress
        aria-label={`Avance de ${module.code}`}
        value={module.percent}
        max={100}
        className="module-progress my-2 block h-2 w-full"
      />
      <p className="text-sm text-muted">{statusNames[module.status]}</p>
      {module.status !== 'LOCKED' && (
        <ul className="mt-2 border-t border-sky-b pt-2 text-sm">
          {submodules.map((s) => (
            <li key={s.type} className="flex flex-wrap justify-between gap-x-2 py-0.5">
              <span>{activityNames[s.type]}</span>
              <span>
                {s.refId === null ? 'Próximamente' : statusNames[s.status]}
                {s.bestStars !== null && ` · ${s.bestStars}/${GAME_RULES.stars.max} ★`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export function ProfilePage() {
  const profile = useProfile();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const data = profile.data;
  return (
    <>
      <h1 className="text-2xl">Mi perfil</h1>
      {profile.isPending ? (
        <Waddles>Cargando tu perfil…</Waddles>
      ) : profile.isError ? (
        <QueryError onRetry={() => void profile.refetch()} />
      ) : (
        data && (
          <>
            <section className="card-game flex items-center gap-4">
              <Avatar name={data.fullName} color={data.avatarColor} size={68} />
              <div className="min-w-0 wrap-anywhere">
                <h2 className="text-xl">{data.fullName}</h2>
                <p className="text-sm text-muted">
                  Grado {data.section.grade} · Sección {data.section.code}
                </p>
              </div>
            </section>
            <Balance coins={data.coins} xp={data.xp} badges={data.badges.length} />
            <section className="card-game">
              <h2 className="text-lg">Medallas ganadas</h2>
              {data.badges.length ? (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {data.badges.map((b) => (
                    <li key={b.id} className="rounded-full bg-yellow px-3 py-1 text-sm font-bold">
                      {b.name}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-sm text-muted">
                  Tu primera medalla te espera al aprobar la prueba de M1.
                </p>
              )}
            </section>
            <section>
              <h2 className="mb-3 text-xl">Mi progreso por módulo</h2>
              {data.modules.length ? (
                <ol className="grid gap-3">
                  {data.modules.map((m) => (
                    <ModuleProgressCard key={m.module.id} detail={m} />
                  ))}
                </ol>
              ) : (
                <Waddles>Todavía no hay módulos en tu mapa.</Waddles>
              )}
            </section>
          </>
        )
      )}
      <button
        type="button"
        className="btn-game btn-game--red w-full"
        onClick={() => void logout().then(() => navigate('/', { replace: true }))}
      >
        Salir
      </button>
    </>
  );
}
