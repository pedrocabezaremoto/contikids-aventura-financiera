/**
 * Datos del seed de CONTIKIDS.
 *
 * - M1 sale del prototipo docs/design-refs/contikids (5).html (constante C[0], "Mi alcancía"),
 *   con los montos de los ejercicios convertidos de "monedas" a bolívares (Bs.).
 *   Los bloques "diagram" conservan la notación visual del prototipo
 *   (COIN = ícono de dinero, PIG = alcancía, @g/@r/@b = etiqueta verde/roja/azul).
 * - M2–M5: solo título + 1 lección placeholder (el contenido lo escribe el equipo).
 * - Todos los datos de personas son FICTICIOS.
 */
import { AccountNature, AccountType, SubmoduleType } from '@prisma/client';

// ---------- Módulos (§6) ----------
export const MODULES = [
  { order: 1, code: 'M1', title: 'Mi alcancía', color: '#ff5757', badge: 'Maestro del Dinero' },
  {
    order: 2,
    code: 'M2',
    title: 'La balanza mágica',
    color: '#7ed957',
    badge: 'Guardián de la Balanza',
  },
  {
    order: 3,
    code: 'M3',
    title: 'Las cajas del tesoro',
    color: '#3e6aa8',
    badge: 'Cazador de Tesoros',
  },
  {
    order: 4,
    code: 'M4',
    title: 'Mis libros contables',
    color: '#ecc911',
    badge: 'Guardián de los Libros',
  },
  { order: 5, code: 'M5', title: 'Mi negocio', color: '#812ea3', badge: 'Contador Estrella' },
] as const;

export type ModuleCode = (typeof MODULES)[number]['code'];

// ---------- Lecciones ----------
export interface BlockSeed {
  kind: 'text' | 'image' | 'diagram' | 'waddles_tip';
  text: string;
}
export interface LessonSeed {
  module: ModuleCode;
  order: number;
  title: string;
  blocks: BlockSeed[];
}

export const LESSONS: LessonSeed[] = [
  {
    module: 'M1',
    order: 1,
    // PROVISIONAL — Contenido: lección de M1 para revisión del equipo.
    title: 'El mundo del dinero',
    blocks: [
      { kind: 'diagram', text: '🐔 ⇄ 🌽 @bTRUEQUE' },
      {
        kind: 'text',
        text: 'Puedes cambiar una gallina por un saco de maíz si a las dos personas les sirve el cambio. Intercambiar cosas sin usar dinero se llama TRUEQUE.',
      },
      { kind: 'diagram', text: '🐔 > COIN > 🌽 @gDINERO' },
      {
        kind: 'text',
        text: '¿Y si la persona que tiene maíz no necesita una gallina? Con el DINERO puedes vender tu gallina y usar lo que recibiste para comprar maíz. En Venezuela usamos el bolívar (Bs.).',
      },
      { kind: 'diagram', text: '🎁 > COIN COIN COIN > PIG @gINGRESO' },
      {
        kind: 'text',
        text: 'Tu alcancía es como una caja mágica. El dinero que ENTRA se llama INGRESO: la mesada, un regalo, un premio. Ejemplo: tu tía te regala Bs. 30 y los guardas.',
      },
      { kind: 'diagram', text: 'PIG > COIN COIN > 🍦 @rGASTO' },
      {
        kind: 'text',
        text: 'El dinero que SALE se llama GASTO: el helado, un juguete, los útiles del colegio. Ejemplo: sacas Bs. 20 para comprar un helado.',
      },
      { kind: 'diagram', text: 'COIN COIN COIN > PIG > 🌱 @gAHORRO' },
      {
        kind: 'text',
        text: 'Lo que no gastas es tu AHORRO. Es como una semillita: con paciencia, ¡crece! Ejemplo: de Bs. 50 gastas Bs. 20 y ahorras Bs. 30.',
      },
      { kind: 'diagram', text: '🍞 📚 @gNECESIDAD 🎮 🍭 @bDESEO' },
      {
        kind: 'text',
        text: 'La comida y los útiles de clase son NECESIDADES: te hacen falta para vivir o estudiar. Un videojuego o una golosina son DESEOS: te gustaría tenerlos y pueden esperar. ¡Atiende primero tus necesidades!',
      },
      {
        kind: 'waddles_tip',
        text: 'Guardar un poquito cada semana te acerca a tus sueños. ¿Qué te gustaría lograr con tu ahorro?',
      },
    ],
  },
  // TODO contenido (equipo de Contenido): lección real de M2.
  {
    module: 'M2',
    order: 1,
    title: 'Lo que tengo, lo que debo y lo que es mío',
    blocks: [{ kind: 'text', text: 'Contenido en preparación. ¡Muy pronto Waddles te lo enseña!' }],
  },
  // TODO contenido (equipo de Contenido): lección real de M3.
  {
    module: 'M3',
    order: 1,
    title: 'La cuenta y su naturaleza',
    blocks: [{ kind: 'text', text: 'Contenido en preparación. ¡Muy pronto Waddles te lo enseña!' }],
  },
  // TODO contenido (equipo de Contenido): lección real de M4.
  {
    module: 'M4',
    order: 1,
    title: 'El Libro Diario y el Libro Mayor',
    blocks: [{ kind: 'text', text: 'Contenido en preparación. ¡Muy pronto Waddles te lo enseña!' }],
  },
  // TODO contenido (equipo de Contenido): lección real de M5.
  {
    module: 'M5',
    order: 1,
    title: 'Mi puesto de limonada',
    blocks: [{ kind: 'text', text: 'Contenido en preparación. ¡Muy pronto Waddles te lo enseña!' }],
  },
];

