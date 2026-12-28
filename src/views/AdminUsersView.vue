<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import AppTopBar from '@/components/AppTopBar.vue'
import { USER_ROLES } from '@/core/catalog.js'
import { useUsersStore } from '@/stores/usersStore.js'

const usersStore = useUsersStore()

const search = ref('')
const roleFilter = ref('all')
const newName = ref('')
const newEmail = ref('')
const newRole = ref(USER_ROLES.OP_RUGBY)
const newScope = ref('Rugby · Todas (M15+)')
const feedbackOk = ref('')
const feedbackErr = ref('')

const ROLE_META = {
  admin: { label: 'Admin', cls: 'bg-[#0c2b1a] text-white' },
  op_rugby: { label: 'Op. Rugby', cls: 'bg-emerald-100 text-[#14452b]' },
  op_hockey: { label: 'Op. Hockey', cls: 'bg-blue-100 text-blue-700' },
  op_general: { label: 'Op. General', cls: 'bg-teal-100 text-teal-800' }
}

const scopeOptions = computed(() => {
  if (newRole.value === USER_ROLES.ADMIN) return ['Control total']
  if (newRole.value === USER_ROLES.OP_GENERAL) return ['Rugby y Hockey (Todas)']
  if (newRole.value === USER_ROLES.OP_RUGBY) {
    return ['Rugby · Todas (M15+)', 'Rugby · Plantel Superior', 'Rugby · Juveniles (M15–M19)', 'Rugby · Veteranos']
  }
  return ['Hockey · Todas', 'Hockey · Menores (10ma a 5ta)', 'Hockey · Plantel Superior / Mamis']
})

const kpis = computed(() => {
  const total = usersStore.users.length
  const admins = usersStore.users.filter((u) => u.role === USER_ROLES.ADMIN).length
  const active = usersStore.users.filter((u) => u.active).length
  return { total, admins, operators: total - admins, active }
})

const filteredUsers = computed(() => {
  const q = search.value.trim().toLowerCase()
  return usersStore.users.filter((u) => {
    const roleOk = roleFilter.value === 'all' || u.role === roleFilter.value
    const queryOk = !q || (u.name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q)
    return roleOk && queryOk
  })
})

onMounted(() => {
  usersStore.startUsersFeed()
})

onUnmounted(() => {
  usersStore.stopUsersFeed()
})

function onNewRoleChange() {
  newScope.value = scopeOptions.value[0] || ''
}

