<div align="center">

<a href="https://vicstyless.github.io/sorteo-secreto/">
  <img src="docs/images/banner.jpg" alt="Sorteo Secreto: el amigo invisible, sin papelitos" width="100%">
</a>

# 🎁 Sorteo Secreto

**El amigo invisible, sin papelitos.**<br>
Sorteo con reglas, listas de deseos y chat anónimo. Y nadie, ni siquiera quien organiza, sabe quién regala a quién.

[![Abrir la app](https://img.shields.io/badge/▶_Abrir_la_app-vicstyless.github.io-b91c1c?style=for-the-badge)](https://vicstyless.github.io/sorteo-secreto/)

[![Deploy](https://github.com/VIcStyless/sorteo-secreto/actions/workflows/deploy.yml/badge.svg)](https://github.com/VIcStyless/sorteo-secreto/actions/workflows/deploy.yml)
[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-2f7d5b)](LICENSE)
![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-3ecf8e?logo=supabase&logoColor=white)
![Sin registro](https://img.shields.io/badge/registro-no_hace_falta-f5c542)

[Funciones](#-funciones) ·
[Cómo funciona](#-cómo-funciona) ·
[Capturas](#-capturas) ·
[Seguridad](#-privacidad-y-seguridad) ·
[Instalación](#-monta-tu-propia-copia) ·
[Desarrollo](#-desarrollo)

</div>

---

## ✨ Funciones

<table>
<tr>
<td width="50%" valign="top">

### 🎲 Sorteo justo y secreto
- Sin autoasignaciones y respetando las **exclusiones** («Papá y Mamá no se regalan entre sí»).
- El sorteo se hace **en el servidor**: ni el organizador ve las parejas.
- **Año siguiente:** crea el grupo a partir del anterior y **no se repiten parejas**.

### 📝 ¿Ya lo teníais sorteado?
- Modo **«Ya lo tenemos sorteado»**: cada uno indica a quién le tocó al unirse.
- Detecta si dos personas eligen a la misma.
- Y podéis usar igualmente listas, chat y revelación.

</td>
<td width="50%" valign="top">

### ⭐ Lista de deseos
- Hasta 5 ideas con enlace. Solo la ve quien te regala.

### 💬 Chat anónimo en los dos sentidos
- Pregunta tallas o gustos **sin delatarte**.
- Responde a tu amigo invisible sin saber quién es.

### 🎉 Momentos especiales
- **Abrir el regalo** con animación y confeti.
- **Tómbola** de nombres al sortear.
- **Día de la revelación** con tarjetas que se voltean.

</td>
</tr>
</table>

Y además: invitación por **enlace, código, QR o WhatsApp** · acceso con **PIN de 4 dígitos**, sin cuentas ni correos · panel del organizador con quién **ha visto** su sorteo y quién **ha comprado** el regalo · **re-sorteo de emergencia** si alguien se va (con el visto bueno de todos) · **modo oscuro** · respeta **«reducir movimiento»** · funciona en navegadores antiguos (Chrome 80+).

---

## 🎬 En acción

<div align="center">
<table>
<tr>
<td align="center"><img src="docs/images/draw.gif" width="250" alt="Animación de tómbola mientras se hace el sorteo"><br><sub><b>1. El organizador sortea</b></sub></td>
<td align="center"><img src="docs/images/gift.gif" width="250" alt="Animación del regalo abriéndose y mostrando el nombre"><br><sub><b>2. Cada uno abre su regalo</b></sub></td>
<td align="center"><img src="docs/images/reveal.gif" width="250" alt="Tarjetas que se voltean mostrando todas las parejas"><br><sub><b>3. El día de la revelación</b></sub></td>
</tr>
</table>
</div>

---

## 🧭 Cómo funciona

```mermaid
flowchart LR
    A["✍️ Crear grupo<br/><sub>presupuesto, fecha, lugar</sub>"] --> B["🔗 Invitar<br/><sub>enlace · QR · WhatsApp</sub>"]
    B --> C["🙋 Cada uno se une<br/><sub>nombre + PIN</sub>"]
    C --> D{"¿Cómo se reparte?"}
    D -->|"🎲 Sortear con la app"| E["🚫 Exclusiones<br/>y sorteo"]
    D -->|"📝 Ya lo tenemos sorteado"| F["Cada uno indica<br/>a quién le tocó"]
    E --> G["🎁 Abrir el regalo<br/>⭐ Lista · 💬 Chat"]
    F --> G
    G --> H["🎉 Revelación"]
```

| Paso | Organizador | Participantes |
|:---:|---|---|
| 1 | Crea el grupo y elige el modo. Guarda su **enlace de organizador**. | — |
| 2 | Comparte el enlace, el código o el QR. | Se unen con su nombre y un PIN. Rellenan su lista de deseos. |
| 3 | Añade exclusiones y pulsa **Sortear**. *(O, en modo manual, espera a que todos indiquen su pareja y **cierra el grupo**.)* | — |
| 4 | Ve el progreso: quién ha abierto su regalo y quién lo ha comprado. | Abren su regalo, ven la lista de su persona y le escriben en anónimo. |
| 5 | El día del evento pulsa **Revelar**. | Ven todas las parejas con animación. |

---

## 📸 Capturas

<div align="center">

| Portada | Crear grupo | Unirse |
|:---:|:---:|:---:|
| <img src="docs/images/home.png" width="240" alt="Portada"> | <img src="docs/images/mode.png" width="240" alt="Crear grupo y elegir modo"> | <img src="docs/images/join.png" width="240" alt="Unirse con nombre y PIN"> |

| Tu amigo invisible | Chat anónimo | Lista de deseos |
|:---:|:---:|:---:|
| <img src="docs/images/target.png" width="240" alt="Pantalla con la persona a la que regalas y su lista"> | <img src="docs/images/chat.png" width="240" alt="Chat anónimo"> | <img src="docs/images/wishlist.png" width="240" alt="Editar la lista de deseos"> |

| Modo oscuro | Regalo sin abrir | «Ya lo tenemos sorteado» |
|:---:|:---:|:---:|
| <img src="docs/images/target-dark.png" width="240" alt="Modo oscuro"> | <img src="docs/images/gift.png" width="240" alt="Regalo cerrado esperando a ser abierto"> | <img src="docs/images/manual-join.png" width="240" alt="Al unirse se elige a quién te tocó"> |

</div>

<details>
<summary><b>🛠️ Ver el panel del organizador</b></summary>
<br>
<div align="center">

| Antes del sorteo | Después del sorteo |
|:---:|:---:|
| <img src="docs/images/admin.png" width="300" alt="Panel del organizador: invitación con QR, participantes, exclusiones y botón de sorteo"> | <img src="docs/images/admin-progress.png" width="300" alt="Panel del organizador con el progreso: quién ha visto y quién ha comprado"> |

</div>
</details>

---

## 🔒 Privacidad y seguridad

> [!IMPORTANT]
> **Nadie puede ver las parejas antes de la revelación**: ni el organizador, ni quien abra las herramientas del navegador, ni quien tenga la clave pública de Supabase.

- Las tablas tienen **RLS activado y ninguna política**: la clave pública (`anon` / `publishable`) **no puede leerlas ni escribirlas**.
- Todo pasa por **funciones SQL `security definer`** que comprueban el PIN del participante o el token del organizador antes de devolver **solo lo que a esa persona le toca ver**.
- Los PIN se guardan con **hash bcrypt**. Tras **10 intentos fallidos** la cuenta se bloquea y el organizador puede restablecer el PIN.
- El organizador ve *si* alguien ha abierto su regalo o lo ha comprado, **nunca a quién** le regala.
- En el chat, el servidor solo une mensajes de la pareja correcta y limita a 20 mensajes por minuto.

> [!NOTE]
> El PIN de 4 dígitos está pensado para un juego entre amigos y familia, no para proteger información sensible.

---

## 🏗️ Arquitectura

```mermaid
flowchart LR
    subgraph Navegador
        UI["React 19 + Tailwind 4<br/><sub>HashRouter</sub>"]
    end
    subgraph GitHub
        GA["GitHub Actions<br/><sub>tests + build</sub>"] --> GP["GitHub Pages<br/><sub>web estática</sub>"]
    end
    subgraph Supabase
        RPC["Funciones RPC<br/><sub>security definer</sub>"] --> DB[("Postgres<br/><sub>RLS sin políticas</sub>")]
    end
    GP -. sirve .-> UI
    UI -- "PIN / token de organizador" --> RPC
```

| Capa | Tecnología |
|---|---|
| Frontend | [React 19](https://react.dev) · [Vite](https://vite.dev) · [Tailwind CSS 4](https://tailwindcss.com) · `HashRouter` (compatible con GitHub Pages) |
| Backend | [Supabase](https://supabase.com) (Postgres + `pgcrypto`) con funciones RPC |
| Hosting | GitHub Pages, publicado automáticamente con GitHub Actions |
| Extras | [`qrcode`](https://www.npmjs.com/package/qrcode) para las invitaciones · confeti, nieve y animaciones hechas en CSS puro |

> [!TIP]
> **Modo demo:** si no configuras Supabase, la app funciona igualmente guardando todo en el `localStorage` del navegador. Va bien para probarla, pero solo en un dispositivo.

---

## 🚀 Monta tu propia copia

¿Quieres tu propia instancia? Son unos 10 minutos y todo es gratis.

### 1. Haz un fork

Pulsa **Fork** arriba a la derecha.

### 2. Crea la base de datos en Supabase

1. Crea un proyecto gratis en [supabase.com](https://supabase.com).
2. Abre **SQL Editor**, pega el contenido de [`supabase/schema.sql`](supabase/schema.sql) y pulsa **Run**.
   El script se puede volver a ejecutar sin perder datos, así que úsalo también para actualizar.
3. En **Project Settings → API** copia la **Project URL** y la clave pública (**anon** o **publishable**).

### 3. Conecta la web

Edita [`.env.production`](.env.production):

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-clave-publica
```

> [!WARNING]
> Pon **solo la clave pública**. **Nunca** la `service_role` ni la *secret key*: esas dan acceso total a la base de datos.

### 4. Publica en GitHub Pages

1. **Settings → Pages → Source: GitHub Actions**. El repositorio tiene que ser público si usas el plan gratuito de GitHub.
2. Haz push a `main`. El workflow pasa los tests, compila y publica.
3. Tu app estará en `https://<tu-usuario>.github.io/sorteo-secreto/`.

> [!NOTE]
> En el plan gratuito, Supabase **pausa el proyecto tras 1 semana sin uso**. No se pierde nada: entra en el panel de Supabase y pulsa **Restore**.

---

## 💻 Desarrollo

```bash
git clone https://github.com/VIcStyless/sorteo-secreto.git
cd sorteo-secreto
npm install
npm run dev
```

`npm run dev` arranca en **modo demo** (datos en el navegador). Para usar tu Supabase en local, crea un `.env.development.local` con las mismas variables que `.env.production`.

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo con recarga en caliente |
| `npm run build` | Compila la web en `dist/` |
| `npm run preview` | Sirve la versión compilada |
| `npm test` | Tests del algoritmo de sorteo |

### Probar el SQL

Con un Postgres local (necesita los roles `anon` y `authenticated` y el esquema `extensions`, como en Supabase):

```bash
psql -f supabase/schema.sql
psql -f supabase/test_flow.sql
```

`test_flow.sql` recorre los dos modos de principio a fin: unirse, exclusiones, PIN incorrecto, sorteo, chat, re-sorteo, revelación, importar el año anterior y el modo «ya lo tenemos sorteado». También comprueba que la clave pública no puede leer las tablas.

### Estructura

```
sorteo-secreto/
├── src/
│   ├── api/
│   │   ├── supabase.js     # cliente RPC
│   │   ├── local.js        # modo demo (misma API, en localStorage)
│   │   └── index.js        # elige uno u otro
│   ├── components/         # regalo, chat, tómbola, nieve, QR…
│   ├── lib/
│   │   ├── draw.js         # sorteo con exclusiones (backtracking)
│   │   └── session.js      # recuerda tus grupos en este dispositivo
│   ├── pages/              # portada, crear, unirse, participante, organizador
│   └── index.css           # tema, animaciones y modo oscuro
├── supabase/
│   ├── schema.sql          # tablas + funciones RPC + permisos
│   └── test_flow.sql       # prueba de extremo a extremo del SQL
├── tests/draw.test.js
└── .github/workflows/deploy.yml
```

---

## ❓ Preguntas frecuentes

<details>
<summary><b>¿Hace falta crearse una cuenta?</b></summary>

No. Cada persona entra con su nombre y un PIN de 4 dígitos que elige ella. El organizador gestiona el grupo con un enlace secreto.
</details>

<details>
<summary><b>He perdido mi PIN</b></summary>

Pídeselo al organizador: desde su panel puede poner uno nuevo (botón **PIN** junto a tu nombre).
</details>

<details>
<summary><b>He perdido el enlace de organizador</b></summary>

Si lo abriste en este dispositivo, aparece en la portada, en **«Tus grupos en este dispositivo»**, con el botón **Organizar**. Si no, no hay forma de recuperarlo: es lo que garantiza que nadie más pueda gestionar el grupo.
</details>

<details>
<summary><b>Alguien se ha ido del grupo después del sorteo</b></summary>

El organizador lo quita y el grupo pasa a **re-sorteo pendiente**. Cuando todos los demás aceptan, se sortea de nuevo automáticamente. En el modo «ya lo tenemos sorteado», el grupo se reabre para que quien le regalaba elija a otra persona.
</details>

<details>
<summary><b>¿Cómo evito que se repitan las parejas del año pasado?</b></summary>

Al crear el grupo marca **«Repetir un grupo del año pasado»** y pega el enlace de organizador del anterior. Se copian los participantes (con sus PIN) y las parejas del año pasado quedan prohibidas.
</details>

<details>
<summary><b>¿Puedo ver las parejas si miro la base de datos?</b></summary>

Desde la web, no: ni con la clave pública ni con las herramientas del navegador. Solo quien tenga acceso al panel de Supabase del proyecto (su dueño) podría consultar las tablas directamente.
</details>

---

## 📄 Licencia

Publicado bajo la [licencia MIT](LICENSE). Puedes usarlo, modificarlo y compartirlo libremente.

<div align="center">
<br>
Hecho con ❤️ y mucho 🎄 para que el amigo invisible sea solo diversión.
<br><br>
<a href="https://vicstyless.github.io/sorteo-secreto/"><b>🎁 Pruébalo ahora</b></a>
</div>