// ---------- Quiz y prueba ----------
export interface QuestionSeed {
  order: number;
  kind: 'single_choice' | 'classify' | 'balance' | 'numeric';
  prompt: string;
  hint: string;
  explanation: string;
  payload?: Record<string, unknown>;
  options?: { text: string; isCorrect: boolean }[];
}
export interface QuizSeed {
  module: ModuleCode;
  type: Extract<SubmoduleType, 'QUIZ' | 'EXAM'>;
  title: string;
  questions: QuestionSeed[];
}

function choice(
  order: number,
  prompt: string,
  correct: string,
  others: [string, string],
  hint: string,
  explanation: string,
): QuestionSeed {
  return {
    order,
    kind: 'single_choice',
    prompt,
    hint,
    explanation,
    options: [
      { text: correct, isCorrect: true },
      ...others.map((text) => ({ text, isCorrect: false })),
    ],
  };
}

// PROVISIONAL — Contenido: Quiz y Prueba de M1 para revisión del equipo.
export const QUIZZES: QuizSeed[] = [
  {
    module: 'M1',
    type: SubmoduleType.QUIZ,
    title: 'Quiz: Mi alcancía',
    questions: [
      {
        order: 1,
        kind: 'single_choice',
        prompt: 'Tu abuela te regala Bs. 50. ¿Qué es eso?',
        hint: 'Mira las flechas: el dinero va hacia tu alcancía. ¿Entra o sale?',
        explanation:
          'El dinero ENTRÓ a tu alcancía, así que es un ingreso. Un ingreso es cualquier dinero que recibes: mesada, regalos o pagos por ayudar en casa.',
        payload: {
          visual: '👵 > 🎁 > COIN COIN COIN COIN COIN > PIG',
          result: '👵 > COIN COIN COIN COIN COIN > PIG @gINGRESO',
        },
        options: [
          { text: 'Un ingreso', isCorrect: true },
          { text: 'Un gasto', isCorrect: false },
          { text: 'Una deuda', isCorrect: false },
        ],
      },
      {
        order: 2,
        kind: 'single_choice',
        prompt: 'Compras un helado de Bs. 20. ¿Qué es?',
        hint: 'El dinero sale de la alcancía hacia el heladero. ¿Entra o sale?',
        explanation:
          'El dinero SALIÓ de tu alcancía para pagar algo, así que es un gasto. Un gasto es dinero que das a cambio de algo que necesitas o quieres.',
        payload: { visual: 'PIG > COIN COIN > 🍦', result: 'PIG > COIN COIN > 🍦 @rGASTO' },
        options: [
          { text: 'Ingreso', isCorrect: false },
          { text: 'Gasto', isCorrect: true },
          { text: 'Ahorro', isCorrect: false },
        ],
      },
      choice(
        3,
        'Cambias tu trompo por las metras de tu amigo, sin usar dinero. ¿Cómo se llama eso?',
        'Trueque',
        ['Ahorro', 'Gasto'],
        '¿Usaron dinero o cambiaron una cosa por otra?',
        'Los dos intercambiaron juguetes directamente. ¡Hicieron un trueque!',
      ),
      choice(
        4,
        'Recibes Bs. 50 de mesada y gastas Bs. 20. ¿Cuánto ahorras?',
        'Bs. 30',
        ['Bs. 70', 'Bs. 20'],
        'A lo que recibiste quítale lo que gastaste.',
        'De los Bs. 50 de tu mesada guardaste Bs. 30, porque 50 − 20 = 30.',
      ),
      choice(
        5,
        '¿Cuál de estas cosas es una necesidad?',
        'Los útiles del colegio',
        ['Un videojuego nuevo', 'Una golosina'],
        '¿Qué te hace falta para estudiar?',
        'Con tus útiles puedes trabajar en clase. El videojuego y la golosina son deseos que pueden esperar.',
      ),
    ],
  },
  {
    module: 'M1',
    type: SubmoduleType.EXAM,
    title: 'Prueba: Mi alcancía',
    questions: [
      {
        order: 1,
        kind: 'classify',
        prompt: 'Clasifica cada movimiento: ¿es un ingreso o un gasto?',
        hint: '¿El dinero llega a ti o se va de ti?',
        explanation:
          'Ingreso es el dinero que llega a ti (mesada, regalos). Gasto es el dinero que se va de ti (un helado, un cuaderno).',
        payload: {
          example: '🎁 > PIG @gINGRESO',
          buckets: ['Ingreso 📥', 'Gasto 📤'],
          items: [
            { text: 'Mesada semanal', bucket: 0 },
            { text: 'Comprar un helado', bucket: 1 },
            { text: 'Regalo de cumpleaños', bucket: 0 },
            { text: 'Comprar un cuaderno', bucket: 1 },
          ],
        },
      },
      {
        order: 2,
        kind: 'classify',
        prompt: '¿Qué te hace falta y qué te gustaría tener? Clasifica cada ejemplo.',
        hint: 'Piensa en lo que necesitas para comer o estudiar hoy.',
        explanation:
          'El almuerzo te alimenta y el cuaderno te sirve en clase. El juguete y la golosina son deseos que puedes guardar para después.',
        payload: {
          example: '🍞 @gNECESIDAD 🎮 @bDESEO',
          buckets: ['Necesidad', 'Deseo'],
          items: [
            { text: 'Comida del almuerzo', bucket: 0 },
            { text: 'Un juguete de moda', bucket: 1 },
            { text: 'Un cuaderno para clase', bucket: 0 },
            { text: 'Una golosina', bucket: 1 },
          ],
        },
      },
      choice(
        3,
        '¿Por qué la gente dejó de usar solo el trueque?',
        'Porque no siempre el otro quería lo que tú tenías',
        ['Porque las gallinas eran muy caras', 'Porque estaba prohibido'],
        '¿Podrías cambiar tu gallina por maíz si nadie quisiera una gallina?',
        'Para hacer trueque, ambas personas deben querer lo que la otra ofrece. El dinero facilita el intercambio.',
      ),
      choice(
        4,
        'Tu tío te paga Bs. 20 por ayudarlo a lavar el carro. ¿Qué es?',
        'Ingreso',
        ['Gasto', 'Deuda'],
        '¿Recibes dinero o estás pagando?',
        'Recibes Bs. 20 por tu ayuda. El dinero que entra es un ingreso.',
      ),
      choice(
        5,
        'Tienes Bs. 120 y compras un cuaderno de Bs. 50. ¿Cuánto te queda?',
        'Bs. 70',
        ['Bs. 170', 'Bs. 60'],
        'Resta el precio del cuaderno a lo que tenías.',
        'Después de pagar te quedan 120 − 50 = 70 bolívares.',
      ),
      choice(
        6,
        'Quieres una pelota de Bs. 100 y tienes Bs. 40. ¿Qué te aconseja Waddles?',
        'Ahorrar un poquito cada semana hasta llegar',
        ['Gastar los Bs. 40 en golosinas', 'Pedir prestado sin decirle a nadie'],
        '¿Qué puedes hacer para acercarte a tu meta cada semana?',
        'Te faltan Bs. 60. Si guardas un poco cada semana, podrás comprar la pelota con tu ahorro.',
      ),
    ],
  },
];

