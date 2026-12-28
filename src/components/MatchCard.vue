<script setup>
import { computed } from 'vue'
import ClockTicker from '@/components/ClockTicker.vue'
import { isLiveStatus } from '@/core/publicFeed.js'

const props = defineProps({
  match: { type: Object, required: true }
})

const isClubHome = computed(() => props.match.clubSide === 'home')
const isLive = computed(() => isLiveStatus(props.match.status))
const isScheduled = computed(() => props.match.status === 'scheduled')
</script>

<template>
  <RouterLink
    :to="`/partido/${match.id}`"
    class="block rounded-2xl border bg-white p-3.5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#16a34a] hover:shadow-md"
    :class="isLive ? 'border-slate-200 border-l-4 border-l-red-600' : 'border-slate-200'"
  >
    <!-- Badges row -->
    <div class="mb-2.5 flex flex-wrap items-center justify-between gap-1.5">
      <div class="flex flex-wrap items-center gap-1.5">
        <span
          class="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-extrabold"
          :class="match.sport === 'rugby' ? 'bg-emerald-100 text-[#14452b]' : 'bg-blue-100 text-blue-700'"
        >
          {{ match.sport === 'rugby' ? '🏉 Rugby' : '🏑 Hockey' }} · {{ match.category }}
        </span>

        <span
          class="inline-flex items-center rounded-full border px-2 py-0.5 text-[10.5px] font-extrabold"
          :class="
            isClubHome
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-amber-200 bg-amber-50 text-amber-800'
          "
        >
          {{ isClubHome ? 'LOCAL' : 'VISITANTE' }}
        </span>
      </div>

      <span
        v-if="isLive"
        class="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-extrabold text-red-700"
      >
        <span class="h-2 w-2 animate-pulse rounded-full bg-red-600" />
        {{ match.period }} · <ClockTicker :match="match" />
      </span>

      <span
        v-else-if="isScheduled"
        class="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700"
      >
        Próximo
      </span>

      <span
        v-else
        class="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-700"
      >
        FINAL
      </span>
    </div>

    <!-- Teams + Score -->
    <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
      <div class="min-w-0">
        <div
          class="truncate text-sm font-extrabold"
          :class="isClubHome ? 'text-[#166534]' : 'text-slate-900'"
        >
          {{ match.homeTeam }}
        </div>
        <div class="text-[10px] font-bold uppercase tracking-wide text-slate-400">Local</div>
      </div>

      <div
        class="min-w-[82px] rounded-xl bg-slate-900 px-3 py-1.5 text-center font-mono text-xl font-black tracking-wider text-white"
      >
        <template v-if="isScheduled">vs</template>
        <template v-else>{{ match.homeScore }} - {{ match.awayScore }}</template>
      </div>

      <div class="min-w-0 text-right">
        <div
          class="truncate text-sm font-extrabold"
          :class="!isClubHome ? 'text-[#166534]' : 'text-slate-900'"
        >
          {{ match.awayTeam }}
        </div>
        <div class="text-[10px] font-bold uppercase tracking-wide text-slate-400">Visitante</div>
      </div>
    </div>

    <!-- Footer -->
    <div class="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-[11.5px] text-slate-500">
      <span class="truncate">{{ match.venue || 'Club Los Pinos' }}</span>
      <span class="shrink-0 font-bold text-[#166534]">Ver detalle →</span>
    </div>
  </RouterLink>
</template>
