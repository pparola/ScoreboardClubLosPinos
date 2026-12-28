<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppTopBar from '@/components/AppTopBar.vue'
import ClockTicker from '@/components/ClockTicker.vue'
import OperatorPad from '@/components/OperatorPad.vue'
import { PERIODS, SPORTS } from '@/core/catalog.js'
import { useAuthStore } from '@/stores/authStore.js'
import { filterOperableMatches, useMatchesStore } from '@/stores/matchesStore.js'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const matchesStore = useMatchesStore()

const pinInput = ref('')
const localError = ref('')
const localSuccess = ref('')

const routeMatchId = computed(() => String(route.params.id || ''))

const operableMatches = computed(() =>
  filterOperableMatches(matchesStore.matches, {
    isAdmin: authStore.isAdmin,
    role: authStore.role,
    pinMatches: authStore.unlockedPinMatches
  })
)

const match = computed(() => matchesStore.activeMatch)
const isUnlocked = computed(() => Boolean(match.value && authStore.canOperateMatch(match.value)))
const periods = computed(() => (match.value ? PERIODS[match.value.sport] || PERIODS.rugby : []))
const isRugby = computed(() => match.value?.sport === SPORTS.RUGBY)

const sessionBadge = computed(() => {
  if (authStore.isStaff && authStore.profile) {
    return `👤 ${authStore.profile.name}`
  }
  return '🔑 PIN Temporal Activo'
})

watch(
  routeMatchId,
  (id) => {
    localError.value = ''
    localSuccess.value = ''
    if (id) {
      matchesStore.watchMatch(id)
    } else {
      matchesStore.stopWatchMatch()
    }
  },
  { immediate: true }
)

onMounted(() => {
  matchesStore.startMatchesFeed()
})

onUnmounted(() => {
  matchesStore.stopWatchMatch()
})

function openMatch(id) {
  if (id) router.push(`/operador/${id}`)
}

async function handleUnlockPin() {
  localError.value = ''
  try {
    await authStore.signInWithPin(routeMatchId.value, pinInput.value)
    pinInput.value = ''
    localSuccess.value = 'PIN validado. Consola desbloqueada.'
  } catch {
    localError.value = authStore.error || 'PIN inválido, vencido o revocado.'
  }
}

async function handleClock(action, deltaSec = 0) {
  if (!match.value) return
  localError.value = ''
  try {
    await matchesStore.runClockAction(match.value, action, deltaSec)
  } catch {
    localError.value = matchesStore.error
  }
}

async function handlePeriod(nextPeriod) {
  if (!match.value) return
  localError.value = ''
  try {
    await matchesStore.setPeriod(match.value, nextPeriod)
  } catch {
    localError.value = matchesStore.error
  }
}

async function handleRecordEvent(payload) {
  if (!match.value) return
  localError.value = ''
  localSuccess.value = ''
  try {
    await matchesStore.addEvent(match.value, payload)
  } catch {
    localError.value = matchesStore.error
  }
}

async function handleUndo() {
  if (!match.value) return
  localError.value = ''
  try {
    await matchesStore.undoLast(match.value, matchesStore.activeEvents)
  } catch {
    localError.value = matchesStore.error
  }
}

async function handleEditPlayer({ eventId, playerName }) {
  if (!match.value) return
  localError.value = ''
  try {
    await matchesStore.editEventPlayerName(match.value.id, eventId, playerName)
  } catch {
    localError.value = matchesStore.error
  }
}
</script>

