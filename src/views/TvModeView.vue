<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ClockTicker from '@/components/ClockTicker.vue'
import { getNextTvMatchId, isLiveStatus, pickTvMatches } from '@/core/publicFeed.js'
import { useMatchesStore } from '@/stores/matchesStore.js'

const ROTATION_MS = 15_000

const route = useRoute()
const router = useRouter()
const matchesStore = useMatchesStore()

const paused = ref(false)
const currentAutoId = ref(null)
let rotateTimer = null

const pinnedId = computed(() => String(route.params.id || ''))
const tvPool = computed(() => pickTvMatches(matchesStore.matches))

const featuredMatch = computed(() => {
  if (pinnedId.value) {
    return matchesStore.matches.find((m) => m.id === pinnedId.value) || null
  }
  if (currentAutoId.value) {
    const found = tvPool.value.find((m) => m.id === currentAutoId.value)
    if (found) return found
  }
  return tvPool.value[0] || null
})

const tickerMatches = computed(() =>
  matchesStore.matches.filter((m) => !featuredMatch.value || m.id !== featuredMatch.value.id).slice(0, 6)
)

const isClubHome = computed(() => featuredMatch.value?.clubSide === 'home')

watch(
  tvPool,
  (pool) => {
    if (!pinnedId.value && pool.length && !pool.some((m) => m.id === currentAutoId.value)) {
      currentAutoId.value = pool[0].id
    }
  },
  { immediate: true }
)

function stepRotation() {
  if (pinnedId.value || paused.value || tvPool.value.length <= 1) return
  currentAutoId.value = getNextTvMatchId(tvPool.value, featuredMatch.value?.id)
}

function selectMatch(id) {
  if (!id) {
    router.push('/tv')
  } else {
    router.push(`/tv/${id}`)
  }
}

onMounted(() => {
  matchesStore.startMatchesFeed()
  rotateTimer = setInterval(stepRotation, ROTATION_MS)
})

onUnmounted(() => {
  if (rotateTimer) clearInterval(rotateTimer)
})
</script>

