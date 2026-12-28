import { deleteApp, initializeApp } from 'firebase/app'
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut
} from 'firebase/auth'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db, firebaseConfig } from '@/firebase/client.js'
import { USER_ROLES } from '@/core/catalog.js'
import { isValidPinFormat } from '@/core/pin.js'

export function mapAuthError(err) {
  const code = err?.code || ''
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Correo o contraseña incorrectos.'
  }
  if (code === 'auth/invalid-email') return 'El formato del correo electrónico no es válido.'
  if (code === 'auth/too-many-requests') return 'Demasiados intentos. Esperá unos minutos e intentá de nuevo.'
  if (code === 'auth/email-already-in-use') return 'Ese correo ya tiene una cuenta registrada en Firebase Auth.'
  if (code === 'auth/operation-not-allowed') {
    return 'Este método de ingreso no está habilitado todavía en Firebase Console (Auth).'
  }
  if (code === 'permission-denied') {
    return 'PIN inválido, vencido o revocado por Administración.'
  }
  return err?.message || 'Ocurrió un error al autenticar. Intentá nuevamente.'
}

export function subscribeAuthState(callback) {
  return onAuthStateChanged(auth, callback)
}

export async function fetchStaffProfile(uid) {
  if (!uid) return null

  let userSnap = null
  let adminSnap = null
  let firstErr = null

  try {
    userSnap = await getDoc(doc(db, 'users', uid))
  } catch (err) {
    firstErr = err
  }

  try {
    adminSnap = await getDoc(doc(db, 'admins', uid))
  } catch (err) {
    if (!firstErr) firstErr = err
  }

  const isBootstrapAdmin = Boolean(adminSnap?.exists())

  if (userSnap?.exists()) {
    const data = userSnap.data()
    return {
      uid,
      name: data.name || data.email || 'Usuario Club',
      email: data.email || '',
      role: isBootstrapAdmin ? USER_ROLES.ADMIN : data.role,
      scope: data.scope || (isBootstrapAdmin ? 'Control total' : ''),
      active: isBootstrapAdmin ? true : data.active !== false
    }
  }

  if (isBootstrapAdmin) {
    return {
      uid,
      name: 'Administrador',
      email: auth.currentUser?.email || '',
      role: USER_ROLES.ADMIN,
      scope: 'Control total',
      active: true
    }
  }

  if (firstErr) {
    const code = firstErr?.code || ''
    if (code === 'permission-denied') {
      const err = new Error('Firestore rechazó la lectura del perfil (verificá que las firestore.rules estén desplegadas).')
      err.code = 'app/firestore-denied'
      throw err
    }
    const err = new Error(`No se pudo consultar Firestore (${code || 'sin conexión'}). Verificá que Cloud Firestore esté habilitado en Firebase Console.`)
    err.code = 'app/firestore-error'
    throw err
  }

  return null
}

export async function loginWithEmail(email, password) {
  const cred = await signInWithEmailAndPassword(auth, String(email || '').trim(), String(password || ''))
  const profile = await fetchStaffProfile(cred.user.uid)

  if (!profile) {
    await signOut(auth)
    const err = new Error('Tu cuenta no tiene un perfil habilitado en el sistema. Pedile acceso a un Administrador.')
    err.code = 'app/no-profile'
    throw err
  }

  if (!profile.active) {
    await signOut(auth)
    const err = new Error('Tu cuenta está suspendida. Contactá a un Administrador del club.')
    err.code = 'app/account-suspended'
    throw err
  }

  return { user: cred.user, profile }
}

export async function sendPasswordRecovery(email) {
  const clean = String(email || '').trim()
  if (!clean || !clean.includes('@')) {
    throw new Error('Ingresá un correo electrónico válido para recuperar tu contraseña.')
  }
  await sendPasswordResetEmail(auth, clean)
}

export async function logoutCurrentUser() {
  await signOut(auth)
}

/**
 * Unlocks a single match using a 6-digit temporary PIN via Firebase Anonymous Auth.
 * Security is enforced server-side by `firestore.rules` on `match_sessions/{matchId}_{uid}`.
 */
export async function unlockMatchWithPin(matchId, pin) {
  const cleanMatchId = String(matchId || '').trim()
  const cleanPin = String(pin || '').trim()

  if (!cleanMatchId) {
    throw new Error('Seleccioná un partido válido.')
  }
  if (!isValidPinFormat(cleanPin)) {
    throw new Error('El PIN temporal debe tener exactamente 6 dígitos numéricos.')
  }

  let currentUser = auth.currentUser
  if (!currentUser) {
    const anonCred = await signInAnonymously(auth)
    currentUser = anonCred.user
  }

  const sessionId = `${cleanMatchId}_${currentUser.uid}`
  await setDoc(doc(db, 'match_sessions', sessionId), {
    matchId: cleanMatchId,
    uid: currentUser.uid,
    pin: cleanPin,
    createdAt: serverTimestamp()
  })

  return { sessionId, uid: currentUser.uid, matchId: cleanMatchId }
}

function generateTempPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$'
  let out = ''
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    const arr = new Uint32Array(20)
    globalThis.crypto.getRandomValues(arr)
    for (let i = 0; i < arr.length; i += 1) {
      out += chars[arr[i] % chars.length]
    }
    return out
  }
  for (let i = 0; i < 20; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)]
  }
  return out
}

/**
 * Creates a Firebase Auth user using a secondary App instance so the Admin stays signed in,
 * writes the profile in `users/{uid}`, and emails a password-setup link.
 */
export async function createStaffUserAccount({ name, email, role, scope }) {
  const cleanName = String(name || '').trim()
  const cleanEmail = String(email || '').trim().toLowerCase()
  if (!cleanName || !cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Completá nombre y un correo electrónico válido.')
  }

  const secondaryName = `staff-creator-${Date.now()}`
  const secondaryApp = initializeApp(firebaseConfig, secondaryName)
  const secondaryAuth = getAuth(secondaryApp)

  try {
    const cred = await createUserWithEmailAndPassword(secondaryAuth, cleanEmail, generateTempPassword())
    const newUid = cred.user.uid

    await setDoc(doc(db, 'users', newUid), {
      name: cleanName,
      email: cleanEmail,
      role,
      scope: String(scope || '').trim(),
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })

    await sendPasswordResetEmail(secondaryAuth, cleanEmail)
    await signOut(secondaryAuth)

    return { uid: newUid, name: cleanName, email: cleanEmail, role, scope, active: true }
  } finally {
    await deleteApp(secondaryApp).catch(() => {})
  }
}
