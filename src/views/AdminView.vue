<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import AppTopBar from '@/components/AppTopBar.vue'
import { CATEGORIES, SPORTS } from '@/core/catalog.js'
import { buildBoardPayload, formatBoardCsv } from '@/core/arduino.js'
import { buildWhatsAppShareUrl, formatOperatorInviteText } from '@/core/whatsapp.js'
import { APP_PUBLIC_URL } from '@/firebase/client.js'
import { useAuthStore } from '@/stores/authStore.js'
import { useBoardsStore } from '@/stores/boardsStore.js'
import { useMatchesStore } from '@/stores/matchesStore.js'

const authStore = useAuthStore()
const matchesStore = useMatchesStore()
const boardsStore = useBoardsStore()

const createMode = ref('single') // 'single' | 'batch'
const sport = ref(SPORTS.RUGBY)
const singleCategory = ref('Primera')
const batchCategories = ref(['M19', 'Intermedia', 'Primera'])
const clubSide = ref('home')
const rivalName = ref('')
const venue = ref('')
const tournament = ref('')
const scheduledAt = ref('')

const newRivalName = ref('')
const newBoardName = ref('')
const selectedBoardId = ref('cancha-principal')
const arduinoFormat = ref('json')
const apiTestResult = ref('')
const apiTestLoading = ref(false)
const confirmDeleteId = ref('')
const feedbackOk = ref('')
const feedbackErr = ref('')
const nowTick = ref(Date.now())
let tickerId = null

const sportCategories = computed(() => CATEGORIES[sport.value] || [])

const selectedBoard = computed(
  () => boardsStore.boards.find((b) => b.id === selectedBoardId.value) || boardsStore.boards[0]
)

const boardAssignedMatch = computed(() => {
  const activeId = selectedBoard.value?.activeMatchId
  if (!activeId) return null
  return matchesStore.matches.find((m) => m.id === activeId) || null
})

const arduinoPayload = computed(() =>
  buildBoardPayload(selectedBoardId.value, boardAssignedMatch.value, { nowMs: nowTick.value })
)

const arduinoOutput = computed(() =>
  arduinoFormat.value === 'json'
    ? JSON.stringify(arduinoPayload.value, null, 2)
    : formatBoardCsv(arduinoPayload.value)
)

const arduinoEndpointUrl = computed(() => {
  const base = String(APP_PUBLIC_URL || 'https://lospinos-vivo.web.app').replace(/\/+$/, '')
  const qs = arduinoFormat.value === 'csv' ? '?format=csv' : ''
  return `${base}/api/board/${selectedBoardId.value}${qs}`
})

const arduinoUrlLabel = computed(() => {
  const qs = arduinoFormat.value === 'csv' ? '?format=csv' : ''
  return `GET /api/board/${selectedBoardId.value}${qs}`
})

onMounted(() => {
  matchesStore.startMatchesFeed()
  matchesStore.startPinsFeed()
  boardsStore.startFeeds()
  tickerId = setInterval(() => {
    if (boardAssignedMatch.value?.clockRunning) {
      nowTick.value = Date.now()
    }
  }, 1000)
})

onUnmounted(() => {
  matchesStore.stopPinsFeed()
  if (tickerId) clearInterval(tickerId)
})

function onSportChange() {
  const cats = CATEGORIES[sport.value] || []
  singleCategory.value = cats.includes('Primera') ? 'Primera' : cats[0] || ''
  batchCategories.value = sport.value === SPORTS.RUGBY
    ? ['M19', 'Intermedia', 'Primera']
    : ['Quinta', 'Intermedia', 'Primera']
}

function toggleBatchCategory(cat) {
  if (batchCategories.value.includes(cat)) {
    batchCategories.value = batchCategories.value.filter((c) => c !== cat)
  } else {
    batchCategories.value = [...batchCategories.value, cat]
  }
}

