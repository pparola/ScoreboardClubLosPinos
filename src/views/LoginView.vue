<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore.js'
import { useMatchesStore } from '@/stores/matchesStore.js'
import { getPostLoginDestination } from '@/router/guards.js'

const authStore = useAuthStore()
const matchesStore = useMatchesStore()
const router = useRouter()

const mode = ref('account')
const email = ref('')
const password = ref('')
const showPassword = ref(false)
const selectedMatchId = ref('')
const pinCode = ref('')
const feedbackOk = ref('')
const feedbackErr = ref('')

const availableMatches = computed(() =>
  matchesStore.matches.filter((m) => m.status !== 'finished')
)

onMounted(() => {
  matchesStore.startMatchesFeed()
})

onUnmounted(() => {
  // Feed may remain shared; no forced stop needed if navigating to operator/admin
})

function switchMode(next) {
  mode.value = next
  feedbackOk.value = ''
  feedbackErr.value = ''
  if (next === 'pin' && !selectedMatchId.value && availableMatches.value.length) {
    selectedMatchId.value = availableMatches.value[0].id
  }
}

async function submitStaffLogin() {
  feedbackOk.value = ''
  feedbackErr.value = ''
  if (!email.value.trim() || !password.value) {
    feedbackErr.value = 'Completá tu correo electrónico y contraseña.'
    return
  }
  try {
    const profile = await authStore.signInStaff(email.value, password.value)
    router.push(getPostLoginDestination(profile.role))
  } catch {
    feedbackErr.value = authStore.error || 'No se pudo iniciar sesión.'
  }
}

async function handlePasswordReset() {
  feedbackOk.value = ''
  feedbackErr.value = ''
  if (!email.value.trim() || !email.value.includes('@')) {
    feedbackErr.value = 'Escribí primero tu correo electrónico para enviarte el link de recuperación.'
    return
  }
  try {
    await authStore.requestPasswordReset(email.value)
    feedbackOk.value = `Enviamos un correo de recuperación a ${email.value.trim()}.`
  } catch {
    feedbackErr.value = authStore.error || 'No se pudo enviar el correo de recuperación.'
  }
}

async function submitPinLogin() {
  feedbackOk.value = ''
  feedbackErr.value = ''
  const targetId = selectedMatchId.value || availableMatches.value[0]?.id || ''
  if (!targetId) {
    feedbackErr.value = 'No hay partidos activos o programados seleccionados.'
    return
  }
  try {
    await authStore.signInWithPin(targetId, pinCode.value)
    router.push(`/operador/${targetId}`)
  } catch {
    feedbackErr.value = authStore.error || 'PIN inválido, vencido o revocado.'
  }
}
</script>

