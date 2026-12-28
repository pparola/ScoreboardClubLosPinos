<script setup>
import { computed, ref } from 'vue'
import { SPORTS } from '@/core/catalog.js'

const props = defineProps({
  match: { type: Object, required: true },
  events: { type: Array, default: () => [] },
  busy: { type: Boolean, default: false }
})

const emit = defineEmits(['record-event', 'undo-last', 'edit-player'])

const selectedSide = ref(props.match.clubSide || 'home')
const playerInput = ref('')
const editingEventId = ref(null)
const editingPlayerName = ref('')

const isRugby = computed(() => props.match.sport === SPORTS.RUGBY)
const recentEvents = computed(() => (props.events || []).slice(0, 3))
const latestEvent = computed(() => (props.events || [])[0] || null)

function fireEvent(type) {
  if (props.busy) return
  emit('record-event', {
    type,
    side: selectedSide.value,
    playerName: playerInput.value.trim()
  })
  playerInput.value = ''
}

function startEditPlayer(ev) {
  editingEventId.value = ev.id
  editingPlayerName.value = ev.playerName || ''
}

function cancelEditPlayer() {
  editingEventId.value = null
  editingPlayerName.value = ''
}

function saveEditPlayer(ev) {
  emit('edit-player', { eventId: ev.id, playerName: editingPlayerName.value.trim() })
  cancelEditPlayer()
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <!-- Selector de equipo -->
    <div class="grid grid-cols-2 gap-2">
      <button
        type="button"
        class="rounded-xl border-2 px-3 py-3 text-center text-sm font-extrabold transition"
        :class="
          selectedSide === 'home'
            ? 'border-[#16a34a] bg-[#f0fdf4] text-[#0c2b1a] shadow-sm'
            : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
        "
        @click="selectedSide = 'home'"
      >
        <span v-if="match.clubSide === 'home'" class="mr-1">🌲</span>{{ match.homeTeam }}
        <span class="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">Local</span>
      </button>

      <button
        type="button"
        class="rounded-xl border-2 px-3 py-3 text-center text-sm font-extrabold transition"
        :class="
          selectedSide === 'away'
            ? 'border-[#16a34a] bg-[#f0fdf4] text-[#0c2b1a] shadow-sm'
            : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
        "
        @click="selectedSide = 'away'"
      >
        <span v-if="match.clubSide === 'away'" class="mr-1">🌲</span>{{ match.awayTeam }}
        <span class="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">Visitante</span>
      </button>
    </div>

    <!-- Jugador / Dorsal optativo -->
    <div>
      <label for="op-player-input" class="sr-only">Jugador o dorsal (optativo)</label>
      <input
        id="op-player-input"
        v-model="playerInput"
        type="text"
        maxlength="80"
        placeholder="Jugador / Dorsal (OPTATIVO — dejá vacío para cargar en 1 toque)"
        class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#16a34a] focus:outline-none focus:ring-2 focus:ring-emerald-200"
      />
    </div>

    <!-- Botonera táctil Rugby -->
    <template v-if="isRugby">
      <div class="grid grid-cols-2 gap-2">
        <button
          type="button"
          :disabled="busy"
          class="flex flex-col items-center justify-center rounded-xl bg-[#166534] px-3 py-4 font-black text-white shadow transition active:scale-[0.98] disabled:opacity-50"
          @click="fireEvent('try')"
        >
          <span class="text-base">+5 TRY</span>
          <span class="text-[11px] font-semibold opacity-90">Anotación principal</span>
        </button>

        <button
          type="button"
          :disabled="busy"
          class="flex flex-col items-center justify-center rounded-xl bg-[#0f766e] px-3 py-4 font-black text-white shadow transition active:scale-[0.98] disabled:opacity-50"
          @click="fireEvent('conversion')"
        >
          <span class="text-base">+2 CONV</span>
          <span class="text-[11px] font-semibold opacity-90">Patada post-try</span>
        </button>

        <button
          type="button"
          :disabled="busy"
          class="flex flex-col items-center justify-center rounded-xl bg-[#1d4ed8] px-3 py-4 font-black text-white shadow transition active:scale-[0.98] disabled:opacity-50"
          @click="fireEvent('penalty')"
        >
          <span class="text-base">+3 PENAL</span>
          <span class="text-[11px] font-semibold opacity-90">A los palos</span>
        </button>

        <button
          type="button"
          :disabled="busy"
          class="flex flex-col items-center justify-center rounded-xl bg-[#4338ca] px-3 py-4 font-black text-white shadow transition active:scale-[0.98] disabled:opacity-50"
          @click="fireEvent('drop-goal')"
        >
          <span class="text-base">+3 DROP</span>
          <span class="text-[11px] font-semibold opacity-90">Drop-goal</span>
        </button>
      </div>

      <div class="grid grid-cols-3 gap-2">
        <button
          type="button"
          :disabled="busy"
          class="flex flex-col items-center justify-center rounded-xl bg-[#065f46] px-2 py-3 text-xs font-black text-white shadow transition active:scale-[0.98] disabled:opacity-50"
          @click="fireEvent('penalty-try')"
        >
          <span>+7 T. PENAL</span>
          <span class="text-[10px] font-semibold opacity-85">Automático</span>
        </button>

        <button
          type="button"
          :disabled="busy"
          class="flex flex-col items-center justify-center rounded-xl bg-[#facc15] px-2 py-3 text-xs font-black text-[#422006] shadow transition active:scale-[0.98] disabled:opacity-50"
          @click="fireEvent('yellow-card')"
        >
          <span>🟨 AMARILLA</span>
          <span class="text-[10px] font-semibold">10' Sin Bin</span>
        </button>

        <button
          type="button"
          :disabled="busy"
          class="flex flex-col items-center justify-center rounded-xl bg-[#dc2626] px-2 py-3 text-xs font-black text-white shadow transition active:scale-[0.98] disabled:opacity-50"
          @click="fireEvent('red-card')"
        >
          <span>🟥 ROJA</span>
          <span class="text-[10px] font-semibold opacity-90">Expulsión</span>
        </button>
      </div>
    </template>

    <!-- Botonera táctil Hockey -->
    <template v-else>
      <div class="grid grid-cols-2 gap-2">
        <button
          type="button"
          :disabled="busy"
          class="flex flex-col items-center justify-center rounded-xl bg-[#166534] px-3 py-4 font-black text-white shadow transition active:scale-[0.98] disabled:opacity-50"
          @click="fireEvent('goal')"
        >
          <span class="text-base">+1 GOL JUGADA</span>
          <span class="text-[11px] font-semibold opacity-90">Tanto normal</span>
        </button>

        <button
          type="button"
          :disabled="busy"
          class="flex flex-col items-center justify-center rounded-xl bg-[#0f766e] px-3 py-4 font-black text-white shadow transition active:scale-[0.98] disabled:opacity-50"
          @click="fireEvent('corner-goal')"
        >
          <span class="text-base">+1 CÓRNER CORTO</span>
          <span class="text-[11px] font-semibold opacity-90">Penalty corner</span>
        </button>

        <button
          type="button"
          :disabled="busy"
          class="col-span-2 flex flex-col items-center justify-center rounded-xl bg-[#1d4ed8] px-3 py-3.5 font-black text-white shadow transition active:scale-[0.98] disabled:opacity-50"
          @click="fireEvent('penalty-stroke')"
        >
          <span class="text-base">+1 GOL DE PENAL</span>
          <span class="text-[11px] font-semibold opacity-90">Stroke</span>
        </button>
      </div>

      <div class="grid grid-cols-3 gap-2">
        <button
          type="button"
          :disabled="busy"
          class="flex flex-col items-center justify-center rounded-xl bg-[#22c55e] px-2 py-3 text-xs font-black text-[#052e16] shadow transition active:scale-[0.98] disabled:opacity-50"
          @click="fireEvent('green-card')"
        >
          <span>🟩 VERDE</span>
          <span class="text-[10px] font-semibold">2 min</span>
        </button>

        <button
          type="button"
          :disabled="busy"
          class="flex flex-col items-center justify-center rounded-xl bg-[#facc15] px-2 py-3 text-xs font-black text-[#422006] shadow transition active:scale-[0.98] disabled:opacity-50"
          @click="fireEvent('yellow-card')"
        >
          <span>🟨 AMARILLA</span>
          <span class="text-[10px] font-semibold">5 / 10 min</span>
        </button>

        <button
          type="button"
          :disabled="busy"
          class="flex flex-col items-center justify-center rounded-xl bg-[#dc2626] px-2 py-3 text-xs font-black text-white shadow transition active:scale-[0.98] disabled:opacity-50"
          @click="fireEvent('red-card')"
        >
          <span>🟥 ROJA</span>
          <span class="text-[10px] font-semibold opacity-90">Expulsión</span>
        </button>
      </div>
    </template>

    <!-- Deshacer (separado de los botones principales - Ley de Fitts) -->
    <button
      type="button"
      :disabled="busy || !latestEvent"
      class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
      @click="$emit('undo-last')"
    >
      ↩ Deshacer último evento
      <span v-if="latestEvent" class="text-slate-500">({{ latestEvent.label }} · {{ latestEvent.minute }})</span>
      <span v-else class="text-slate-400">(sin eventos)</span>
    </button>

    <!-- Mini historial editable -->
    <div v-if="recentEvents.length" class="space-y-1.5 pt-1">
      <div class="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
        Últimos eventos (tocá ✏️ para cargar jugador después)
      </div>
      <div
        v-for="ev in recentEvents"
        :key="ev.id"
        class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
      >
        <div v-if="editingEventId === ev.id" class="flex items-center gap-1.5">
          <input
            v-model="editingPlayerName"
            type="text"
            maxlength="80"
            placeholder="Nombre o dorsal"
            class="flex-1 rounded-lg border border-slate-300 px-2 py-1 text-xs focus:border-[#16a34a] focus:outline-none"
            @keyup.enter="saveEditPlayer(ev)"
          />
          <button
            type="button"
            class="rounded-lg bg-[#166534] px-2.5 py-1 font-bold text-white"
            @click="saveEditPlayer(ev)"
          >
            Guardar
          </button>
          <button
            type="button"
            class="rounded-lg border border-slate-300 px-2 py-1 font-bold text-slate-600"
            @click="cancelEditPlayer"
          >
            Cancelar
          </button>
        </div>

        <div v-else class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <span class="min-w-[38px] font-mono font-extrabold text-[#166534]">{{ ev.minute }}</span>
            <div>
              <span class="font-bold text-slate-900">{{ ev.label }}</span>
              <span class="text-slate-500">
                · {{ ev.side === 'home' ? match.homeTeam : match.awayTeam }}
              </span>
              <span v-if="ev.playerName" class="font-semibold text-[#14452b]"> ({{ ev.playerName }})</span>
            </div>
          </div>
          <button
            type="button"
            class="rounded-lg border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-100"
            title="Editar jugador"
            @click="startEditPlayer(ev)"
          >
            ✏️
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
