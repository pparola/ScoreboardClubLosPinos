<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppTopBar from '@/components/AppTopBar.vue'
import ClockTicker from '@/components/ClockTicker.vue'
import { SPORTS } from '@/core/catalog.js'
import { formatEventSubtitle, isLiveStatus } from '@/core/publicFeed.js'
import { buildWhatsAppShareUrl, formatMatchShareText } from '@/core/whatsapp.js'
import { APP_PUBLIC_URL } from '@/firebase/client.js'
import { useMatchesStore } from '@/stores/matchesStore.js'

const route = useRoute()
const matchesStore = useMatchesStore()

const loadingInitial = ref(true)
const matchId = computed(() => String(route.params.id || ''))
const match = computed(() => matchesStore.activeMatch)
const events = computed(() => matchesStore.activeEvents)

const isClubHome = computed(() => match.value?.clubSide === 'home')
const isLive = computed(() => match.value && isLiveStatus(match.value.status))
const isRugby = computed(() => match.value?.sport === SPORTS.RUGBY)

const whatsappHref = computed(() => {
  if (!match.value) return '#'
  const text = formatMatchShareText(match.value, { baseUrl: APP_PUBLIC_URL })
  return buildWhatsAppShareUrl(text)
})

watch(
  matchId,
  (id) => {
    loadingInitial.value = true
    if (id) {
      matchesStore.watchMatch(id)
      setTimeout(() => {
        loadingInitial.value = false
      }, 600)
    }
  },
  { immediate: true }
)

watch(match, (val) => {
  if (val) loadingInitial.value = false
})

onUnmounted(() => {
  matchesStore.stopWatchMatch()
})
</script>