<template>
  <div class="flex min-h-screen flex-col items-center justify-center bg-[#e9eff0] px-4 py-8">
    <div class="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-slate-50 shadow-xl">
      <!-- Header Club Los Pinos -->
      <div class="bg-gradient-to-br from-[#0c2b1a] to-[#166534] px-5 py-5 text-white">
        <div class="flex items-center justify-between gap-2">
          <RouterLink
            to="/"
            class="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/25"
          >
            ← Tablero Público
          </RouterLink>
          <span class="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-extrabold text-[#14452b]">
            SOLO STAFF / PIN
          </span>
        </div>

        <div class="mt-4 flex items-center gap-3">
          <div
            class="grid h-11 w-11 place-items-center rounded-xl border border-white/50 bg-gradient-to-br from-[#16a34a] to-[#14452b] text-lg font-black"
          >
            LP
          </div>
          <div>
            <h1 class="text-lg font-extrabold leading-tight">Scoreboard Club Los Pinos</h1>
            <p class="text-xs text-emerald-100">Ingresá para operar partidos o administrar el club</p>
          </div>
        </div>
      </div>

      <!-- Body -->
      <div class="space-y-4 p-5">
        <!-- Switcher dual -->
        <div class="grid grid-cols-2 gap-1 rounded-xl bg-slate-200/80 p-1">
          <button
            type="button"
            class="rounded-lg px-3 py-2 text-xs font-extrabold transition"
            :class="mode === 'account' ? 'bg-white text-[#0c2b1a] shadow-sm' : 'text-slate-600'"
            @click="switchMode('account')"
          >
            👤 Cuenta del Club
          </button>
          <button
            type="button"
            class="rounded-lg px-3 py-2 text-xs font-extrabold transition"
            :class="mode === 'pin' ? 'bg-white text-[#0c2b1a] shadow-sm' : 'text-slate-600'"
            @click="switchMode('pin')"
          >
            🔑 PIN Temporal
          </button>
        </div>

        <!-- Feedback inline -->
        <div
          v-if="feedbackOk"
          class="rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-[#0c2b1a]"
        >
          {{ feedbackOk }}
        </div>
        <div
          v-if="feedbackErr"
          class="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800"
        >
          {{ feedbackErr }}
        </div>

        <!-- Formulario Cuenta del Club -->
        <form
          v-if="mode === 'account'"
          class="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          @submit.prevent="submitStaffLogin"
        >
          <div class="text-sm font-extrabold text-[#0c2b1a]">Administradores y Operadores Fijos</div>

          <div>
            <label for="login-email" class="mb-1 block text-xs font-bold text-slate-500">Correo electrónico</label>
            <input
              id="login-email"
              v-model="email"
              type="email"
              autocomplete="email"
              placeholder="tu@clublospinos.com.ar"
              class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-[#16a34a] focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
          </div>

          <div>
            <label for="login-password" class="mb-1 block text-xs font-bold text-slate-500">Contraseña</label>
            <div class="flex gap-1.5">
              <input
                id="login-password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                placeholder="Ingresá tu clave"
                class="flex-1 rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-[#16a34a] focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
              <button
                type="button"
                class="rounded-xl border border-slate-300 px-3 text-sm text-slate-600 hover:bg-slate-100"
                @click="showPassword = !showPassword"
              >
                {{ showPassword ? '🙈' : '👁' }}
              </button>
            </div>
          </div>

          <div class="flex items-center justify-end text-xs">
            <button
              type="button"
              class="font-bold text-[#166534] hover:underline"
              @click="handlePasswordReset"
            >
              Olvidé mi clave
            </button>
          </div>

          <button
            type="submit"
            :disabled="authStore.loading"
            class="w-full rounded-xl bg-[#166534] px-4 py-3 text-sm font-extrabold text-white shadow transition hover:bg-[#14452b] disabled:opacity-50"
          >
            {{ authStore.loading ? 'Ingresando...' : 'Iniciar Sesión' }}
          </button>
        </form>

        <!-- Formulario PIN Temporal -->
        <form
          v-else
          class="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          @submit.prevent="submitPinLogin"
        >
          <div class="text-sm font-extrabold text-[#0c2b1a]">Operador Invitado con PIN de 6 dígitos</div>
          <p class="text-xs leading-relaxed text-slate-500">
            No necesitás cuenta. Elegí el partido que vas a planillar e ingresá el PIN temporal compartido por Administración.
          </p>

          <div>
            <label for="pin-match" class="mb-1 block text-xs font-bold text-slate-500">Partido asignado</label>
            <select
              id="pin-match"
              v-model="selectedMatchId"
              class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-[#16a34a] focus:outline-none"
            >
              <option v-if="!availableMatches.length" value="">No hay partidos activos o programados</option>
              <option v-for="m in availableMatches" :key="m.id" :value="m.id">
                {{ m.sport === 'rugby' ? '🏉' : '🏑' }} {{ m.category }} · {{ m.homeTeam }} vs {{ m.awayTeam }}
              </option>
            </select>
          </div>

          <div>
            <label for="pin-code" class="mb-1 block text-xs font-bold text-slate-500">PIN temporal (6 dígitos)</label>
            <input
              id="pin-code"
              v-model="pinCode"
              type="text"
              inputmode="numeric"
              maxlength="6"
              placeholder="000000"
              class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-center font-mono text-2xl font-black tracking-[0.28em] text-[#0c2b1a] focus:border-[#16a34a] focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
          </div>

          <button
            type="submit"
            :disabled="authStore.loading || !availableMatches.length"
            class="w-full rounded-xl bg-[#16a34a] px-4 py-3 text-sm font-extrabold text-white shadow transition hover:bg-[#15803d] disabled:opacity-50"
          >
            {{ authStore.loading ? 'Validando PIN...' : 'Validar PIN e Ir a Cancha' }}
          </button>
        </form>

        <div class="pt-1 text-center text-xs text-slate-500">
          ¿Solo querés ver los resultados en vivo?<br />
          <RouterLink to="/" class="font-extrabold text-[#166534] hover:underline">
            No necesitás iniciar sesión — ir al Tablero Público
          </RouterLink>
        </div>
      </div>
    </div>
  </div>
</template>