// ---------- Plan de cuentas infantil (§11.1) ----------
export const ACCOUNTS = [
  { code: '1.1', name: 'Caja (mi alcancía)', type: AccountType.ASSET, nature: AccountNature.DEBIT },
  {
    code: '1.2',
    name: 'Banco (mi cuenta de ahorro)',
    type: AccountType.ASSET,
    nature: AccountNature.DEBIT,
  },
  {
    code: '1.3',
    name: 'Mercancía (limones, vasos, azúcar)',
    type: AccountType.ASSET,
    nature: AccountNature.DEBIT,
  },
  {
    code: '2.1',
    name: 'Préstamos por pagar (lo que debo)',
    type: AccountType.LIABILITY,
    nature: AccountNature.CREDIT,
  },
  {
    code: '3.1',
    name: 'Capital (lo que es mío)',
    type: AccountType.EQUITY,
    nature: AccountNature.CREDIT,
  },
  {
    code: '4.1',
    name: 'Ventas (lo que vendí)',
    type: AccountType.INCOME,
    nature: AccountNature.CREDIT,
  },
  {
    code: '5.1',
    name: 'Gastos (lo que pagué)',
    type: AccountType.EXPENSE,
    nature: AccountNature.DEBIT,
  },
] as const;

// ---------- Escenario del desafío final (§11.5) ----------
export interface SolutionLine {
  accountCode: string;
  debit?: number;
  credit?: number;
}