<template>
  <div class="min-h-screen bg-[#e9eff0] pb-14">
    <AppTopBar />

    <main class="mx-auto max-w-xl px-4 pt-5">
      <div class="mb-3 flex items-center justify-between gap-2">
        <RouterLink
          to="/"
          class="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-extrabold text-[#0c2b1a] shadow-sm hover:bg-slate-50"
        >
          ← Volver al tablero
        </RouterLink>
        <RouterLink
          v-if="match"
          :to="`/tv/${match.id}`"
          class="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-extrabold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          📺 Ver en Modo TV
        </RouterLink>
      </div>

      <!-- Loading -->
      <div
        v-if="!match && loadingInitial"
        class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm"
      >
        Cargando partido en vivo...
      </div>

      <!-- Not Found recovery -->
      <div
        v-else-if="!match"
        class="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm"
      >
        <h1 class="text-lg font-extrabold text-[#0c2b1a]">Partido no encontrado</h1>
        <p class="mt-1 text-xs text-slate-500">
          El partido que buscás puede haber sido eliminado o el enlace está incompleto.
        </p>
        <RouterLink
          to="/"
          class="mt-4 inline-block rounded-xl bg-[#166534] px-4 py-2 text-xs font-extrabold text-white"
        >
          Volver al Tablero Público
        </RouterLink>
      </div>

      <!-- Detalle en vivo -->
      <article v-else class="space-y-4">
        <!-- Scoreboard card -->
        <section class="overflow-hidden rounded-3xl bg-[#06180f] text-white shadow-lg">
          <div class="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#0c2b1a] to-[#166534] px-4 py-3 text-xs">
            <span class="font-extrabold">
              {{ isRugby ? '🏉 RUGBY' : '🏑 HOCKEY' }} · {{ match.category }} · {{ isClubHome ? 'LOCAL' : 'VISITANTE' }}
            </span>
            <span
              v-if="isLive"
              class="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-extrabold text-red-700"
            >
              <span class="h-2 w-2 animate-pulse rounded-full bg-red-600" />
              EN VIVO
            </span>
            <span v-else class="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold">
              {{ match.period }}
            </span>
          </div>

          <div class="p-5 text-center">
            <div class="text-xs font-extrabold uppercase tracking-widest text-emerald-200">
              {{ match.period }}
            </div>
            <div class="mt-1 text-4xl font-black tracking-wider text-[#4ade80]">
              <ClockTicker :match="match" />
            </div>

            <div class="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              <div>
                <div class="text-sm font-extrabold" :class="isClubHome ? 'text-[#4ade80]' : 'text-slate-100'">
                  {{ match.homeTeam }}
                </div>
                <div class="text-[10px] uppercase tracking-wider text-slate-400">Local</div>
                <div class="mt-1 font-mono text-5xl font-black">{{ match.homeScore }}</div>
              </div>

              <div class="text-2xl opacity-40">—</div>

              <div>
                <div class="text-sm font-extrabold" :class="!isClubHome ? 'text-[#4ade80]' : 'text-slate-100'">
                  {{ match.awayTeam }}
                </div>
                <div class="text-[10px] uppercase tracking-wider text-slate-400">Visitante</div>
                <div class="mt-1 font-mono text-5xl font-black">{{ match.awayScore }}</div>
              </div>
            </div>

            <div class="mt-3 text-xs text-slate-300">{{ match.venue }}</div>
          </div>
        </section>

        <!-- Desglose por deporte -->
        <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 class="mb-2.5 text-xs font-black uppercase tracking-wider text-slate-500">
            {{ isRugby ? 'Desglose Rugby y Tarjetas' : 'Parciales por Cuarto y Tarjetas' }}
          </h2>

          <div v-if="isRugby" class="grid grid-cols-2 gap-3 text-xs">
            <div class="rounded-xl bg-slate-50 p-3">
              <div class="font-extrabold text-[#0c2b1a]">{{ match.homeTeam }}</div>
              <div class="mt-1.5 space-y-1 font-mono text-slate-700">
                <div>Tries: <strong>{{ match.breakdown?.home?.tries || 0 }}</strong> · T. Penal: <strong>{{ match.breakdown?.home?.penaltyTries || 0 }}</strong></div>
                <div>Conv: <strong>{{ match.breakdown?.home?.conversions || 0 }}</strong> · Pen: <strong>{{ match.breakdown?.home?.penalties || 0 }}</strong> · Drop: <strong>{{ match.breakdown?.home?.drops || 0 }}</strong></div>
                <div>🟨 {{ match.cards?.homeYellow || 0 }} · 🟥 {{ match.cards?.homeRed || 0 }}</div>
              </div>
            </div>

            <div class="rounded-xl bg-slate-50 p-3">
              <div class="font-extrabold text-[#0c2b1a]">{{ match.awayTeam }}</div>
              <div class="mt-1.5 space-y-1 font-mono text-slate-700">
                <div>Tries: <strong>{{ match.breakdown?.away?.tries || 0 }}</strong> · T. Penal: <strong>{{ match.breakdown?.away?.penaltyTries || 0 }}</strong></div>
                <div>Conv: <strong>{{ match.breakdown?.away?.conversions || 0 }}</strong> · Pen: <strong>{{ match.breakdown?.away?.penalties || 0 }}</strong> · Drop: <strong>{{ match.breakdown?.away?.drops || 0 }}</strong></div>
                <div>🟨 {{ match.cards?.awayYellow || 0 }} · 🟥 {{ match.cards?.awayRed || 0 }}</div>
              </div>
            </div>
          </div>

          <div v-else class="overflow-x-auto">
            <table class="w-full text-center font-mono text-xs">
              <thead>
                <tr class="border-b border-slate-200 text-slate-500">
                  <th class="py-1.5 text-left font-sans">Equipo</th>
                  <th>Q1</th>
                  <th>Q2</th>
                  <th>Q3</th>
                  <th>Q4</th>
                  <th>Tarjetas</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr>
                  <td class="py-2 text-left font-sans font-bold text-slate-900">{{ match.homeTeam }}</td>
                  <td>{{ match.breakdown?.home?.byPeriod?.Q1 || 0 }}</td>
                  <td>{{ match.breakdown?.home?.byPeriod?.Q2 || 0 }}</td>
                  <td>{{ match.breakdown?.home?.byPeriod?.Q3 || 0 }}</td>
                  <td>{{ match.breakdown?.home?.byPeriod?.Q4 || 0 }}</td>
                  <td>🟩{{ match.cards?.homeGreen || 0 }} 🟨{{ match.cards?.homeYellow || 0 }} 🟥{{ match.cards?.homeRed || 0 }}</td>
                </tr>
                <tr>
                  <td class="py-2 text-left font-sans font-bold text-slate-900">{{ match.awayTeam }}</td>
                  <td>{{ match.breakdown?.away?.byPeriod?.Q1 || 0 }}</td>
                  <td>{{ match.breakdown?.away?.byPeriod?.Q2 || 0 }}</td>
                  <td>{{ match.breakdown?.away?.byPeriod?.Q3 || 0 }}</td>
                  <td>{{ match.breakdown?.away?.byPeriod?.Q4 || 0 }}</td>
                  <td>🟩{{ match.cards?.awayGreen || 0 }} 🟨{{ match.cards?.awayYellow || 0 }} 🟥{{ match.cards?.awayRed || 0 }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Timeline minuto a minuto -->
        <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 class="mb-2.5 text-xs font-black uppercase tracking-wider text-slate-500">
            Cronología minuto a minuto
          </h2>

          <div v-if="!events.length" class="py-5 text-center text-xs text-slate-500">
            Aún sin eventos registrados en este partido.
          </div>

          <div v-else class="space-y-2">
            <div
              v-for="ev in events"
              :key="ev.id"
              class="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs"
            >
              <div class="flex items-center gap-2.5">
                <span class="min-w-[44px] font-mono font-extrabold text-[#166534]">{{ ev.minute }}</span>
                <div>
                  <div class="font-bold text-slate-900">{{ ev.label }}</div>
                  <div class="text-[11px] text-slate-500">{{ formatEventSubtitle(ev, match) }}</div>
                </div>
              </div>
              <span
                v-if="ev.points > 0"
                class="rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono text-xs font-extrabold text-[#14452b]"
              >
                +{{ ev.points }}
              </span>
            </div>
          </div>
        </section>

        <!-- Compartir por WhatsApp -->
        <a
          :href="whatsappHref"
          target="_blank"
          rel="noopener"
          class="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#16a34a] px-4 py-3.5 text-sm font-extrabold text-white shadow-md transition hover:bg-[#15803d]"
        >
          📲 Compartir resultado por WhatsApp
        </a>
      </article>
    </main>
  </div>
</template>
