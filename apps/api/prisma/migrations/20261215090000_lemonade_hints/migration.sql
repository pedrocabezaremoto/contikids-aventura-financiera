UPDATE "PracticeExercise" AS e
SET "hint" = h.hint
FROM "Scenario" AS s, (VALUES
  (1, '¿Qué sacas de tus ahorros? Piensa dónde lo guardas en el puesto. ¿Lo aportaste tú o te lo prestaron?'),
  (2, '¿Qué recibes para preparar la limonada? Busca la cuenta que guarda esos productos. ¿De dónde sacaste el dinero para pagar?'),
  (3, '¿Qué te dieron los clientes? Piensa dónde lo guardas. ¿Qué hiciste para ganar ese dinero?'),
  (4, '¿Qué recibes y dónde lo guardas? Ahora piensa en tu familiar. ¿Tendrás que devolverle algo?'),
  (5, 'Al devolver el dinero, ¿qué deuda se hace más pequeña? Busca su cuenta. Después piensa de dónde sacaste el dinero.'),
  (6, '¿Qué compraste para servir la limonada? Piensa qué cuenta reúne lo que gastas al trabajar. ¿De dónde salió el pago?')
) AS h(day, hint)
WHERE s.code = 'M5_LEMONADE_WEEK' AND e."scenarioId" = s.id AND e."order" = h.day;