export const LEMONADE_SCENARIO = {
  module: 'M5' as ModuleCode,
  code: 'M5_LEMONADE_WEEK',
  title: 'Mi puesto de limonada',
  description:
    'Una semana con 6 operaciones: registrar en el Diario, pasar al Mayor, cuadrar el Balance de Comprobación y ver la ganancia.',
  // Operaciones y montos aprobados en docs/FASE3_PLAN.md.
  exercises: [
    {
      order: 1,
      dayLabel: 'Día 1',
      statement: 'Pones Bs. 100 de tus ahorros para empezar tu puesto de limonada.',
      hint: '¿Qué sacas de tus ahorros? Piensa dónde lo guardas en el puesto. ¿Lo aportaste tú o te lo prestaron?',
      solution: [
        { accountCode: '1.1', debit: 100 },
        { accountCode: '3.1', credit: 100 },
      ],
    },
    {
      order: 2,
      dayLabel: 'Día 2',
      statement: 'Compras limones por Bs. 30 y pagas en efectivo.',
      hint: '¿Qué recibes para preparar la limonada? Busca la cuenta que guarda esos productos. ¿De dónde sacaste el dinero para pagar?',
      solution: [
        { accountCode: '1.3', debit: 30 },
        { accountCode: '1.1', credit: 30 },
      ],
    },
    {
      order: 3,
      dayLabel: 'Día 3',
      statement: 'Vendes 4 vasos de limonada y te pagan Bs. 80 en efectivo.',
      hint: '¿Qué te dieron los clientes? Piensa dónde lo guardas. ¿Qué hiciste para ganar ese dinero?',
      solution: [
        { accountCode: '1.1', debit: 80 },
        { accountCode: '4.1', credit: 80 },
      ],
    },
    {
      order: 4,
      dayLabel: 'Día 4',
      statement: 'Un familiar te presta Bs. 50 para el puesto.',
      hint: '¿Qué recibes y dónde lo guardas? Ahora piensa en tu familiar. ¿Tendrás que devolverle algo?',
      solution: [
        { accountCode: '1.1', debit: 50 },
        { accountCode: '2.1', credit: 50 },
      ],
    },
    {
      order: 5,
      dayLabel: 'Día 5',
      statement: 'Le devuelves a tu familiar los Bs. 50 que te prestó.',
      hint: 'Al devolver el dinero, ¿qué deuda se hace más pequeña? Busca su cuenta. Después piensa de dónde sacaste el dinero.',
      solution: [
        { accountCode: '2.1', debit: 50 },
        { accountCode: '1.1', credit: 50 },
      ],
    },
    {
      order: 6,
      dayLabel: 'Día 6',
      statement: 'Compras vasos por Bs. 20.',
      hint: '¿Qué compraste para servir la limonada? Piensa qué cuenta reúne lo que gastas al trabajar. ¿De dónde salió el pago?',
      solution: [
        { accountCode: '5.1', debit: 20 },
        { accountCode: '1.1', credit: 20 },
      ],
    },
  ] satisfies {
    order: number;
    dayLabel: string;
    statement: string;
    hint: string;
    solution: SolutionLine[];
  }[],
};

