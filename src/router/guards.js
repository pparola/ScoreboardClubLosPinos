import { USER_ROLES } from '@/core/catalog.js'

/**
 * Pure route guard evaluation for role-based navigation and public/PIN routes.
 * Returns `null` when allowed, or a redirect path string when blocked.
 */
export function evaluateRouteAccess({ meta = {}, params = {}, isAdmin = false, isStaff = false, role = null }) {
  // Public routes never require auth
  if (meta.public) {
    return null
  }

  // Admin-only routes (/admin, /admin/usuarios)
  if (meta.requiresAdmin) {
    if (isAdmin) return null
    if (isStaff) return '/operador'
    return '/login'
  }

  // Operator route:
  // - `/operador/:id` is always reachable so guests can enter a 6-digit PIN inline.
  // - `/operador` without an `:id` requires active staff login (otherwise redirect to /login).
  if (meta.operatorRoute) {
    if (params.id) return null
    if (isAdmin || isStaff) return null
    return '/login'
  }

  // Login route: if already authenticated staff, send to their home console
  if (meta.guestStaffOnly && isStaff) {
    return role === USER_ROLES.ADMIN ? '/admin' : '/operador'
  }

  return null
}

export function getPostLoginDestination(role) {
  return role === USER_ROLES.ADMIN ? '/admin' : '/operador'
}
