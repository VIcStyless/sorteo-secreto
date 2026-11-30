# 🎁 Sorteo Secreto

Amigo invisible online, sin papelitos. **Nadie, ni siquiera quien organiza, puede ver quién regala a quién.**

## Funciones

- **Grupos** con presupuesto, fecha y lugar; invitación por enlace, código o **QR** (y botón de WhatsApp).
- **Acceso sin registro**: cada participante entra con su nombre y un **PIN de 4 dígitos** (bloqueo tras 10 fallos; el organizador puede restablecerlo).
- **Exclusiones** («Ana y Luis no se regalan entre sí»), en uno o en los dos sentidos.
- **Sorteo en el servidor**: sin autoasignaciones y respetando las exclusiones.
- **Revelación animada**: abres el regalo y aparece el nombre, con confeti.
- **Lista de deseos** (hasta 5 ideas con enlace), que solo ve quien te regala.
- **Chat anónimo** en los dos sentidos: preguntas a tu persona sin delatarte y respondes a tu amigo invisible.
- **Panel del organizador**: quién ha visto su sorteo y quién ha comprado el regalo, nunca las parejas.
- **Re-sorteo de emergencia**: si alguien se va, todos tienen que aceptar y se sortea de nuevo.
- **Día de la revelación**: el organizador destapa todos los emparejamientos.
- **Año siguiente**: crea un grupo a partir del anterior; se copian los participantes y **no se repiten parejas**.

## Arquitectura

| Capa | Tecnología |
|---|---|
| Frontend | React 19 + Vite + Tailwind CSS 4, `HashRouter` (compatible con GitHub Pages) |
| Backend | [Supabase](https://supabase.com) (Postgres) con funciones RPC `security definer` |
| Hosting | GitHub Pages mediante GitHub Actions |

Las tablas tienen RLS activado **sin ninguna política**, así que la clave pública (`anon`) no puede leerlas.
Todo pasa por funciones SQL que comprueban el PIN (hash bcrypt) o el token del organizador
(ver [`supabase/schema.sql`](supabase/schema.sql)).

**Modo demo:** si no configuras Supabase, la app funciona igualmente guardando todo en el
`localStorage` del navegador. Es útil para probarla, pero solo en un dispositivo.

## Puesta en marcha

### 1. Base de datos (5 minutos, gratis)

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. Ve a **SQL Editor**, pega el contenido de `supabase/schema.sql` y pulsa **Run**.
3. En **Project Settings → API** copia la **Project URL** y la clave **anon public**.

### 2. GitHub Pages

1. En el repo: **Settings → Pages → Source: GitHub Actions**.
2. **Settings → Secrets and variables → Actions → pestaña Variables**, crea:
   - `VITE_SUPABASE_URL`: la Project URL.
   - `VITE_SUPABASE_ANON_KEY`: la clave anon (es pública por diseño; la seguridad la dan las funciones SQL).
3. **Actions → Deploy a GitHub Pages → Run workflow** (o haz cualquier push a `main`).

La web quedará en `https://<tu-usuario>.github.io/sorteo-secreto/`.

### Desarrollo local

```bash
npm install
cp .env.example .env.local   # opcional: sin esto, modo demo
npm run dev
```

```bash
npm test   # tests del algoritmo de sorteo
```

Para probar el SQL con un Postgres local: `psql -f supabase/schema.sql` y después `psql -f supabase/test_flow.sql`
(necesita los roles `anon` y `authenticated` y el esquema `extensions`, como en Supabase).
