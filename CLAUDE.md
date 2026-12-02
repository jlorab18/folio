# folio. — guía del proyecto

App web de presupuesto por sobres virtuales. **No es un banco**: todo se registra a mano, nada se conecta a cuentas reales. Lema: *Cada euro tiene un propósito.* Interfaz en español, moneda EUR.

Antes de implementar un módulo: revisa esta guía y los componentes existentes, reutiliza lo que haya y no toques funcionalidades ajenas al módulo.

## Stack
React 19 + TypeScript + Vite · Tailwind CSS v4 (`@tailwindcss/vite`) · Supabase (auth + Postgres) · Recharts · lucide-react · react-router-dom. Alias `@/` → `src/`.

## Arquitectura
```
src/
  styles/tokens.css        Tokens de diseño (fuente única de color, tipografía, movimiento)
  index.css                Tema Tailwind construido desde los tokens + base + utilidades (.eyebrow, .num)
  types/domain.ts          Tipos del dominio (Envelope, Transaction, Cents…)
  lib/                     Utilidades puras: money (formato/parseo €), dates, cn, envelopeKinds, supabase
  data/
    api.ts                 Única capa que habla con Supabase
    selectors.ts           Cálculos puros (saldos, resumen, series)
    FolioDataProvider.tsx  Estado global + useFolio(); mutate(fn) ejecuta y refresca
  app/
    App.tsx                Rutas y guardas (config → auth → datos)
    ActionsProvider.tsx    Acciones globales: newEntry, editEntry, allocate, editEnvelope + atajos G/I/R
  components/ui/           Primitivas reutilizables (Button, Amount, Field, Sheet, Segmented, Meter…)
  components/layout/       AppShell, Logo, PageHeader/SectionTitle
  features/<módulo>/       auth · overview · envelopes · transactions · analysis · profile · settings
supabase/migrations/       Esquema SQL (tablas, vistas de saldos, RLS)
```

## Modelo de datos
- Importes **siempre en céntimos enteros** (`Cents`). Convertir solo al mostrar (`formatMoney`, `<Amount>`) o al leer input (`parseMoney`).
- `transactions.type`: `income` (entra a Sin asignar) · `allocation` (Sin asignar → sobre) · `expense` (sale de un sobre o de Sin asignar) · `transfer` (sobre → sobre).
- Saldos calculados en las vistas `envelope_balances` y `unassigned_balance` (`security_invoker`, respetan RLS).
- Un sobre con movimientos no se borra (FK `restrict`); se archiva, y solo si su saldo es 0.

## Perfil y preferencias
- Nombre/apellidos en `user_metadata.first_name/last_name` (`features/auth/profile.ts`). La contraseña no puede mostrarse, solo cambiarse (Ajustes).
- Preferencias en `user_metadata.preferences` vía `usePreferences()`: tema (light/dark/system), moneda, ocultar importes.
- Formato de dinero configurado a nivel de módulo (`configureMoney`); `PreferencesProvider` remonta la UI al cambiar moneda u ocultación. Usa siempre `formatMoney` / `<Amount>` / `currencySymbol()`, nunca "€" literal.
- Color = paleta × modo: `data-palette` (8 paletas, Original por defecto) y `data-theme` (light/dark) en <html>; las reglas también valen en cualquier elemento con `data-palette` (miniaturas). Todos los valores viven en `src/styles/tokens.css` y cumplen WCAG AA.
- Tokens de color: `bg surface border ink muted hover`, `brand` (decorativo/gráficos) vs `brand-strong` (texto y botones), `negative`/`positive` (estados), `on-category` (texto sobre categorías), y las 6 categorías. Tailwind usa `@theme inline` para que cada elemento lea sus propios tokens.

## Reglas visuales (obligatorias)
- `border-radius: 0` y **sin sombras, degradados ni glassmorphism**. El tema de Tailwind anula `--radius-*` y `--shadow-*`: no reintroducirlos.
- Colores solo desde tokens (`bg-bg`, `text-ink`, `text-muted`, `border-border`, `bg-brand`, `bg-ahorro`…). La paleta por defecto de Tailwind está desactivada.
- Bordes de 1px. Separar con líneas divisorias (`border-b border-border`, `border-ink` para jerarquía) antes que con tarjetas.
- Etiquetas secundarias con `.eyebrow` / `<Eyebrow>` (mayúsculas). Cifras con `<Amount>` o `.num` (tabular-nums).
- Animaciones 150–200 ms (`--folio-duration`); respetar `prefers-reduced-motion`.
- Tipografía Geist (`@fontsource/geist-sans`, `geist-mono`).
- Iconos lucide a `strokeWidth={1.5}`, tamaño 14–18.
- Formularios de acción rápida en `<Sheet>` vía `useActions()`, nunca páginas nuevas.

## Gráficos
Los colores de categoría de marca son pasteles de bajo contraste (no superan validación CVD): **la identidad nunca puede depender solo del color**. Siempre nombre en texto + leyenda, separación de 2px entre segmentos y vista de tabla cuando aplique. Para comparar series usar `--folio-brand` frente a `--folio-ink`. Un solo eje Y.

## Comandos
`npm run dev` · `npm run build` (incluye type-check) · `npm run lint` (oxlint)