<template>
  <div
    class="flex min-h-screen flex-col justify-between text-white"
    style="background: radial-gradient(circle at top right, #14452b 0%, #07150d 55%, #030a06 100%);"
  >
    <!-- Top bar broadcast -->
    <header class="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-6 py-4 sm:px-10">
      <div class="flex items-center gap-3.5">
        <div
          class="grid h-12 w-12 place-items-center rounded-xl border border-white/50 bg-gradient-to-br from-[#16a34a] to-[#14452b] text-xl font-black"
        >
          LP
        </div>
        <div>
          <div class="text-xs font-extrabold uppercase tracking-[0.14em] text-emerald-300">
            Club Los Pinos · Marcador en Vivo
          </div>
          <div v-if="featuredMatch" class="text-lg font-extrabold sm:text-2xl">
            {{ featuredMatch.sport.toUpperCase() }} · {{ featuredMatch.category }} ·
            {{ isClubHome ? 'LOCAL' : 'VISITANTE' }}
          </div>
          <div v-else class="text-lg font-extrabold sm:text-2xl">Jornada Deportiva</div>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <span
          v-if="featuredMatch && isLiveStatus(featuredMatch.status)"
          class="inline-flex items-center gap-2 rounded-full bg-red-100 px-3.5 py-1 text-sm font-black text-red-700"
        >
          <span class="h-2.5 w-2.5 animate-pulse rounded-full bg-red-600" />
          EN VIVO
        </span>

        <button
          v-if="!pinnedId && tvPool.length > 1"
          type="button"
          class="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold hover:bg-white/20"
          @click="paused = !paused"
        >
          {{ paused ? '▶ Reanudar rotación' : '⏸ Fijar pantalla' }}
        </button>

        <select
          v-if="matchesStore.matches.length > 1"
          :value="pinnedId"
          aria-label="Seleccionar partido en Modo TV"
          class="rounded-full border border-white/20 bg-black/40 px-3 py-1 text-xs font-bold text-white"
          @change="selectMatch($event.target.value)"
        >
          <option value="">Rotación automática</option>
          <option v-for="m in matchesStore.matches" :key="m.id" :value="m.id">
            {{ m.sport.toUpperCase() }} {{ m.category }} · {{ m.homeTeam }} vs {{ m.awayTeam }}
          </option>
        </select>

        <RouterLink
          to="/"
          class="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold text-emerald-100 hover:bg-white/20"
        >
          Salir TV
        </RouterLink>
      </div>
    </header>

    <!-- Main Scoreboard -->
    <main v-if="featuredMatch" class="mx-auto grid w-full max-w-6xl flex-1 items-center gap-8 px-6 py-10 text-center md:grid-cols-[1fr_auto_1fr]">
      <div>
        <div class="text-sm font-bold uppercase tracking-[0.14em] text-slate-400">Local</div>
        <div
          class="mt-1 text-3xl font-black uppercase tracking-wide sm:text-5xl"
          :class="isClubHome ? 'text-[#4ade80]' : 'text-white'"
        >
          {{ featuredMatch.homeTeam }}
        </div>
        <div class="mt-3 font-mono text-7xl font-black leading-none sm:text-9xl">
          {{ featuredMatch.homeScore }}
        </div>
      </div>

      <div class="mx-auto rounded-3xl border-2 border-emerald-400/45 bg-white/10 px-8 py-6 backdrop-blur-sm">
        <div class="text-lg font-extrabold uppercase tracking-[0.14em] text-amber-300">
          {{ featuredMatch.period }}
        </div>
        <div class="mt-1 text-5xl font-black sm:text-6xl">
          <ClockTicker :match="featuredMatch" />
        </div>
        <div class="mt-2 text-xs text-slate-300">{{ featuredMatch.venue || 'Club Los Pinos' }}</div>
      </div>

      <div>
        <div class="text-sm font-bold uppercase tracking-[0.14em] text-slate-400">Visitante</div>
        <div
          class="mt-1 text-3xl font-black uppercase tracking-wide sm:text-5xl"
          :class="!isClubHome ? 'text-[#4ade80]' : 'text-white'"
        >
          {{ featuredMatch.awayTeam }}
        </div>
        <div class="mt-3 font-mono text-7xl font-black leading-none sm:text-9xl">
          {{ featuredMatch.awayScore }}
        </div>
      </div>
    </main>

    <!-- Standby fallback cuando no hay partidos -->
    <main v-else class="flex flex-1 flex-col items-center justify-center px-6 text-center">
      <div class="text-4xl font-black text-[#4ade80] sm:text-6xl">CLUB LOS PINOS</div>
      <p class="mt-3 text-lg text-emerald-100">Sin partidos en curso en este momento · Esperando próxima jornada</p>
    </main>

    <!-- Bottom Ticker -->
    <footer class="border-t-2 border-[#16a34a] bg-black/50 px-6 py-4 sm:px-10">
      <div class="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <strong class="tracking-wider text-[#4ade80]">OTROS PARTIDOS:</strong>
        <span v-if="!tickerMatches.length" class="text-slate-400">No hay otros partidos cargados hoy.</span>
        <span
          v-for="o in tickerMatches"
          :key="o.id"
          class="inline-flex items-center gap-2 text-slate-100"
        >
          <span
            class="rounded-full px-2 py-0.5 text-[11px] font-extrabold"
            :class="o.sport === 'rugby' ? 'bg-emerald-100 text-[#14452b]' : 'bg-blue-100 text-blue-700'"
          >
            {{ o.sport === 'rugby' ? 'RUG' : 'HOC' }} {{ o.category }}
          </span>
          <strong>
            {{ o.homeTeam }}
            {{ o.status === 'scheduled' ? 'vs' : `${o.homeScore}-${o.awayScore}` }}
            {{ o.awayTeam }}
          </strong>
          <span class="text-xs text-slate-400">({{ o.period }})</span>
        </span>
      </div>
    </footer>
  </div>
</template>