<template>
  <div class="min-h-screen bg-[#e9eff0] pb-12">
    <AppTopBar />

    <main class="mx-auto max-w-lg px-4 pt-5">
      <!-- Selector de partidos si el operador es Staff con múltiples partidos -->
      <div v-if="authStore.isStaff && operableMatches.length" class="mb-4">
        <label for="op-match-select" class="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">
          Cambiar partido habilitado
        </label>
        <select
          id="op-match-select"
          :value="routeMatchId"
          class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 shadow-sm focus:border-[#16a34a] focus:outline-none"
          @change="openMatch($event.target.value)"
        >
          <option value="">— Seleccioná un partido para operar —</option>
          <option v-for="m in operableMatches" :key="m.id" :value="m.id">
            {{ m.sport === 'rugby' ? '🏉' : '🏑' }} {{ m.category }} · {{ m.homeTeam }} {{ m.homeScore }}-{{ m.awayScore }} {{ m.awayTeam }} ({{ m.period }})
          </option>
        </select>
      </div>

      <!-- Sin ID seleccionado: listado táctil de partidos operables -->
      <section v-if="!routeMatchId" class="space-y-3">
        <h1 class="text-lg font-extrabold text-[#0c2b1a]">Tus partidos para operar</h1>

        <div v-if="matchesStore.loading" class="rounded-2xl bg-white p-6 text-center text-sm text-slate-500 shadow">
          Cargando partidos...
        </div>

        <div
          v-else-if="!operableMatches.length"
          class="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600 shadow"
        >
          No hay partidos cargados para tu deporte todavía.
          <div v-if="authStore.isAdmin" class="mt-3">
            <RouterLink to="/admin" class="inline-block rounded-xl bg-[#166534] px-4 py-2 text-xs font-bold text-white">
              Ir a crear partidos en Admin →
            </RouterLink>
          </div>
        </div>

        <button
          v-for="m in operableMatches"
          :key="m.id"
          type="button"
          class="w-full rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-[#16a34a]"
          @click="openMatch(m.id)"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-[#14452b]">
              {{ m.sport === 'rugby' ? '🏉 Rugby' : '🏑 Hockey' }} · {{ m.category }}
            </span>
            <span class="text-xs font-extrabold uppercase text-slate-500">{{ m.period }}</span>
          </div>
          <div class="mt-2 flex items-center justify-between text-base font-extrabold text-slate-900">
            <span>{{ m.homeTeam }}</span>
            <span class="rounded-lg bg-slate-900 px-3 py-1 font-mono text-white">{{ m.homeScore }} - {{ m.awayScore }}</span>
            <span>{{ m.awayTeam }}</span>
          </div>
        </button>
      </section>

      <!-- Partido inexistente / cargando -->
      <div
        v-else-if="!match"
        class="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600 shadow"
      >
        Cargando partido...
      </div>

      <!-- Gate de PIN temporal cuando el usuario no tiene permisos todavía -->
      <section
        v-else-if="!isUnlocked"
        class="rounded-2xl border border-slate-200 bg-white p-5 shadow-md"
      >
        <div class="text-base font-extrabold text-[#0c2b1a]">🔐 Acceso de Operador en Cancha</div>
        <p class="mt-1 text-xs leading-relaxed text-slate-600">
          Ingresá el <strong>PIN temporal de 6 dígitos</strong> compartido por Administración para operar
          <strong>{{ match.homeTeam }} vs {{ match.awayTeam }}</strong> ({{ match.category }}).
        </p>

        <div
          v-if="localError"
          class="mt-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800"
        >
          {{ localError }}
        </div>

        <form class="mt-4 space-y-3" @submit.prevent="handleUnlockPin">
          <input
            v-model="pinInput"
            type="text"
            inputmode="numeric"
            maxlength="6"
            placeholder="000000"
            class="w-full rounded-xl border border-slate-300 px-3 py-3 text-center font-mono text-2xl font-black tracking-[0.28em] text-[#0c2b1a] focus:border-[#16a34a] focus:outline-none focus:ring-2 focus:ring-emerald-200"
          />
          <button
            type="submit"
            :disabled="authStore.loading"
            class="w-full rounded-xl bg-[#166534] px-4 py-3 text-sm font-extrabold text-white shadow transition hover:bg-[#14452b] disabled:opacity-50"
          >
            {{ authStore.loading ? 'Validando PIN...' : 'Validar PIN e Ingresar' }}
          </button>
        </form>
      </section>

      <!-- Consola Activa Rugby / Hockey -->
      <section v-else class="space-y-3">
        <!-- Banners -->
        <div
          v-if="localSuccess"
          class="rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-[#0c2b1a]"
        >
          {{ localSuccess }}
        </div>
        <div
          v-if="localError"
          class="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-800"
        >
          {{ localError }}
        </div>

        <!-- Marcador + Reloj sincronizado -->
        <div class="rounded-2xl bg-[#06180f] p-4 text-center text-white shadow-lg">
          <div class="flex items-center justify-between gap-2 text-xs">
            <span class="font-bold text-emerald-300">{{ sessionBadge }} · {{ match.category }}</span>
            <button
              type="button"
              :disabled="matchesStore.busy"
              class="rounded-lg bg-white/15 px-3 py-1 font-bold text-white transition hover:bg-white/25 disabled:opacity-50"
              @click="handleClock(match.clockRunning ? 'pause' : 'start')"
            >
              {{ match.clockRunning ? '⏸ Pausar' : '▶ Iniciar' }}
            </button>
          </div>

          <div class="mt-1 text-4xl font-black tracking-wider text-[#4ade80]">
            <ClockTicker :match="match" />
          </div>

          <!-- Ajustes rápidos de reloj -->
          <div class="mt-2 flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              :disabled="matchesStore.busy"
              class="rounded-md border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold hover:bg-white/20"
              @click="handleClock('adjust', -60)"
            >
              -1m
            </button>
            <button
              type="button"
              :disabled="matchesStore.busy"
              class="rounded-md border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold hover:bg-white/20"
              @click="handleClock('adjust', -10)"
            >
              -10s
            </button>
            <button
              type="button"
              :disabled="matchesStore.busy"
              class="rounded-md border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold hover:bg-white/20"
              @click="handleClock('adjust', 10)"
            >
              +10s
            </button>
            <button
              type="button"
              :disabled="matchesStore.busy"
              class="rounded-md border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold hover:bg-white/20"
              @click="handleClock('adjust', 60)"
            >
              +1m
            </button>
          </div>

          <!-- Scores -->
          <div class="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <div>
              <div class="text-xs font-bold" :class="match.clubSide === 'home' ? 'text-[#4ade80]' : 'text-slate-200'">
                {{ match.homeTeam }}
              </div>
              <div class="font-mono text-4xl font-black">{{ match.homeScore }}</div>
            </div>
            <div class="text-lg opacity-40">—</div>
            <div>
              <div class="text-xs font-bold" :class="match.clubSide === 'away' ? 'text-[#4ade80]' : 'text-slate-200'">
                {{ match.awayTeam }}
              </div>
              <div class="font-mono text-4xl font-black">{{ match.awayScore }}</div>
            </div>
          </div>

          <!-- Desglose Rugby / Hockey + Tarjetas -->
          <div
            v-if="isRugby"
            class="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 font-mono text-[11px] text-slate-300"
          >
            <div class="flex flex-wrap items-center gap-1">
              <span>T:{{ match.breakdown?.home?.tries || 0 }} C:{{ match.breakdown?.home?.conversions || 0 }} P:{{ match.breakdown?.home?.penalties || 0 }} D:{{ match.breakdown?.home?.drops || 0 }}</span>
              <span v-if="match.cards?.homeYellow" class="rounded-full bg-yellow-400/20 px-1.5 text-yellow-300">🟨{{ match.cards.homeYellow }}</span>
              <span v-if="match.cards?.homeRed" class="rounded-full bg-red-500/25 px-1.5 text-red-300">🟥{{ match.cards.homeRed }}</span>
            </div>
            <div class="flex flex-wrap items-center justify-end gap-1">
              <span v-if="match.cards?.awayYellow" class="rounded-full bg-yellow-400/20 px-1.5 text-yellow-300">🟨{{ match.cards.awayYellow }}</span>
              <span v-if="match.cards?.awayRed" class="rounded-full bg-red-500/25 px-1.5 text-red-300">🟥{{ match.cards.awayRed }}</span>
              <span>T:{{ match.breakdown?.away?.tries || 0 }} C:{{ match.breakdown?.away?.conversions || 0 }} P:{{ match.breakdown?.away?.penalties || 0 }} D:{{ match.breakdown?.away?.drops || 0 }}</span>
            </div>
          </div>

          <div
            v-else
            class="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 font-mono text-[11px] text-slate-300"
          >
            <div class="flex flex-wrap items-center gap-1">
              <span v-if="match.cards?.homeGreen" class="rounded-full bg-emerald-400/20 px-1.5 text-emerald-300">🟩{{ match.cards.homeGreen }}</span>
              <span v-if="match.cards?.homeYellow" class="rounded-full bg-yellow-400/20 px-1.5 text-yellow-300">🟨{{ match.cards.homeYellow }}</span>
              <span v-if="match.cards?.homeRed" class="rounded-full bg-red-500/25 px-1.5 text-red-300">🟥{{ match.cards.homeRed }}</span>
            </div>
            <div class="flex flex-wrap items-center justify-end gap-1">
              <span v-if="match.cards?.awayGreen" class="rounded-full bg-emerald-400/20 px-1.5 text-emerald-300">🟩{{ match.cards.awayGreen }}</span>
              <span v-if="match.cards?.awayYellow" class="rounded-full bg-yellow-400/20 px-1.5 text-yellow-300">🟨{{ match.cards.awayYellow }}</span>
              <span v-if="match.cards?.awayRed" class="rounded-full bg-red-500/25 px-1.5 text-red-300">🟥{{ match.cards.awayRed }}</span>
            </div>
          </div>

          <!-- Períodos -->
          <div class="mt-3 flex flex-wrap justify-center gap-1.5">
            <button
              v-for="p in periods"
              :key="p"
              type="button"
              :disabled="matchesStore.busy"
              class="rounded-full px-3 py-1 text-xs font-extrabold transition"
              :class="match.period === p ? 'bg-[#16a34a] text-white' : 'bg-white/10 text-emerald-100 hover:bg-white/20'"
              @click="handlePeriod(p)"
            >
              {{ p }}
            </button>
          </div>
        </div>

        <!-- Botonera Operador -->
        <OperatorPad
          :match="match"
          :events="matchesStore.activeEvents"
          :busy="matchesStore.busy"
          @record-event="handleRecordEvent"
          @undo-last="handleUndo"
          @edit-player="handleEditPlayer"
        />
      </section>
    </main>
  </div>
</template>
