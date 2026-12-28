import { createRouter, createWebHistory } from 'vue-router'
import PlaceholderView from '@/views/PlaceholderView.vue'
import LoginView from '@/views/LoginView.vue'
import AdminView from '@/views/AdminView.vue'
import AdminUsersView from '@/views/AdminUsersView.vue'
import OperatorView from '@/views/OperatorView.vue'
import { evaluateRouteAccess } from '@/router/guards.js'
import { useAuthStore } from '@/stores/authStore.js'

const routes = [
  {
    path: '/',
    name: 'public-board',
    component: PlaceholderView,
    meta: { title: 'Tablero en Vivo', phase: 'Fase 3', public: true }
  },
  {
    path: '/partido/:id',
    name: 'match-detail',
    component: PlaceholderView,
    meta: { title: 'Detalle de Partido', phase: 'Fase 3', public: true }
  },
  {
    path: '/tv/:id?',
    name: 'tv-mode',
    component: PlaceholderView,
    meta: { title: 'Modo TV / Quincho', phase: 'Fase 3', public: true }
  },
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: { title: 'Ingreso Staff / PIN', guestStaffOnly: true }
  },
  {
    path: '/operador/:id?',
    name: 'operator',
    component: OperatorView,
    meta: { title: 'Consola de Operador', operatorRoute: true }
  },
  {
    path: '/admin',
    name: 'admin',
    component: AdminView,
    meta: { title: 'Panel de Administración', requiresAdmin: true }
  },
  {
    path: '/admin/usuarios',
    name: 'admin-users',
    component: AdminUsersView,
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
