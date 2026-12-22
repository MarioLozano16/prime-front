# CRM de CENTURY 21 JL Prime (frontend)

Next.js 16, React 19 y Tailwind 4. Habla con la API de `prime-back`; aquí no hay datos ni secretos.

## Correr

Necesita Node 22.

```
npm ci
npm run dev        # http://localhost:3000, con la API en http://127.0.0.1:8080
```

| Variable | Para qué |
| --- | --- |
| `JLPRIME_API_URL` | Dirección del servidor, sin ruta. Obligatoria al compilar; si cambia, hay que volver a desplegar. |
| `NEXT_PUBLIC_WS_URL` | Opcional. `wss://` del servidor para los avisos en vivo. Sin ella se actualiza cada 15 segundos. |

En el servidor, `JLPRIME_ALLOWED_ORIGINS` debe incluir el dominio exacto de este frontend; si no, rechaza toda orden y el aviso en vivo.

## Comprobar

```
npm run typecheck && npm run lint && npm test
npx playwright install chromium   # solo la primera vez
npm run e2e                       # compila y prueba con la API interceptada
```

## Dónde está cada cosa

- `app/`: una carpeta por pantalla. `componentes/`: lo que se comparte.
- `app/pruebas/`: conversación simulada con el agente de IA. `componentes/Agente.tsx`: qué hizo la IA con un cliente.
- `lib/api.ts`: CSRF y refresco de sesión. `lib/vivo.ts`: avisos en vivo y sondeo. `lib/permisos.ts`: qué ve cada rol. `lib/csv.ts`: importación.

La letra es Carlito (licencia en `app/fuentes/`).