async function handleCreateMatches() {
  feedbackOk.value = ''
  feedbackErr.value = ''

  if (!rivalName.value.trim()) {
    feedbackErr.value = 'Ingresá el nombre del club rival antes de crear el partido.'
    return
  }

  try {
    const createdBy = authStore.profile?.uid || authStore.user?.uid || ''
    if (createMode.value === 'single') {
      const res = await matchesStore.createMatch(
        {
          sport: sport.value,
          category: singleCategory.value,
          clubSide: clubSide.value,
          rivalName: rivalName.value,
          venue: venue.value,
          tournament: tournament.value,
          scheduledAt: scheduledAt.value || null
        },
        createdBy
      )
      feedbackOk.value = `Partido ${singleCategory.value} creado con PIN temporal ${res.pin} (vigente 6 hs).`
    } else {
      if (!batchCategories.value.length) {
        feedbackErr.value = 'Seleccioná al menos una categoría para la jornada en lote.'
        return
      }
      const list = await matchesStore.createMatchBatch(
        {
          sport: sport.value,
          categories: batchCategories.value,
          clubSide: clubSide.value,
          rivalName: rivalName.value,
          venue: venue.value,
          tournament: tournament.value,
          scheduledAt: scheduledAt.value || null
        },
        createdBy
      )
      feedbackOk.value = `Jornada creada: ${list.length} partidos con sus respectivos PINs temporales (6 hs).`
    }
    venue.value = ''
  } catch (err) {
    feedbackErr.value = err?.message || matchesStore.error || 'Error al crear partido.'
  }
}

function getPinDoc(matchId) {
  return matchesStore.pinsByMatch[matchId] || null
}

function getWhatsAppPinLink(match) {
  const pinDoc = getPinDoc(match.id)
  const text = formatOperatorInviteText(match, pinDoc?.pin || '------', { baseUrl: APP_PUBLIC_URL })
  return buildWhatsAppShareUrl(text)
}

async function copyPin(match) {
  const pinDoc = getPinDoc(match.id)
  if (!pinDoc?.pin) return
  try {
    await navigator.clipboard.writeText(
      formatOperatorInviteText(match, pinDoc.pin, { baseUrl: APP_PUBLIC_URL })
    )
    feedbackOk.value = `Link y PIN ${pinDoc.pin} copiados al portapapeles.`
  } catch {
    feedbackErr.value = 'No se pudo copiar automáticamente; podés copiar el PIN manualmente.'
  }
}

async function handleRegeneratePin(matchId) {
  feedbackOk.value = ''
  feedbackErr.value = ''
  try {
    const res = await matchesStore.regeneratePin(matchId, authStore.user?.uid || '')
    feedbackOk.value = `Nuevo PIN generado: ${res.pin} (vigente 6 hs). Las sesiones con el PIN anterior quedaron bloqueadas.`
  } catch {
    feedbackErr.value = matchesStore.error
  }
}

async function handleTogglePin(matchId, nextActive) {
  feedbackOk.value = ''
  feedbackErr.value = ''
  try {
    await matchesStore.togglePinActive(matchId, nextActive)
    feedbackOk.value = nextActive ? 'PIN reactivado por 6 horas.' : 'PIN revocado al instante.'
  } catch {
    feedbackErr.value = matchesStore.error
  }
}

async function handleDeleteMatch(matchId) {
  feedbackOk.value = ''
  feedbackErr.value = ''
  try {
    await matchesStore.removeMatch(matchId)
    confirmDeleteId.value = ''
    feedbackOk.value = 'Partido eliminado.'
  } catch {
    feedbackErr.value = matchesStore.error
  }
}

async function handleBoardAssign(matchId) {
  feedbackOk.value = ''
  feedbackErr.value = ''
  try {
    await boardsStore.setBoardMatch(selectedBoardId.value, matchId)
    feedbackOk.value = matchId
      ? `Tablero ${selectedBoardId.value} vinculado al partido seleccionado.`
      : `Tablero ${selectedBoardId.value} pasado a modo espera (idle).`
  } catch {
    feedbackErr.value = boardsStore.error
  }
}

async function handleAddBoard() {
  feedbackOk.value = ''
  feedbackErr.value = ''
  if (!newBoardName.value.trim()) {
    feedbackErr.value = 'Escribí un nombre para crear el tablero físico (ej: Cancha 2 Rugby).'
    return
  }
  try {
    const created = await boardsStore.addBoard(newBoardName.value)
    selectedBoardId.value = created.id
    newBoardName.value = ''
    feedbackOk.value = `Tablero físico "${created.name}" (${created.id}) creado en modo espera.`
  } catch (err) {
    feedbackErr.value = err?.message || boardsStore.error
  }
}

