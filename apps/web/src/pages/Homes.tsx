import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { TeacherDashboard, TeacherSection } from '@contikids/shared';
import { useAuth } from '../auth/auth-context';
import { api } from '../lib/api';
import { Icon, TeacherLayout } from '../teacher/TeacherLayout';

export function TeacherHome() {
  const { user } = useAuth();
  if (user?.role !== 'TEACHER') return null;
  return (
    <TeacherLayout>
      <h1 className="text-[clamp(1.4rem,3vw,2rem)]">¡Hola, {user.fullName.split(' ')[0]}!</h1>
      <Summary teacherId={user.id} />
    </TeacherLayout>
  );
}

function Summary({ teacherId }: { teacherId: number }) {
  const [selection, setSelection] = useState<number>();
  const sections = useQuery({
    queryKey: ['teacher', teacherId, 'sections'],
    queryFn: () => api<TeacherSection[]>('/teacher/sections'),
  });
  const sectionId = sections.data?.find((s) => s.id === selection)?.id ?? sections.data?.[0]?.id;
  const dashboard = useQuery({
    queryKey: ['teacher', teacherId, 'dashboard', sectionId],
    enabled: sectionId !== undefined,
    queryFn: () => api<TeacherDashboard>('/teacher/dashboard?sectionId=' + sectionId),
  });
  const failed = sections.isError ? sections : dashboard.isError ? dashboard : null;
  return (
    <>
      <div className="my-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl">Resumen</h2>
        {!!sections.data?.length && (
          <label className="flex w-full min-w-0 flex-col gap-1 text-sm font-bold sm:w-auto sm:max-w-full">
            Grado y sección
            <select
              className="min-h-12 w-full min-w-0 rounded-2xl border-2 border-teal bg-card px-3 text-base"
              value={sectionId}
              onChange={(event) => setSelection(Number(event.target.value))}
            >
              {sections.data.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.grade} · {s.code} · {s.schoolTerm}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {failed ? (
        <div className="card-game" role="alert">
          No pudimos cargar el resumen.
          <button
            className="btn-game btn-game--blue mt-3 block"
            onClick={() => void failed.refetch()}
          >
            Reintentar
          </button>
        </div>
      ) : sections.isPending || (sectionId && dashboard.isPending) ? (
        <p className="card-game" role="status">
          Cargando resumen…
        </p>
      ) : !sectionId ? (
        <p className="card-game" role="status">
          Aún no tienes secciones asignadas.
        </p>
      ) : (
        dashboard.data && <Indicators data={dashboard.data} />
      )}
    </>
  );
}

function duration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  if (minutes >= 60) return Math.floor(minutes / 60) + ' h ' + (minutes % 60) + ' min';
  if (!seconds) return '0 min';
  return [minutes && minutes + ' min', seconds % 60 && (seconds % 60) + ' s']
    .filter(Boolean)
    .join(' ');
}

function Indicators({ data }: { data: TeacherDashboard }) {
  const { totalStudents, groupProgressPercent, averageWeeklySeconds, hardestModule } = data;
  const cards = [
    ['people', 'Total Alumnos', totalStudents, 'Inscritos en la sección', 'bg-blue'],
    [
      'chart',
      'Progreso Grupal',
      groupProgressPercent + ' %',
      'Promedio de M1 a M5',
      'bg-teal-shadow',
    ],
    [
      'clock',
      'Tiempo Promedio',
      duration(averageWeeklySeconds),
      'Por alumno · últimos 7 días',
      'bg-purple',
    ],
    [
      'alert',
      'Módulo con mayor dificultad',
      hardestModule?.code ?? 'Por determinar',
      hardestModule?.title ?? 'Aún no hay un resultado concluyente.',
      'bg-ink',
    ],
  ] as const;
  return (
    <>
      {!totalStudents && (
        <p role="status" className="mb-4">
          Esta sección aún no tiene alumnos.
        </p>
      )}
      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([icon, title, value, detail, color]) => (
          <div
            key={icon}
            className="card-game grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1 lg:flex lg:flex-col lg:items-start lg:gap-3"
          >
            <dt className="contents font-bold lg:flex lg:min-h-24 lg:flex-col lg:gap-3">
              <span
                className={`row-span-3 grid size-11 place-items-center rounded-2xl text-white ${color}`}
              >
                <Icon name={icon} />
              </span>
              {title}
            </dt>
            <dd className="font-display text-xl font-extrabold lg:text-2xl">{value}</dd>
            <dd className="text-sm text-muted lg:mt-auto">{detail}</dd>
            {icon === 'chart' && (
              <dd className="col-start-2 w-full">
                <progress
                  className="module-progress block h-2 w-full"
                  aria-label={title}
                  value={groupProgressPercent}
                  max={100}
                />
              </dd>
            )}
          </div>
        ))}
      </dl>
    </>
  );
}