// ---------- Demo FICTICIA (sin apellidos completos, §12) ----------
export const DEMO_SECTION = { code: 'DEMO-5A', grade: '5to', schoolTerm: '2026-2027' };

// Los saldos antiguos identifican cuentas del seed v1.2 todavía sin actividad.
export const DEMO_STUDENTS = [
  {
    fullName: 'Luisa P.',
    username: 'luisa_p',
    age: 9,
    avatarColor: '#2e9ca3',
    legacy: [12, 120],
    lesson: true,
  },
  {
    fullName: 'Diego R.',
    username: 'diego_r',
    age: 10,
    avatarColor: '#ff5757',
    legacy: [4, 50],
    lesson: true,
    quiz: [1, 2, 0, 1, 1],
  },
  {
    fullName: 'Camila S.',
    username: 'camila_s',
    age: 11,
    avatarColor: '#812ea3',
    legacy: [25, 300],
    lesson: true,
    quiz: [1, 1, 1, 1, 1],
    exam: [1, 1, 1, 1, 1, 1],
  },
  {
    fullName: 'Andrés M.',
    username: 'andres_m',
    age: 10,
    avatarColor: '#3e6aa8',
    legacy: [0, 0],
    lesson: true,
    quiz: [1, 1, 1, 2, 1],
    exam: [0, 0, 2, 1, 1, 1],
  },
  {
    fullName: 'Paola V.',
    username: 'paola_v',
    age: 9,
    avatarColor: '#7ed957',
    legacy: [8, 80],
    lesson: false,
  },
  {
    fullName: 'Gabriel L.',
    username: 'gabriel_l',
    age: 11,
    avatarColor: '#d58a24',
    legacy: [18, 200],
    lesson: true,
    quiz: [1, 1, 2, 1, 1],
    exam: [2, 1, 1, 1, 1, 1],
  },
] satisfies DemoStudent[];

export interface DemoStudent {
  fullName: string;
  username: string;
  age: number;
  avatarColor: string;
  legacy: [coins: number, xp: number];
  lesson: boolean;
  // Intento en que acierta cada pregunta (0 = agota los intentos).
  quiz?: number[];
  exam?: number[];
}