async function copyArduinoUrl() {
  feedbackOk.value = ''
  feedbackErr.value = ''
  try {
    await navigator.clipboard.writeText(arduinoEndpointUrl.value)
    feedbackOk.value = `URL copiada: ${arduinoEndpointUrl.value}`
  } catch {
    feedbackErr.value = `No se pudo copiar automáticamente. URL: ${arduinoEndpointUrl.value}`
  }
}

async function testArduinoEndpoint() {
  apiTestLoading.value = true
  apiTestResult.value = ''
  try {
    const res = await fetch(arduinoEndpointUrl.value, { cache: 'no-store' })
    const contentType = res.headers.get('content-type') || ''
    const text = await res.text()
    if (contentType.includes('text/html')) {
      apiTestResult.value =
        'El endpoint devolvió HTML (todavía falta desplegar la Cloud Function boardApi + Hosting rewrite).'
    } else {
      apiTestResult.value = `HTTP ${res.status} (${contentType || 'ok'}): ${text.slice(0, 260)}`
    }
  } catch (err) {
    apiTestResult.value = `No se pudo consultar ${arduinoEndpointUrl.value}: ${err?.message || 'sin conexión'}`
  } finally {
    apiTestLoading.value = false
  }
}

async function handleAddRival() {
  feedbackOk.value = ''
  feedbackErr.value = ''
  if (!newRivalName.value.trim()) {
    feedbackErr.value = 'Escribí el nombre del club rival para agregarlo al catálogo.'
    return
  }
  try {
    await boardsStore.addRival({ name: newRivalName.value })
    rivalName.value = newRivalName.value.trim()
    newRivalName.value = ''
    feedbackOk.value = 'Club rival guardado en el catálogo.'
  } catch {
    feedbackErr.value = boardsStore.error
  }
}
</script>

