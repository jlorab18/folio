# folio.

**Cada euro tiene un propósito.**

Organiza tu dinero personal con sobres virtuales: registra tus ingresos, repártelos entre sobres con un propósito y anota lo que gastas. Folio no es un banco: no conecta tarjetas ni cuentas, todo se registra a mano.

## Puesta en marcha

1. **Instala dependencias**
   ```bash
   npm install
   ```
2. **Crea un proyecto en [Supabase](https://supabase.com)** y, en *SQL Editor*, ejecuta, en orden, `supabase/migrations/0001_init.sql` y `supabase/migrations/0002_grants.sql`.
3. **Configura las variables de entorno**: copia `.env.example` a `.env` y rellena `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (*Project Settings → API*).
4. **Arranca**
   ```bash
   npm run dev
   ```

> En desarrollo puede que quieras desactivar la confirmación por correo en *Authentication → Providers → Email* para entrar nada más registrarte.

## Cómo funciona

| Acción | Qué hace |
|---|---|
| **Ingreso** | El dinero entra en *Sin asignar*. |
| **Repartir** | Mueve dinero de *Sin asignar* a tus sobres. «Completar objetivos del mes» lo hace en un clic. |
| **Gasto** | Sale de un sobre (o de *Sin asignar*). Pulsa un sobre en el resumen para registrar un gasto en él directamente. |
| **Mover** | Traspasa dinero entre dos sobres. |

Atajos de teclado: <kbd>G</kbd> gasto · <kbd>I</kbd> ingreso · <kbd>R</kbd> repartir.

## Scripts

- `npm run dev`: servidor de desarrollo
- `npm run build`: comprobación de tipos y build de producción
- `npm run lint`: análisis estático

La arquitectura y las reglas de diseño están en [`CLAUDE.md`](CLAUDE.md).
