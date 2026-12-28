<script setup>
import { computed, onMounted, ref } from 'vue'
import AppTopBar from '@/components/AppTopBar.vue'
import MatchCard from '@/components/MatchCard.vue'
import {
  filterPublicMatches,
  getAvailableCategories,
  groupMatchesByStatus
} from '@/core/publicFeed.js'
import { useMatchesStore } from '@/stores/matchesStore.js'

const matchesStore = useMatchesStore()

const sportFilter = ref('all')
const sideFilter = ref('all')
const categoryFilter = ref('all')

const availableCategories = computed(() =>
  getAvailableCategories(matchesStore.matches, sportFilter.value)
)

const filteredMatches = computed(() =>
  filterPublicMatches(matchesStore.matches, {
    sport: sportFilter.value,
    clubSide: sideFilter.value,
    category: categoryFilter.value
  })
)

const grouped = computed(() => groupMatchesByStatus(filteredMatches.value))
const totalLiveCount = computed(() => groupMatchesByStatus(matchesStore.matches).live.length)
const hasActiveFilters = computed(
  () => sportFilter.value !== 'all' || sideFilter.value !== 'all' || categoryFilter.value !== 'all'
)

function setSport(next) {
  sportFilter.value = next
  categoryFilter.value = 'all'
}

function resetFilters() {
  sportFilter.value = 'all'
  sideFilter.value = 'all'
  categoryFilter.value = 'all'
}

onMounted(() => {
  matchesStore.startMatchesFeed()
})
</script>

<template>
  <div class="min-h-screen bg-[#e9eff0] pb-14">
    <AppTopBar />

    <!-- Hero compacto verde pino -->
    <section class="bg-gradient-to-br from-[#0c2b1a] to-[#166534] text-white">
      <div class="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-5">
        <div>
          <h1 class="text-xl font-black tracking-tight sm:text-2xl">Resultados en Vivo · Club Los Pinos</h1>
          <p class="mt-0.5 text-xs text-emerald-100 sm:text-sm">
            Seguí todos los partidos de Rugby (M15+) y Hockey de Local y Visitante en tiempo real.
          </p>
        </div>

        <div class="flex items-center gap-2">
          <span
            v-if="totalLiveCount > 0"
            class="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-extrabold text-red-700 shadow-sm"
          >
            <span class="h-2 w-2 animate-pulse rounded-full bg-red-600" />
            {{ totalLiveCount }} EN VIVO
          </span>
          <RouterLink
            to="/tv"
            class="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-bold text-white transition hover:bg-white/20"
          >
            📺 Modo TV
          </RouterLink>
        </div>
      </div>
    </section>

    <main class="mx-auto max-w-4xl px-4 pt-5">
      <!-- Filtros -->
      <section class="mb-5 space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div class="flex flex-wrap items-center gap-1.5">
          <button
            v-for="item in [
              { id: 'all', label: 'Todos los deportes' },
              { id: 'rugby', label: '🏉 Rugby' },
              { id: 'hockey', label: '🏑 Hockey' }
            ]"
            :key="item.id"
            type="button"
            class="rounded-full px-3.5 py-1.5 text-xs font-extrabold transition"
            :class="
              sportFilter === item.id
                ? 'bg-[#166534] text-white'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            "
            @click="setSport(item.id)"
          >
            {{ item.label }}
          </button>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-1.5">
            <button
              v-for="item in [
                { id: 'all', label: 'Local y Visitante' },
                { id: 'home', label: 'Solo Local' },
                { id: 'away', label: 'Solo Visitante' }
              ]"
              :key="item.id"
              type="button"
              class="rounded-full px-3 py-1 text-xs font-bold transition"
              :class="
                sideFilter === item.id
                  ? 'bg-[#0c2b1a] text-white'
                  : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
              "
              @click="sideFilter = item.id"
            >
              {{ item.label }}
            </button>
          </div>

          <select
            v-if="availableCategories.length > 1"
            v-model="categoryFilter"
            aria-label="Filtrar por categoría"
            class="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
          >
            <option value="all">Todas las categorías</option>
            <option v-for="cat in availableCategories" :key="cat" :value="cat">{{ cat }}</option>
          </select>
        </div>
      </section>

      <!-- Error / Loading -->
      <div
        v-if="matchesStore.error"
        class="mb-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-800"
      >
        {{ matchesStore.error }}
      </div>

      <div
        v-if="matchesStore.loading"
        class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm"
      >
        Conectando al tablero en vivo...
      </div>

      <!-- Empty state -->
      <div
        v-else-if="filteredMatches.length === 0"
        class="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm"
      >
        <div class="text-base font-extrabold text-[#0c2b1a]">
          {{ hasActiveFilters ? 'No hay partidos para ese filtro' : 'Todavía no hay partidos cargados en esta jornada' }}
        </div>
        <p class="mt-1 text-xs text-slate-500">
          {{
            hasActiveFilters
              ? 'Probá limpiando los filtros para ver todos los resultados del club.'
              : 'Cuando Administración cargue los partidos de Rugby o Hockey aparecerán acá en vivo.'
          }}
        </p>
        <button
          v-if="hasActiveFilters"
          type="button"
          class="mt-4 rounded-xl bg-[#166534] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#14452b]"
          @click="resetFilters"
        >
          Ver todos los partidos
        </button>
      </div>

      <!-- Secciones agrupadas -->
      <div v-else class="space-y-6">
        <section v-if="grouped.live.length" class="space-y-2.5">
          <h2 class="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-red-700">
            <span class="h-2 w-2 animate-pulse rounded-full bg-red-600" />
            En Vivo ahora ({{ grouped.live.length }})
          </h2>
          <div class="grid gap-3 md:grid-cols-2">
            <MatchCard v-for="m in grouped.live" :key="m.id" :match="m" />
          </div>
        </section>

        <section v-if="grouped.scheduled.length" class="space-y-2.5">
          <h2 class="text-xs font-black uppercase tracking-wider text-slate-500">
            Próximos hoy ({{ grouped.scheduled.length }})
          </h2>
          <div class="grid gap-3 md:grid-cols-2">
            <MatchCard v-for="m in grouped.scheduled" :key="m.id" :match="m" />
          </div>
        </section>

        <section v-if="grouped.finished.length" class="space-y-2.5">
          <h2 class="text-xs font-black uppercase tracking-wider text-slate-500">
            Finalizados ({{ grouped.finished.length }})
          </h2>
          <div class="grid gap-3 md:grid-cols-2">
            <MatchCard v-for="m in grouped.finished" :key="m.id" :match="m" />
          </div>
        </section>
      </div>
    </main>
  </div>
</template>
