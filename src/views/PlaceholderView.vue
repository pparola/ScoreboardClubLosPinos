<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const pageTitle = computed(() => route.meta?.title || 'Scoreboard Club Los Pinos')
const targetPhase = computed(() => route.meta?.phase || 'En construcción')
</script>

<template>
  <main class="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-6 text-center">
    <div class="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-[#14452b] text-xl font-black text-white shadow">
      LP
    </div>
    <h1 class="text-2xl font-extrabold text-[#0c2b1a]">{{ pageTitle }}</h1>
    <p class="mt-2 text-sm text-slate-600">
      Base del proyecto y motor deportivo listos. Esta vista se implementa en <strong>{{ targetPhase }}</strong>.
    </p>
  </main>
</template>
