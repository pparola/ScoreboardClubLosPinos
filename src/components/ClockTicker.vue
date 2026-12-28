<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { computeClockSeconds, formatClock } from '@/core/clock.js'

const props = defineProps({
  match: { type: Object, required: true }
})

const nowMs = ref(Date.now())
let timerId = null

onMounted(() => {
  timerId = setInterval(() => {
    if (props.match?.clockRunning) {
      nowMs.value = Date.now()
    }
  }, 1000)
})

onUnmounted(() => {
  if (timerId) clearInterval(timerId)
})

const display = computed(() => formatClock(computeClockSeconds(props.match, nowMs.value)))
</script>

<template>
  <span class="font-mono tabular-nums">{{ display }}</span>
</template>
