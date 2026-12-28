import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
}

export const firebaseApp = initializeApp(firebaseConfig)
export const auth = getAuth(firebaseApp)

const configuredDatabaseId = (import.meta.env.VITE_FIREBASE_DATABASE_ID || '').trim()
const isDefaultDb =
  !configuredDatabaseId ||
  configuredDatabaseId.toLowerCase() === 'default' ||
  configuredDatabaseId.toLowerCase() === '(default)'

export const db = isDefaultDb
  ? getFirestore(firebaseApp)
  : getFirestore(firebaseApp, configuredDatabaseId)

export const APP_PUBLIC_URL =
  (import.meta.env.VITE_APP_URL || '').trim() ||
  (typeof window !== 'undefined' ? window.location.origin : 'https://lospinos-vivo.web.app')
