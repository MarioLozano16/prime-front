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
npm run verificar                 # lint, tipos, unitarias y compilación; se detiene en el primer error
npx playwright install chromium   # solo la primera vez
npm run e2e                       # compila y prueba con la API interceptada
```

## Dónde está cada cosa

- `app/`: una carpeta por pantalla. `componentes/`: lo que se comparte.
- Rutas: `/` inicio, `/bandeja` conversaciones, `/clientes` prospectos (tablero y lista), `/agenda`, `/propiedades`, `/asesores` equipo (carga, guardias y reparto), `/inteligencia` centro y `/inteligencia/agente` configuración y simulador, `/finanzas` solo Administración (por ahora solo la vista, sin datos). `/embudo`, `/guardias`, `/reparto` y `/pruebas` redirigen.
- `app/salvia/`: estilos del diseño Salvia, uno por pantalla; lo propio va en `ajustes.css`. El tema se guarda en el navegador y empieza en claro.
- `componentes/Inventario.tsx`: importación del Excel de 21Online. El archivo solo viaja al servidor: no lo suba al repositorio, que es público.
- `componentes/Agente.tsx`: qué hizo la IA con un cliente.
- `lib/api.ts`: CSRF y refresco de sesión. `lib/vivo.ts`: avisos en vivo y sondeo. `lib/permisos.ts`: qué ve cada rol. `lib/csv.ts`: importación.

La letra es Hanken Grotesk (`app/fuentes/OFL-Hanken.txt`) y los iconos son de Lucide (`public/LICENCIA-Lucide.txt`).