<template>
  <div class="min-h-screen bg-[#e9eff0] pb-12">
    <AppTopBar />

    <main class="mx-auto max-w-6xl px-4 pt-6">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-extrabold text-[#0c2b1a]">Panel de Administración · Jornada y Tableros</h1>
          <p class="text-xs text-slate-500">
            Creá partidos (Local/Visitante), compartí PINs temporales (6 hs) por WhatsApp y vinculá el tablero LED Arduino.
          </p>
        </div>
        <RouterLink
          to="/admin/usuarios"
          class="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-extrabold text-[#0c2b1a] shadow-sm transition hover:bg-slate-50"
        >
          👥 Administrar Usuarios →
        </RouterLink>
      </div>

      <div
        v-if="feedbackOk"
        class="mb-4 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-[#0c2b1a]"
      >
        {{ feedbackOk }}
      </div>
      <div
        v-if="feedbackErr"
        class="mb-4 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800"
      >
        {{ feedbackErr }}
      </div>

      <div class="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <!-- COLUMNA IZQUIERDA: Alta de Jornada + Listado y PINs -->
        <div class="space-y-5">
          <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 class="text-base font-extrabold text-[#0c2b1a]">Crear Partido / Jornada</h2>
              <div class="flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
                <button
                  type="button"
                  class="rounded-lg px-3 py-1 transition"
                  :class="createMode === 'single' ? 'bg-white text-[#0c2b1a] shadow-sm' : 'text-slate-500'"
                  @click="createMode = 'single'"
                >
                  Individual
                </button>
                <button
                  type="button"
                  class="rounded-lg px-3 py-1 transition"
                  :class="createMode === 'batch' ? 'bg-white text-[#0c2b1a] shadow-sm' : 'text-slate-500'"
                  @click="createMode = 'batch'"
                >
                  Lote Jornada
                </button>
              </div>
            </div>

            <form class="space-y-3" @submit.prevent="handleCreateMatches">
              <div class="grid gap-3 sm:grid-cols-2">
                <div>
                  <label class="mb-1 block text-xs font-bold text-slate-500">Deporte</label>
                  <select
                    v-model="sport"
                    class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    @change="onSportChange"
                  >
                    <option value="rugby">🏉 Rugby (M15 en adelante)</option>
                    <option value="hockey">🏑 Hockey (Todas las divisiones)</option>
                  </select>
                </div>

                <div>
                  <label class="mb-1 block text-xs font-bold text-slate-500">Condición Club Los Pinos</label>
                  <select v-model="clubSide" class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
                    <option value="home">Local (en Club Los Pinos)</option>
                    <option value="away">Visitante (en cancha rival)</option>
                  </select>
                </div>

                <div>
                  <label class="mb-1 block text-xs font-bold text-slate-500">Club Rival *</label>
                  <input
                    v-model="rivalName"
                    list="rivals-datalist"
                    type="text"
                    placeholder="Ej: San Marcos / Lomas B"
                    class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <datalist id="rivals-datalist">
                    <option v-for="r in boardsStore.rivals" :key="r.id" :value="r.name" />
                  </datalist>
                </div>

                <div v-if="createMode === 'single'">
                  <label class="mb-1 block text-xs font-bold text-slate-500">Categoría</label>
                  <select v-model="singleCategory" class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
                    <option v-for="cat in sportCategories" :key="cat" :value="cat">{{ cat }}</option>
                  </select>
                </div>

                <div>
                  <label class="mb-1 block text-xs font-bold text-slate-500">Cancha / Sede (optativo)</label>
                  <input
                    v-model="venue"
                    type="text"
                    placeholder="Ej: Cancha 1 · Club Los Pinos"
                    class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label class="mb-1 block text-xs font-bold text-slate-500">Fecha y hora (optativo)</label>
                  <input
                    v-model="scheduledAt"
                    type="datetime-local"
                    class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <!-- Selector múltiple en modo Lote -->
              <div v-if="createMode === 'batch'" class="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div class="mb-2 text-xs font-bold text-slate-600">
                  Categorías a crear contra {{ rivalName || 'el rival' }} ({{ batchCategories.length }} seleccionadas):
                </div>
                <div class="flex flex-wrap gap-1.5">
                  <button
                    v-for="cat in sportCategories"
                    :key="cat"
                    type="button"
                    class="rounded-full border px-3 py-1 text-xs font-bold transition"
                    :class="
                      batchCategories.includes(cat)
                        ? 'border-[#166534] bg-[#166534] text-white'
                        : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-100'
                    "
                    @click="toggleBatchCategory(cat)"
                  >
                    {{ cat }}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                :disabled="matchesStore.busy"
                class="w-full rounded-xl bg-[#166534] px-4 py-2.5 text-sm font-extrabold text-white shadow transition hover:bg-[#14452b] disabled:opacity-50"
              >
                {{
                  matchesStore.busy
                    ? 'Guardando...'
                    : createMode === 'single'
                      ? '+ Crear partido y generar PIN (6 hs)'
                      : `+ Crear ${batchCategories.length} partidos de la jornada`
                }}
              </button>
            </form>
          </section>

          <!-- Partidos y PIN temporal -->
          <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 class="mb-3 text-base font-extrabold text-[#0c2b1a]">
              Partidos &amp; PIN Temporal de Operador ({{ matchesStore.matches.length }})
            </h2>

            <div v-if="!matchesStore.matches.length" class="py-6 text-center text-xs text-slate-500">
              Todavía no hay partidos creados. Usá el formulario de arriba para cargar el primero.
            </div>

            <div class="space-y-3">
              <div
                v-for="m in matchesStore.matches"
                :key="m.id"
                class="rounded-xl border border-slate-200 p-3.5"
              >
                <div class="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div class="flex flex-wrap items-center gap-1.5 text-xs font-extrabold">
                      <span class="rounded-full bg-emerald-100 px-2 py-0.5 text-[#14452b]">
                        {{ m.sport === 'rugby' ? '🏉 Rugby' : '🏑 Hockey' }} · {{ m.category }}
                      </span>
                      <span
                        class="rounded-full px-2 py-0.5"
                        :class="m.clubSide === 'home' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-100 text-amber-800'"
                      >
                        {{ m.clubSide === 'home' ? 'LOCAL' : 'VISITANTE' }}
                      </span>
                      <span class="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">{{ m.period }}</span>
                    </div>
                    <div class="mt-1 text-sm font-extrabold text-slate-900">
                      {{ m.homeTeam }} {{ m.homeScore }} - {{ m.awayScore }} {{ m.awayTeam }}
                    </div>
                    <div class="mt-1 text-xs text-slate-500">
                      <template v-if="getPinDoc(m.id)">
                        PIN Temporal:
                        <code class="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-black text-[#14452b]">
                          {{ getPinDoc(m.id).pin }}
                        </code>
                        · Estado:
                        <strong :class="getPinDoc(m.id).active ? 'text-emerald-700' : 'text-red-600'">
                          {{ getPinDoc(m.id).active ? 'Activo (6 hs)' : 'Revocado' }}
                        </strong>
                      </template>
                      <template v-else>Sin PIN generado</template>
                    </div>
                  </div>

                  <div class="flex flex-wrap items-center gap-1.5">
                    <RouterLink
                      :to="`/operador/${m.id}`"
                      class="rounded-lg bg-[#0c2b1a] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#14452b]"
                    >
                      Operar
                    </RouterLink>
                    <a
                      v-if="getPinDoc(m.id)?.active"
                      :href="getWhatsAppPinLink(m)"
                      target="_blank"
                      rel="noopener"
                      class="rounded-lg bg-[#16a34a] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#15803d]"
                    >
                      WhatsApp PIN
                    </a>
                    <button
                      v-if="getPinDoc(m.id)"
                      type="button"
                      class="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      @click="copyPin(m)"
                    >
                      Copiar
                    </button>
                    <button
                      type="button"
                      class="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      @click="handleRegeneratePin(m.id)"
                    >
                      Nuevo PIN
                    </button>
                    <button
                      v-if="getPinDoc(m.id)"
                      type="button"
                      class="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      @click="handleTogglePin(m.id, !getPinDoc(m.id).active)"
                    >
                      {{ getPinDoc(m.id).active ? 'Revocar' : 'Reactivar' }}
                    </button>

                    <template v-if="confirmDeleteId === m.id">
                      <button
                        type="button"
                        class="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-bold text-white"
                        @click="handleDeleteMatch(m.id)"
                      >
                        Confirmar borrar
                      </button>
                      <button
                        type="button"
                        class="rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-bold text-slate-600"
                        @click="confirmDeleteId = ''"
                      >
                        Cancelar
                      </button>
                    </template>
                    <button
                      v-else
                      type="button"
                      class="rounded-lg border border-red-200 px-2 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50"
                      title="Eliminar partido"
                      @click="confirmDeleteId = m.id"
                    >
                      🗑
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- COLUMNA DERECHA: Tablero Electrónico Arduino + Catálogo Rivales -->
        <div class="space-y-5">
          <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div class="mb-3 flex items-center justify-between gap-2">
              <h2 class="text-base font-extrabold text-[#0c2b1a]">Tablero Electrónico · Arduino / ESP32</h2>
              <span class="rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-extrabold text-red-700">
                JSON VIVO
              </span>
            </div>

            <div class="grid gap-3 sm:grid-cols-2">
              <div>
                <label class="mb-1 block text-xs font-bold text-slate-500">Tablero físico (ID fijo)</label>
                <select
                  v-model="selectedBoardId"
                  class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option v-for="b in boardsStore.boards" :key="b.id" :value="b.id">
                    {{ b.id }} ({{ b.name }})
                  </option>
                </select>
              </div>

              <div>
                <label class="mb-1 block text-xs font-bold text-slate-500">Partido asignado al LED</label>
                <select
                  :value="selectedBoard?.activeMatchId || ''"
                  class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  @change="handleBoardAssign($event.target.value)"
                >
                  <option value="">— Modo espera (idle) —</option>
                  <option v-for="m in matchesStore.matches" :key="m.id" :value="m.id">
                    {{ m.sport.toUpperCase() }} {{ m.category }} · {{ m.homeTeam }} vs {{ m.awayTeam }}
                  </option>
                </select>
              </div>
            </div>

            <!-- Simulador Display LED -->
            <div
              class="my-4 grid grid-cols-[1fr_auto_1fr] items-center rounded-xl border-4 border-slate-700 bg-black p-4 text-center font-mono"
            >
              <div>
                <div class="text-[11px] font-bold text-slate-400">{{ arduinoPayload.homeName }}</div>
                <div class="text-4xl font-black text-red-500">
                  {{ String(arduinoPayload.homeScore).padStart(2, '0') }}
                </div>
              </div>
              <div>
                <div class="text-[11px] font-bold text-amber-300">{{ arduinoPayload.period || 'IDLE' }}</div>
                <div class="text-2xl font-black text-amber-400">{{ arduinoPayload.clockDisplay }}</div>
              </div>
              <div>
                <div class="text-[11px] font-bold text-slate-400">{{ arduinoPayload.awayName || '---' }}</div>
                <div class="text-4xl font-black text-red-500">
                  {{ String(arduinoPayload.awayScore).padStart(2, '0') }}
                </div>
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2">
              <code class="text-xs font-extrabold text-[#14452b]">{{ arduinoUrlLabel }}</code>
              <div class="flex flex-wrap gap-1">
                <button
                  type="button"
                  class="rounded-full px-3 py-1 text-xs font-bold"
                  :class="arduinoFormat === 'json' ? 'bg-[#166534] text-white' : 'border border-slate-300 bg-white text-slate-600'"
                  @click="arduinoFormat = 'json'"
                >
                  JSON
                </button>
                <button
                  type="button"
                  class="rounded-full px-3 py-1 text-xs font-bold"
                  :class="arduinoFormat === 'csv' ? 'bg-[#166534] text-white' : 'border border-slate-300 bg-white text-slate-600'"
                  @click="arduinoFormat = 'csv'"
                >
                  ?format=csv
                </button>
                <button
                  type="button"
                  class="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  @click="copyArduinoUrl"
                >
                  📋 Copiar URL API
                </button>
                <button
                  type="button"
                  :disabled="apiTestLoading"
                  class="rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-bold text-[#14452b] hover:bg-emerald-100 disabled:opacity-50"
                  @click="testArduinoEndpoint"
                >
                  {{ apiTestLoading ? 'Probando...' : '▶ Probar API' }}
                </button>
              </div>
            </div>

            <div class="mt-1.5 break-all rounded-lg bg-slate-100 px-2.5 py-1.5 font-mono text-[11px] text-slate-600">
              {{ arduinoEndpointUrl }}
            </div>

            <div
              v-if="apiTestResult"
              class="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-[11px] text-slate-700"
            >
              {{ apiTestResult }}
            </div>

            <pre class="mt-2 overflow-x-auto rounded-xl bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-emerald-300">{{ arduinoOutput }}</pre>

            <!-- Alta rápida de nuevo tablero físico -->
            <form class="mt-3 flex gap-2 border-t border-slate-100 pt-3" @submit.prevent="handleAddBoard">
              <input
                v-model="newBoardName"
                type="text"
                placeholder="Nuevo tablero físico (ej: Cancha 2 Rugby)"
                class="flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                :disabled="boardsStore.busy"
                class="rounded-xl border border-[#166534] bg-white px-3 py-1.5 text-xs font-extrabold text-[#166534] hover:bg-emerald-50"
              >
                + Crear tablero
              </button>
            </form>
          </section>

          <!-- Catálogo de Rivales -->
          <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 class="mb-2.5 text-sm font-extrabold text-[#0c2b1a]">Catálogo de Clubes Rivales</h2>
            <form class="flex gap-2" @submit.prevent="handleAddRival">
              <input
                v-model="newRivalName"
                type="text"
                placeholder="Ej: San Cirano, Lomas B..."
                class="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                :disabled="boardsStore.busy"
                class="rounded-xl bg-[#166534] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#14452b]"
              >
                + Guardar
              </button>
            </form>
            <div v-if="boardsStore.rivals.length" class="mt-3 flex flex-wrap gap-1.5">
              <span
                v-for="r in boardsStore.rivals"
                :key="r.id"
                class="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700"
              >
                {{ r.name }}
                <button
                  type="button"
                  class="text-slate-400 hover:text-red-600"
                  @click="boardsStore.removeRival(r.id)"
                >
                  ×
                </button>
              </span>
            </div>
          </section>
        </div>
      </div>
    </main>
  </div>
</template>
