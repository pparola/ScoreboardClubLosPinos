import { createRouter, createWebHistory } from 'vue-router'
import { evaluateRouteAccess } from '@/router/guards.js'
import { useAuthStore } from '@/stores/authStore.js'

const routes = [
  {
    path: '/',
    name: 'public-board',
    component: () => import('@/views/PublicBoardView.vue'),
    meta: { title: 'Tablero en Vivo', public: true }
  },
  {
    path: '/partido/:id',
    name: 'match-detail',
    component: () => import('@/views/MatchDetailView.vue'),
    meta: { title: 'Detalle de Partido', public: true }
  },
  {
    path: '/tv/:id?',
    name: 'tv-mode',
    component: () => import('@/views/TvModeView.vue'),
    meta: { title: 'Modo TV / Quincho', public: true }
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/LoginView.vue'),
    meta: { title: 'Ingreso Staff / PIN', guestStaffOnly: true }
  },
  {
    path: '/operador/:id?',
    name: 'operator',
    component: () => import('@/views/OperatorView.vue'),
    meta: { title: 'Consola de Operador', operatorRoute: true }
  },
  {
    path: '/admin',
    name: 'admin',
    component: () => import('@/views/AdminView.vue'),
    meta: { title: 'Panel de Administración', requiresAdmin: true }
  },
  {
    path: '/admin/usuarios',
    name: 'admin-users',
    component: () => import('@/views/AdminUsersView.vue'),
    meta: { title: 'Administrar Usuarios', requiresAdmin: true }
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

router.beforeEach(async (to) => {
  const authStore = useAuthStore()
  if (!authStore.initialized) {
    await authStore.initAuth()
  }

  const redirect = evaluateRouteAccess({
    meta: to.meta,
    params: to.params,
    isAdmin: authStore.isAdmin,
    isStaff: authStore.isStaff,
    role: authStore.role
  })

  if (redirect && redirect !== to.path) {
    return { path: redirect }
  }
  return true
})

router.afterEach((to) => {
  const title = to.meta?.title
  document.title = title ? `${title} · Club Los Pinos` : 'Club Los Pinos · Scoreboard en Vivo'
})

export default router
