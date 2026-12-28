<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore.js'

const authStore = useAuthStore()
const router = useRouter()
const route = useRoute()

const roleLabel = computed(() => {
  if (!authStore.profile) return ''
  const map = {
    admin: 'Admin',
    op_rugby: 'Op. Rugby',
    op_hockey: 'Op. Hockey',
    op_general: 'Op. General'
  }
  return map[authStore.profile.role] || 'Staff'
})

async function handleSignOut() {
  await authStore.signOutUser()
  router.push('/login')
}
</script>

<template>
  <header class="sticky top-0 z-40 border-b-2 border-[#16a34a] bg-[#06180f] text-white shadow">
    <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
      <RouterLink to="/" class="flex items-center gap-2.5 no-underline">
        <div
          class="grid h-8 w-8 place-items-center rounded-lg border border-white/50 bg-gradient-to-br from-[#16a34a] to-[#14452b] text-xs font-black text-white"
        >
          LP
        </div>
        <div class="leading-tight">
          <div class="text-sm font-extrabold tracking-tight text-white">Club Los Pinos · En Vivo</div>
          <div class="text-[11px] text-emerald-200/90">Scoreboard Rugby &amp; Hockey</div>
        </div>
      </RouterLink>

      <nav class="flex flex-wrap items-center gap-1.5 text-xs font-bold">
        <RouterLink
          to="/"
          class="rounded-full px-3 py-1.5 transition"
          :class="route.path === '/' ? 'bg-[#16a34a] text-white' : 'bg-white/10 text-emerald-100 hover:bg-white/20'"
        >
          Tablero
        </RouterLink>

        <RouterLink
          v-if="authStore.isStaff"
          to="/operador"
          class="rounded-full px-3 py-1.5 transition"
          :class="route.path.startsWith('/operador') ? 'bg-[#16a34a] text-white' : 'bg-white/10 text-emerald-100 hover:bg-white/20'"
        >
          Operador
        </RouterLink>

        <RouterLink
          v-if="authStore.isAdmin"
          to="/admin"
          class="rounded-full px-3 py-1.5 transition"
          :class="route.path === '/admin' ? 'bg-[#16a34a] text-white' : 'bg-white/10 text-emerald-100 hover:bg-white/20'"
        >
          Admin
        </RouterLink>

        <RouterLink
          v-if="authStore.isAdmin"
          to="/admin/usuarios"
          class="rounded-full px-3 py-1.5 transition"
          :class="route.path === '/admin/usuarios' ? 'bg-[#16a34a] text-white' : 'bg-white/10 text-emerald-100 hover:bg-white/20'"
        >
          Usuarios
        </RouterLink>

        <template v-if="authStore.isStaff">
          <span class="hidden rounded-full border border-emerald-400/30 bg-emerald-950/70 px-2.5 py-1 text-[11px] text-emerald-200 sm:inline">
            {{ authStore.profile.name }} · {{ roleLabel }}
          </span>
          <button
            type="button"
            class="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-white transition hover:bg-red-600/80"
            @click="handleSignOut"
          >
            Salir
          </button>
        </template>

        <RouterLink
          v-else
          to="/login"
          class="rounded-full border border-emerald-400/50 bg-emerald-700/80 px-3 py-1.5 text-white transition hover:bg-emerald-600"
        >
          Staff / PIN
        </RouterLink>
      </nav>
    </div>
  </header>
</template>
