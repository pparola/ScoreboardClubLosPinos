# Scoreboard en Vivo — Club Los Pinos (Rugby & Hockey)

Aplicación web **PWA en tiempo real** (Vue 3 + Vite + Pinia + Tailwind CSS v4 + Firebase) para mostrar y operar en vivo los resultados de partidos de **Rugby** y **Hockey** —tanto de **Local** como de **Visitante**—, con soporte para **operadores fijos por rol**, **PIN temporal por partido**, **Modo TV** y **API liviana para tablero electrónico LED (Arduino / ESP32)**.

Desarrollado originalmente por **Pablo Parola — Club Los Pinos** y publicado como software libre bajo licencia **MIT** para que cualquier club deportivo pueda adoptarlo y adaptarlo.

---

## Características principales

- **Multi-deporte con reglas reales:**
  - **Rugby (`M15` en adelante):** `M15`, `M16`, `M17`, `M19`, `Preintermedia B`, `Preintermedia A`, `Intermedia`, `Primera`, `Veteranos`. Tantos `+5 Try`, `+2 Conv`, `+3 Penal`, `+3 Drop`, `+7 Try Penal`, tarjetas Amarilla (10' Sin Bin) y Roja.
  - **Hockey (todas las divisiones):** `Décima` a `Quinta`, `Intermedia`, `Primera`, `Cuarta` y `Mamis`. Cuartos `Q1–Q4`, `ET`, `SO`, goles de Jugada / Córner Corto / Penal, tarjetas Verde (2'), Amarilla (5'/10') y Roja.
- **Local y Visitante:** cada partido indica `clubSide` (`home` / `away`) destacando automáticamente al club en el lado correcto.
- **Operación en cancha sin fricción:**
  - **Cuenta del Club (`/login`)**: Admins y Operadores Fijos (`op_rugby`, `op_hockey`, `op_general`) gestionados en `/admin/usuarios`.
  - **PIN Temporal de 6 dígitos (6 hs)**: permite delegar la planilla de un partido a un manager o padre por WhatsApp sin crear usuario; validado server-side en `firestore.rules` mediante Firebase Anonymous Auth (`match_sessions`), con revocación instantánea.
  - **Jugador/Dorsal optativo**: carga en 1 toque sin bloqueos, con edición posterior desde el mini historial y **Deshacer** atómico (`writeBatch`).
- **Reloj sincronizado con 0 escrituras/segundo:** calcula el cronómetro localmente a partir de `clockRunning`, `clockStartedAt` y `clockAccumulatedSec`.
- **Listo para tablero electrónico LED (Arduino / ESP32):** asignación de partido activo por cancha fija (`boards/{boardId}`) y serialización compacta JSON (`< 384 bytes`) / CSV (`< 80 bytes`).

---

## Stack Tecnológico

- **Frontend:** Vue 3, Vite 7, Pinia, Vue Router 4, Tailwind CSS v4, `vite-plugin-pwa`
- **Backend / Realtime:** Firebase Authentication (Email/Password + Anonymous) y Cloud Firestore (`onSnapshot`)
- **Testing:** Vitest (`tests/core/*` y `tests/stores/*`)
- **Metodología:** Spec-Driven Development (`openspec/`)

---

## Puesta en marcha para tu club

### 1. Clonar e instalar dependencias

```bash
git clone https://github.com/pparola/ScoreboardClubLosPinos.git
cd ScoreboardClubLosPinos
npm install
```

### 2. Configurar variables de entorno y proyecto Firebase

Copiá las plantillas de ejemplo (los archivos `.env` y `.firebaserc` están ignorados por Git para proteger tus credenciales):

```bash
cp .env.example .env
cp .firebaserc.example .firebaserc
```

Completá tus datos de Firebase Web App en `.env` (`VITE_FIREBASE_*` y `VITE_APP_URL`) y tu Project ID en `.firebaserc`. Si usás un sitio de Hosting propio, ajustá `"site"` en `firebase.json`.

### 3. Habilitar el primer Administrador

Seguí los 2 pasos de [DOCS/PRIMER_ADMIN_FIREBASE.md](DOCS/PRIMER_ADMIN_FIREBASE.md) para habilitar **Email/Password** y **Anonymous Auth** y dar de alta tu primer usuario administrador en Firestore.

### 4. Ejecutar en local y correr tests

```bash
npm run test      # Ejecuta la suite unitaria (Vitest)
npm run dev       # Levanta el servidor local de desarrollo
npm run build     # Genera el bundle de producción + PWA en dist/
```

### 5. Desplegar a Firebase

```bash
firebase deploy --only firestore:rules
firebase deploy --only hosting
```

---

## Documentación y Wireframe

- **Plan de arquitectura y roadmap:** [DOCS/PLAN_SCOREBOARD_LOS_PINOS.md](DOCS/PLAN_SCOREBOARD_LOS_PINOS.md)
- **Wireframe interactivo local (HTML autocontenido):** [DOCS/wireframes.html](DOCS/wireframes.html)
- **Especificaciones SDD:** `openspec/specs/` y `openspec/changes/archive/`

---

## Licencia

Distribuido bajo licencia **MIT** — ver [LICENSE](LICENSE).  
Autor original: **Pablo Parola — Club Los Pinos**.
