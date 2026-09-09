<script setup lang="ts">
import DecryptTitle from '../components/DecryptTitle.vue'
import XiaoLiuren from '../components/XiaoLiuren.vue'
</script>

<template>
  <main class="page">
    <div class="card" v-reveal>
      <h1><DecryptTitle text="小六壬 · 武侯马前神课" /></h1>
      <p class="sub">
        《诸葛马前课》云：「手拈三数，指历六神。大安身泰，留连迟疑，速喜亨通，赤口官非，小吉人和，空亡音稀。」
        凡遇仓促临机、进退维谷之际，信手报数，依掌诀指节轮推，立见吉凶应验之期。
      </p>
    </div>
    <XiaoLiuren />
  </main>
</template>
