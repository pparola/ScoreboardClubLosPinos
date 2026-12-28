# Habilitar el Primer Administrador en Firebase (2 Pasos)

Para operar el proyecto Firebase por primera vez, solo necesitás hacer estos **2 pasos** una única vez en [Firebase Console](https://console.firebase.google.com/):

## Paso 1 — Habilitar métodos de ingreso y crear tu cuenta

1. Abrí **Authentication → Sign-in method** y habilitá:
   - **Email/Password** *(para Admins y Operadores Fijos)*
   - **Anonymous** *(para invitados en cancha con PIN temporal de 6 dígitos)*
2. En **Authentication → Users**, hacé clic en **Add user**, ingresá tu correo y contraseña, y **copiá el `User UID`** generado.

## Paso 2 — Registrar tu UID como Administrador en Firestore

1. Abrí **Firestore Database** (asegurate de estar en la base configurada en `VITE_FIREBASE_DATABASE_ID` del `.env`).
2. Creá el documento inicial en la colección `users` (y opcionalmente en `admins`):
   - **Colección:** `users`
   - **Document ID:** `<tu_User_UID>`
   - **Campos:**
     - `name` *(string)*: `"Pablo Parola"`
     - `email` *(string)*: `"tu@email.com"`
     - `role` *(string)*: `"admin"`
     - `scope` *(string)*: `"Control total"`
     - `active` *(boolean)*: `true`
   - *(Respaldo recomendado)* Creá también `admins/<tu_User_UID>` con el campo `active: true` (`boolean`).

¡Listo! A partir de ahí iniciás sesión en `/login` con tu correo y clave, y el resto de los administradores u operadores fijos los cargás directamente desde **`/admin/usuarios`** sin volver a entrar a Firebase Console.
