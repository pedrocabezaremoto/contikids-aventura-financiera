import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../auth/auth-context';
import waddles from '../assets/waddles.png';

const paths = {
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  people:
    'M2 20v-2a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v2 M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0 M16 4a3 3 0 0 1 0 6 M18 14q4 1 4 6',
  chart: 'M4 20v-5 M10 20V9 M16 20V4 M22 20H2',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',
  download: 'M12 3v12m-5-5 5 5 5-5 M3 16v5h18v-5',
  alert: 'M12 3 1 21h22L12 3z M12 10v4m0 3v.2',
};
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      <path d={paths[name]} />
    </svg>
  );
}

const future = [
  ['people', 'Registrar Niños'],
  ['chart', 'Progreso de Módulos'],
  ['clock', 'Control de Tiempos'],
  ['download', 'Descargar Reportes'],
] as const;

export function TeacherLayout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="min-h-dvh bg-sky-b lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="flex flex-col bg-gradient-to-b from-teal to-teal-shadow p-3 text-white lg:p-4">
        <div className="flex items-center justify-between lg:flex-col lg:gap-2 lg:py-4">
          <div className="flex items-center gap-2 lg:flex-col lg:text-center">
            <img src={waddles} width="60" height="71" alt="" className="w-10 lg:w-16" />
            <div className="rounded-2xl bg-teal-shadow px-3 py-1">
              <strong className="font-display text-lg font-extrabold">
                Conti<span className="text-yellow">Kids</span>
              </strong>
              <p className="text-sm">Panel docente</p>
            </div>
          </div>
          <button
            className="min-h-12 rounded-xl bg-card px-3 font-bold text-ink lg:hidden"
            aria-controls="teacher-nav"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? 'Cerrar' : 'Menú'}
          </button>
        </div>
        <nav
          id="teacher-nav"
          aria-label="Panel docente"
          className={`mt-3 flex-1 flex-col gap-2 lg:flex ${open ? 'flex' : 'hidden'}`}
        >
          <a
            href="#resumen"
            aria-current="page"
            onClick={() => setOpen(false)}
            className="flex min-h-12 items-center gap-3 rounded-2xl bg-card px-3 font-bold text-teal-shadow"
          >
            <Icon name="grid" />
            Resumen
          </a>
          {future.map(([icon, label]) => (
            <button
              key={icon}
              disabled
              className="flex items-center gap-3 rounded-2xl bg-teal-shadow px-3 py-2 text-left text-sm"
            >
              <Icon name={icon} />
              <span>
                {label}
                <small className="block text-sky-b">Próximamente</small>
              </span>
            </button>
          ))}
          <button
            className="mt-auto min-h-12 rounded-full border-2 font-bold"
            onClick={() => void logout().then(() => navigate('/', { replace: true }))}
          >
            Cerrar sesión
          </button>
        </nav>
      </aside>
      <main
        id="resumen"
        className="mx-auto w-full min-w-0 max-w-7xl px-4 py-6 [overflow-wrap:anywhere] lg:p-8"
      >
        {children}
      </main>
    </div>
  );
}