function initialsOf(name) {
  return String(name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
}

async function handleCreateUser() {
  feedbackOk.value = ''
  feedbackErr.value = ''
  if (!newName.value.trim() || !newEmail.value.includes('@')) {
    feedbackErr.value = 'Completá nombre completo y un correo electrónico válido.'
    return
  }
  try {
    const created = await usersStore.createUser({
      name: newName.value,
      email: newEmail.value,
      role: newRole.value,
      scope: newScope.value
    })
    newName.value = ''
    newEmail.value = ''
    feedbackOk.value = `Usuario ${created.name} creado. Se envió un correo a ${created.email} para definir su contraseña.`
  } catch (err) {
    feedbackErr.value = usersStore.error || err?.message || 'No se pudo crear el usuario.'
  }
}

async function handleRoleChange(user, nextRole) {
  feedbackOk.value = ''
  feedbackErr.value = ''
  try {
    await usersStore.changeRole(user.uid, nextRole)
    feedbackOk.value = `Rol de ${user.name} actualizado.`
  } catch (err) {
    feedbackErr.value = err?.message || usersStore.error
  }
}

async function handleToggleActive(user) {
  feedbackOk.value = ''
  feedbackErr.value = ''
  try {
    await usersStore.setUserActive(user.uid, !user.active)
    feedbackOk.value = user.active ? `Usuario ${user.name} suspendido.` : `Usuario ${user.name} reactivado.`
  } catch (err) {
    feedbackErr.value = err?.message || usersStore.error
  }
}

async function handleResetPassword(user) {
  feedbackOk.value = ''
  feedbackErr.value = ''
  try {
    await usersStore.sendResetToUser(user.email)
    feedbackOk.value = `Link de restablecimiento de clave enviado a ${user.email}.`
  } catch (err) {
    feedbackErr.value = usersStore.error || err?.message
  }
}

async function handleRemoveUser(user) {
  feedbackOk.value = ''
  feedbackErr.value = ''
  try {
    await usersStore.removeUser(user.uid)
    feedbackOk.value = `Usuario ${user.name} eliminado del padrón.`
  } catch (err) {
    feedbackErr.value = err?.message || usersStore.error
  }
}
</script>

<template>
  <div class="min-h-screen bg-[#e9eff0] pb-12">
    <AppTopBar />

    <main class="mx-auto max-w-6xl px-4 pt-6">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-extrabold text-[#0c2b1a]">Administrar Usuarios y Roles</h1>
          <p class="text-xs text-slate-500">
            Alta de administradores y operadores fijos de Rugby/Hockey. Para colaboradores eventuales, usá PIN Temporal en Admin.
          </p>
        </div>
        <RouterLink
          to="/admin"
          class="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-extrabold text-[#0c2b1a] shadow-sm transition hover:bg-slate-50"
        >
          ← Volver a Fixture y Arduino
        </RouterLink>
      </div>

      <div class="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <!-- Columna izquierda: Padrón -->
        <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div class="mb-3 flex items-center justify-between">
            <h2 class="text-base font-extrabold text-[#0c2b1a]">Usuarios Habilitados</h2>
            <span class="rounded-full bg-[#0c2b1a] px-2.5 py-0.5 text-[11px] font-bold text-white">Solo Admin</span>
          </div>

          <!-- KPIs -->
          <div class="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div class="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-center">
              <div class="text-xl font-black text-[#0c2b1a]">{{ kpis.total }}</div>
              <div class="text-[11px] font-bold text-slate-500">Total</div>
            </div>
            <div class="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-center">
              <div class="text-xl font-black text-[#0c2b1a]">{{ kpis.admins }}</div>
              <div class="text-[11px] font-bold text-slate-500">Admins</div>
            </div>
            <div class="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-center">
              <div class="text-xl font-black text-[#0c2b1a]">{{ kpis.operators }}</div>
              <div class="text-[11px] font-bold text-slate-500">Operadores</div>
            </div>
            <div class="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-center">
              <div class="text-xl font-black text-[#16a34a]">{{ kpis.active }}</div>
              <div class="text-[11px] font-bold text-slate-500">Activos</div>
            </div>
          </div>

          <!-- Filtros -->
          <div class="mb-3 flex flex-wrap gap-2">
            <input
              v-model="search"
              type="text"
              placeholder="Buscar por nombre o email..."
              class="min-w-[180px] flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <div class="flex flex-wrap gap-1">
              <button
                v-for="item in [
                  { id: 'all', label: 'Todos' },
                  { id: 'admin', label: 'Admin' },
                  { id: 'op_rugby', label: 'Op. Rugby' },
                  { id: 'op_hockey', label: 'Op. Hockey' },
                  { id: 'op_general', label: 'Op. General' }
                ]"
                :key="item.id"
                type="button"
                class="rounded-full px-3 py-1 text-xs font-bold transition"
                :class="
                  roleFilter === item.id
                    ? 'bg-[#166534] text-white'
                    : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                "
                @click="roleFilter = item.id"
              >
                {{ item.label }}
              </button>
            </div>
          </div>

          <div
            v-if="feedbackOk"
            class="mb-3 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-[#0c2b1a]"
          >
            {{ feedbackOk }}
          </div>
          <div
            v-if="feedbackErr"
            class="mb-3 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-800"
          >
            {{ feedbackErr }}
          </div>

          <div v-if="usersStore.loading" class="py-6 text-center text-xs text-slate-500">Cargando usuarios...</div>
          <div v-else-if="!filteredUsers.length" class="py-6 text-center text-xs text-slate-500">
            No se encontraron usuarios con ese filtro.
          </div>

          <div v-else class="space-y-2.5">
            <div
              v-for="u in filteredUsers"
              :key="u.uid"
              class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
              :class="!u.active ? 'bg-slate-50 opacity-70' : 'bg-white'"
            >
              <div class="flex min-w-[210px] flex-1 items-center gap-3">
                <div class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#14452b] text-xs font-black text-white">
                  {{ initialsOf(u.name) }}
                </div>
                <div>
                  <div class="flex flex-wrap items-center gap-1.5 text-sm font-extrabold text-slate-900">
                    <span>{{ u.name }}</span>
                    <span
                      class="rounded-full px-2 py-0.5 text-[10.5px] font-bold"
                      :class="(ROLE_META[u.role] || ROLE_META.op_general).cls"
                    >
                      {{ (ROLE_META[u.role] || ROLE_META.op_general).label }}
                    </span>
                    <span
                      class="rounded-full px-2 py-0.5 text-[10.5px] font-bold"
                      :class="u.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'"
                    >
                      {{ u.active ? 'Activo' : 'Suspendido' }}
                    </span>
                  </div>
                  <div class="text-xs text-slate-500">{{ u.email }}</div>
                  <div v-if="u.scope" class="text-[11px] text-slate-500">Alcance: <strong>{{ u.scope }}</strong></div>
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-1.5">
                <select
                  :value="u.role"
                  :disabled="usersStore.busy"
                  class="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold"
                  @change="handleRoleChange(u, $event.target.value)"
                >
                  <option value="admin">Admin</option>
                  <option value="op_rugby">Op. Rugby</option>
                  <option value="op_hockey">Op. Hockey</option>
                  <option value="op_general">Op. General</option>
                </select>
                <button
                  type="button"
                  :disabled="usersStore.busy"
                  class="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  title="Enviar link de restablecimiento de clave"
                  @click="handleResetPassword(u)"
                >
                  🔑 Clave
                </button>
                <button
                  type="button"
                  :disabled="usersStore.busy"
                  class="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  @click="handleToggleActive(u)"
                >
                  {{ u.active ? 'Suspender' : 'Activar' }}
                </button>
                <button
                  type="button"
                  :disabled="usersStore.busy"
                  class="rounded-lg border border-red-200 px-2 py-1 text-xs font-bold text-red-600 hover:bg-red-50"
                  title="Eliminar usuario"
                  @click="handleRemoveUser(u)"
                >
                  🗑
                </button>
              </div>
            </div>
          </div>
        </section>

        <!-- Columna derecha: Alta + Matriz de permisos -->
        <div class="space-y-5">
          <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 class="mb-3 text-base font-extrabold text-[#0c2b1a]">+ Alta / Invitar Usuario</h2>
            <form class="space-y-3" @submit.prevent="handleCreateUser">
              <div>
                <label class="mb-1 block text-xs font-bold text-slate-500">Nombre y Apellido *</label>
                <input
                  v-model="newName"
                  type="text"
                  placeholder="Ej: Martín Fernández"
                  class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label class="mb-1 block text-xs font-bold text-slate-500">Correo electrónico *</label>
                <input
                  v-model="newEmail"
                  type="email"
                  placeholder="operador@clublospinos.com.ar"
                  class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div class="grid gap-3 sm:grid-cols-2">
                <div>
                  <label class="mb-1 block text-xs font-bold text-slate-500">Rol</label>
                  <select
                    v-model="newRole"
                    class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    @change="onNewRoleChange"
                  >
                    <option value="op_rugby">Operador Rugby</option>
                    <option value="op_hockey">Operador Hockey</option>
                    <option value="op_general">Operador General</option>
                    <option value="admin">Administrador</option>
                  </select>
                </div>

                <div>
                  <label class="mb-1 block text-xs font-bold text-slate-500">Alcance</label>
                  <select v-model="newScope" class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
                    <option v-for="opt in scopeOptions" :key="opt" :value="opt">{{ opt }}</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                :disabled="usersStore.busy"
                class="w-full rounded-xl bg-[#166534] px-4 py-2.5 text-sm font-extrabold text-white shadow transition hover:bg-[#14452b] disabled:opacity-50"
              >
                {{ usersStore.busy ? 'Creando cuenta...' : '+ Crear usuario y enviar correo de activación' }}
              </button>
            </form>
            <p class="mt-2.5 text-[11.5px] leading-relaxed text-slate-500">
              La cuenta se crea con una instancia secundaria de Firebase Auth (no cierra tu sesión de Admin) y envía automáticamente el correo para que el usuario defina su clave.
            </p>
          </section>

          <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 class="mb-2.5 text-sm font-extrabold text-[#0c2b1a]">Matriz de Permisos (Firestore Rules)</h2>
            <table class="w-full border-collapse text-left text-xs">
              <thead>
                <tr class="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                  <th class="py-1.5">Perfil</th>
                  <th class="py-1.5">Partidos</th>
                  <th class="py-1.5">Operar</th>
                  <th class="py-1.5">Usuarios/LED</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr>
                  <td class="py-2 font-bold">Admin</td>
                  <td class="py-2">Crea / edita / PIN</td>
                  <td class="py-2">Todos</td>
                  <td class="py-2">Sí (total)</td>
                </tr>
                <tr>
                  <td class="py-2 font-bold text-[#14452b]">Op. Rugby</td>
                  <td class="py-2">Solo lectura</td>
                  <td class="py-2">Rugby (M15+)</td>
                  <td class="py-2">No</td>
                </tr>
                <tr>
                  <td class="py-2 font-bold text-blue-700">Op. Hockey</td>
                  <td class="py-2">Solo lectura</td>
                  <td class="py-2">Hockey (Todas)</td>
                  <td class="py-2">No</td>
                </tr>
                <tr>
                  <td class="py-2 font-bold text-teal-800">Op. General</td>
                  <td class="py-2">Solo lectura</td>
                  <td class="py-2">Ambos</td>
                  <td class="py-2">No</td>
                </tr>
                <tr>
                  <td class="py-2 font-bold text-amber-800">PIN Temporal</td>
                  <td class="py-2">Sin cuenta</td>
                  <td class="py-2">Solo 1 partido</td>
                  <td class="py-2">No (6 hs)</td>
                </tr>
              </tbody>
            </table>
          </section>
        </div>
      </div>
    </main>
  </div>
</template>
