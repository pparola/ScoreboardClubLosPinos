import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc
} from 'firebase/firestore'
import { db } from '@/firebase/client.js'
import { USER_ROLES } from '@/core/catalog.js'

export function countActiveAdmins(users) {
  return (users || []).filter((u) => u.role === USER_ROLES.ADMIN && u.active === true).length
}

export function canModifyAdminAccount(users, targetUid, { nextRole = null, nextActive = null, deleting = false } = {}) {
  const target = (users || []).find((u) => u.uid === targetUid || u.id === targetUid)
  if (!target) return { allowed: false, reason: 'Usuario no encontrado.' }

  const isCurrentlyActiveAdmin = target.role === USER_ROLES.ADMIN && target.active === true
  if (!isCurrentlyActiveAdmin) return { allowed: true, reason: '' }

  const wouldLoseAdmin =
    deleting ||
    (nextRole !== null && nextRole !== USER_ROLES.ADMIN) ||
    (nextActive !== null && nextActive === false)

  if (wouldLoseAdmin && countActiveAdmins(users) <= 1) {
    return {
      allowed: false,
      reason: 'Debe quedar al menos un Administrador activo en el sistema.'
    }
  }

  return { allowed: true, reason: '' }
}

export function subscribeStaffUsers(onUpdate, onError) {
  const q = query(collection(db, 'users'), orderBy('name', 'asc'))
  return onSnapshot(
    q,
    (snap) => onUpdate(snap.docs.map((d) => ({ uid: d.id, id: d.id, ...d.data() }))),
    (err) => onError && onError(err)
  )
}

export async function updateStaffUser(uid, patch) {
  await updateDoc(doc(db, 'users', uid), {
    ...patch,
    updatedAt: serverTimestamp()
  })
}

export async function deleteStaffUser(uid) {
  await deleteDoc(doc(db, 'users', uid))
}
