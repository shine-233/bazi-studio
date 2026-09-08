<template>
  <div class="min-h-screen bg-[#f7f4eb] text-[#2b261f] p-4 md:p-8 select-none transition-colors duration-300">
    <!-- 顶栏标题与历史溯源 -->
    <header class="max-w-5xl mx-auto mb-6 flex flex-col md:flex-row items-center justify-between border-b-2 border-[#2b261f]/20 pb-4">
      <div>
        <div class="flex items-center gap-3">
          <span class="text-xs px-2 py-0.5 border border-[#8c2d19] text-[#8c2d19] rounded font-serif">天机益智 · 拓扑滑块</span>
          <span class="text-xs text-[#6e6557]">中国古代三大不可思议之益智神机</span>
        </div>
        <h1 class="text-2xl md:text-3xl font-serif font-bold text-[#1f1a14] mt-1 flex items-center gap-3">
          <span>大宋木版华容道</span>
          <span class="text-sm font-normal text-[#8c2d19] border-l-2 border-[#8c2d19]/40 pl-3">曹瞒兵败赤壁 · 关公义释华容</span>
        </h1>
      </div>

      <div class="mt-4 md:mt-0 flex items-center gap-4">
        <!-- 步数与计时器 -->
        <div class="flex items-center gap-3 bg-[#ebe5d3] px-3 py-1.5 rounded border border-[#2b261f]/15 font-mono text-sm">
          <div class="flex items-center gap-1">
            <span class="text-xs text-[#6e6557]">步数:</span>
            <span class="font-bold text-base text-[#8c2d19]">{{ stepCount }}</span>
          </div>
          <span class="text-[#2b261f]/30">|</span>
          <div class="flex items-center gap-1">
            <span class="text-xs text-[#6e6557]">用时:</span>
            <span class="font-bold text-base">{{ formatTime(elapsedSeconds) }}</span>
          </div>
        </div>

        <router-link
          to="/duobaoge"
          class="px-3 py-1.5 border border-[#2b261f]/30 hover:border-[#8c2d19] text-xs font-serif rounded transition-all hover:bg-[#8c2d19]/10"
        >
          返回多宝阁
        </router-link>
      </div>
    </header>

    <main class="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <!-- 左侧：棋盘核心工作台 -->
      <section class="lg:col-span-7 flex flex-col items-center">
        <!-- 棋局与功能工具栏 -->
        <div class="w-full max-w-md flex flex-wrap items-center justify-between gap-2 mb-4">
          <!-- 阵局选择 -->
          <div class="flex items-center gap-1.5">
            <label class="text-xs font-serif text-[#6e6557]">古局:</label>
            <select
              v-model="currentLayoutKey"
              @change="changeLayout(currentLayoutKey)"
              class="bg-[#ebe5d3] border border-[#2b261f]/20 rounded px-2 py-1 text-xs font-serif focus:outline-none focus:border-[#8c2d19]"
            >
              <option v-for="l in layouts" :key="l.key" :value="l.key">
                {{ l.name }} ({{ l.diff }})
              </option>
            </select>
          </div>

          <!-- 操作按钮组 -->
          <div class="flex items-center gap-1.5">
            <button
              @click="undoMove"
              :disabled="history.length === 0 || isAutoSolving"
              class="px-2.5 py-1 text-xs border border-[#2b261f]/30 rounded hover:border-[#8c2d19] disabled:opacity-40 transition-colors"
              title="撤销上一步"
            >
              悔棋
            </button>
            <button
              @click="resetBoard"
              :disabled="isAutoSolving"
              class="px-2.5 py-1 text-xs border border-[#2b261f]/30 rounded hover:border-[#8c2d19] disabled:opacity-40 transition-colors"
              title="重新开始本局"
            >
              复位
            </button>
            <button
              @click="requestHint"
              :disabled="isWon || isAutoSolving || isComputingBfs"
              class="px-2.5 py-1 text-xs bg-[#8c2d19] text-[#f7f4eb] rounded hover:bg-[#722312] disabled:opacity-40 transition-colors flex items-center gap-1"
              title="指引下一步最优移动"
            >
              <span v-if="isComputingBfs" class="animate-spin">⏳</span>
              <span v-else>💡 锦囊</span>
            </button>
            <button
              @click="toggleAutoSolve"
              :disabled="isWon || isComputingBfs"
              class="px-2.5 py-1 text-xs border border-[#8c2d19] text-[#8c2d19] rounded hover:bg-[#8c2d19]/10 disabled:opacity-40 transition-colors"
            >
              {{ isAutoSolving ? '暂停推演' : '自动推演' }}
            </button>
          </div>
        </div>

        <!-- 华容道 4x5 榫卯实木棋盘 -->
        <div
          class="relative p-4 md:p-5 rounded-lg border-4 border-[#3c2a1a] shadow-2xl bg-[#3c2a1a] transition-all"
          style="box-shadow: inset 0 2px 10px rgba(0,0,0,0.6), 0 10px 30px rgba(43,38,31,0.25);"
        >
          <!-- 棋盘内槽 (4列 x 5行) -->
          <div
            ref="boardContainerRef"
            class="relative bg-[#22160d] rounded border-2 border-[#160d07] overflow-hidden"
            :style="{
              width: `${CELL_SIZE * 4}px`,
              height: `${CELL_SIZE * 5}px`
            }"
            tabindex="0"
            @keydown="handleKeyDown"
          >
            <!-- 背景网格参考榫线 -->
            <div class="absolute inset-0 grid grid-cols-4 grid-rows-5 pointer-events-none opacity-20">
              <div
                v-for="idx in 20"
                :key="idx"
                class="border border-[#e6d0aa]/30 flex items-center justify-center text-[9px] text-[#e6d0aa]/20 font-mono"
              >
                {{ idx - 1 }}
              </div>
            </div>

            <!-- 底部华容隘口出口标记 (x: 1, 2; y: 4) -->
            <div
              class="absolute bottom-0 left-[25%] w-[50%] h-3 border-t-2 border-dashed border-[#c53d20]/80 bg-[#c53d20]/20 flex items-center justify-center"
            >
              <span class="text-[9px] font-serif text-[#c53d20] tracking-widest uppercase font-bold">华容隘口</span>
            </div>

            <!-- 锦囊导引箭头指示 -->
            <div
              v-if="hintInfo"
              class="absolute z-20 pointer-events-none transition-all duration-300"
              :style="{
                left: `${hintInfo.fromX * CELL_SIZE + CELL_SIZE * 0.5 - 12}px`,
                top: `${hintInfo.fromY * CELL_SIZE + CELL_SIZE * 0.5 - 12}px`
              }"
            >
              <div class="w-6 h-6 rounded-full bg-[#c53d20] text-white flex items-center justify-center text-xs font-bold animate-ping opacity-75"></div>
            </div>

            <!-- 各木块 (Piece) -->
            <div
              v-for="p in pieces"
              :key="p.id"
              class="absolute cursor-pointer select-none transition-all duration-200 flex flex-col items-center justify-center rounded group shadow-md"
              :class="[
                p.type === 'caocao' ? 'z-10 ring-2 ring-[#ffd700]/50 hover:ring-[#ffd700]' : 'z-0',
                selectedPieceId === p.id ? 'ring-2 ring-[#c53d20] scale-[0.98]' : '',
                hintInfo && hintInfo.pieceId === p.id ? 'animate-pulse ring-2 ring-yellow-400' : ''
              ]"
              :style="{
                left: `${p.x * CELL_SIZE}px`,
                top: `${p.y * CELL_SIZE}px`,
                width: `${p.w * CELL_SIZE}px`,
                height: `${p.h * CELL_SIZE}px`,
                padding: '3px'
              }"
              @click="onPieceClick(p)"
              @pointerdown="onPointerDown($event, p)"
            >
              <!-- 木块表面材质 -->
              <div
                class="w-full h-full rounded border flex flex-col items-center justify-center relative overflow-hidden transition-transform active:scale-[0.97]"
                :class="getPieceClasses(p)"
                :style="getPieceStyle(p)"
              >
                <!-- 木纹微噪与榫卯反光 -->
                <div class="absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-black/30 pointer-events-none"></div>

                <!-- 雕花角纹 (曹操专属) -->
                <template v-if="p.type === 'caocao'">
                  <span class="text-base md:text-lg font-serif font-bold tracking-widest text-[#fff2d6] drop-shadow-md">
                    {{ p.name }}
                  </span>
                  <span class="text-[9px] tracking-widest text-[#ffd700]/90 font-serif mt-0.5">魏武曹公</span>
                </template>

                <!-- 五虎将 (关羽横刀 / 张赵马黄竖条) -->
                <template v-else-if="p.type === 'general'">
                  <div
                    class="flex items-center justify-center font-serif font-bold text-[#f2ede4] drop-shadow"
                    :class="p.w > p.h ? 'flex-row gap-2 text-sm md:text-base' : 'flex-col text-xs md:text-sm'"
                  >
                    <span v-for="(char, ci) in p.name.split('')" :key="ci">{{ char }}</span>
                  </div>
                </template>

                <!-- 卒 (1x1) -->
                <template v-else>
                  <span class="text-xs font-serif font-bold text-[#2b261f]">
                    {{ p.name }}
                  </span>
                </template>
              </div>
            </div>
          </div>

          <!-- 棋盘边框铭文 -->
          <div class="mt-2 flex items-center justify-between text-[10px] text-[#e6d0aa]/60 font-serif px-1">
            <span>天机榫卯 · 严丝合缝</span>
            <span>左让右挪 · 方得脱险</span>
          </div>
        </div>

        <!-- 键盘操作提示 -->
        <p class="mt-3 text-xs text-[#6e6557] text-center font-serif">
          💡 点击或拖拽木块滑动；亦可点击选中木块后按 <kbd class="px-1 border border-[#2b261f]/20 rounded font-mono bg-[#ebe5d3]">W/A/S/D</kbd> 或方向键滑动
        </p>
      </section>

      <!-- 右侧：拓扑学解析、典籍与锦囊妙法 -->
      <section class="lg:col-span-5 space-y-4 font-serif">
        <!-- 锦囊提示面板 -->
        <div class="bg-[#ebe5d3] p-4 rounded-lg border border-[#2b261f]/15 shadow-sm">
          <h3 class="text-sm font-bold text-[#1f1a14] border-b border-[#2b261f]/15 pb-2 flex items-center justify-between">
            <span class="flex items-center gap-2">
              <span class="w-2 h-2 rounded-full bg-[#8c2d19]"></span>
              军师锦囊妙算
            </span>
            <span class="text-xs font-mono text-[#8c2d19] font-normal">
              {{ bfsStatusText }}
            </span>
          </h3>

          <div class="mt-3 text-xs leading-relaxed text-[#4a4237] space-y-2">
            <p v-if="hintMessage" class="p-2 bg-[#f7f4eb] rounded border border-[#8c2d19]/20 text-[#8c2d19] font-medium">
              {{ hintMessage }}
            </p>
            <p v-else>
              华容道状态空间总计约 26,000 种合法排布。点击上方「💡 锦囊」，天机阁将运行图论 BFS（广度优先搜索），探寻脱离险境的最短步数。
            </p>
          </div>
        </div>

        <!-- 典籍钩沉与解法口诀 -->
        <div class="bg-[#ebe5d3] p-4 rounded-lg border border-[#2b261f]/15 shadow-sm">
          <h3 class="text-sm font-bold text-[#1f1a14] border-b border-[#2b261f]/15 pb-2 flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-[#3c2a1a]"></span>
            《华容解法秘诀》
          </h3>
          <div class="mt-3 text-xs text-[#4a4237] leading-relaxed space-y-2.5">
            <p class="font-bold text-[#8c2d19]">
              “兵常在两翼，将守其关隘；曹公徐徐下，卒子做梯排。”
            </p>
            <p>
              赤壁一役，曹操率残部败退华容道，泥泞羸绝，兵不能行。刘备遣关羽扼守华容隘口。此局之妙，在于将卒相倚、首尾相救，挪移腾挪间见天地转圜。
            </p>
            <div class="border-t border-[#2b261f]/10 pt-2 text-[11px] text-[#6e6557]">
              <span>经典「横刀立马」开局：理论最短解法为 81 步。</span>
            </div>
          </div>
        </div>

        <!-- 历史战绩记事 -->
        <div class="bg-[#ebe5d3] p-4 rounded-lg border border-[#2b261f]/15 shadow-sm">
          <h3 class="text-sm font-bold text-[#1f1a14] border-b border-[#2b261f]/15 pb-2 flex items-center justify-between">
            <span>对局复盘</span>
            <span class="text-xs text-[#6e6557]">已走 {{ history.length }} 步</span>
          </h3>
          <div class="mt-2 max-h-36 overflow-y-auto font-mono text-[11px] space-y-1 text-[#4a4237]">
            <div v-if="history.length === 0" class="text-[#6e6557] italic">
              暂未走子，点击或拖动木块开局...
            </div>
            <div
              v-for="(h, idx) in history.slice(-8)"
              :key="idx"
              class="flex items-center justify-between py-0.5 border-b border-[#2b261f]/5"
            >
              <span>第 {{ history.length - 8 + idx + 1 }} 步: {{ h.name }}</span>
              <span class="text-[#8c2d19] font-bold">{{ h.dirText }}</span>
            </div>
          </div>
        </div>
      </section>
    </main>

    <!-- 胜利结算弹窗 -->
    <div
      v-if="isWon"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in"
    >
      <div class="bg-[#f7f4eb] border-4 border-[#8c2d19] rounded-lg p-6 md:p-8 max-w-sm w-full text-center shadow-2xl relative font-serif">
        <!-- 朱砂大印 -->
        <div class="w-20 h-20 mx-auto mb-3 border-4 border-[#8c2d19] rounded text-[#8c2d19] flex items-center justify-center p-1 text-center font-bold text-xl leading-tight tracking-wider transform -rotate-6">
          绝处<br/>逢生
        </div>

        <h2 class="text-2xl font-bold text-[#1f1a14]">曹公脱险出关！</h2>
        <p class="text-sm text-[#8c2d19] mt-1">义释华容 · 天命未绝</p>

        <div class="my-4 py-3 bg-[#ebe5d3] rounded border border-[#2b261f]/10 text-xs text-[#4a4237] space-y-1">
          <div>对局总步数: <span class="font-bold text-base text-[#8c2d19] font-mono">{{ stepCount }}</span> 步</div>
          <div>总计耗时: <span class="font-bold text-base font-mono">{{ formatTime(elapsedSeconds) }}</span></div>
          <div class="text-[11px] text-[#6e6557] mt-1">评级: {{ getEvaluation() }}</div>
        </div>

        <div class="flex items-center justify-center gap-3 mt-5">
          <button
            @click="resetBoard"
            class="px-4 py-2 bg-[#8c2d19] text-[#f7f4eb] rounded font-bold text-sm hover:bg-[#722312] transition-colors"
          >
            再弈一局
          </button>
          <button
            @click="changeLayout(nextLayoutKey)"
            class="px-4 py-2 border border-[#2b261f]/30 hover:border-[#8c2d19] rounded text-sm transition-colors"
          >
            挑战下一局
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { sfx } from '../lib/sfx'

interface Piece {
  id: number
  type: 'caocao' | 'general' | 'soldier'
  name: string
  w: number
  h: number
  x: number
  y: number
}

interface MoveHistory {
  pieceId: number
  name: string
  fromX: number
  fromY: number
  toX: number
  toY: number
  dirText: string
}

const CELL_SIZE = 76 // 棋盘单格像素大小

// 经典六大布局定义
interface LayoutDef {
  key: string
  name: string
  diff: string
  pieces: Omit<Piece, 'id'>[]
}

const layouts: LayoutDef[] = [
  {
    key: 'hengdao',
    name: '横刀立马',
    diff: '经典 · 81步',
    pieces: [
      { type: 'caocao', name: '曹操', w: 2, h: 2, x: 1, y: 0 },
      { type: 'general', name: '关羽', w: 2, h: 1, x: 1, y: 2 },
      { type: 'general', name: '张飞', w: 1, h: 2, x: 0, y: 0 },
      { type: 'general', name: '赵云', w: 1, h: 2, x: 3, y: 0 },
      { type: 'general', name: '马超', w: 1, h: 2, x: 0, y: 2 },
      { type: 'general', name: '黄忠', w: 1, h: 2, x: 3, y: 2 },
      { type: 'soldier', name: '卒', w: 1, h: 1, x: 0, y: 4 },
      { type: 'soldier', name: '卒', w: 1, h: 1, x: 1, y: 3 },
      { type: 'soldier', name: '卒', w: 1, h: 1, x: 2, y: 3 },
      { type: 'soldier', name: '卒', w: 1, h: 1, x: 3, y: 4 }
    ]
  },
  {
    key: 'jiangyong',
    name: '将拥步兵',
    diff: '易 · 38步',
    pieces: [
      { type: 'caocao', name: '曹操', w: 2, h: 2, x: 1, y: 0 },
      { type: 'general', name: '关羽', w: 2, h: 1, x: 1, y: 2 },
      { type: 'soldier', name: '卒', w: 1, h: 1, x: 0, y: 0 },
      { type: 'soldier', name: '卒', w: 1, h: 1, x: 3, y: 0 },
      { type: 'soldier', name: '卒', w: 1, h: 1, x: 0, y: 1 },
      { type: 'soldier', name: '卒', w: 1, h: 1, x: 3, y: 1 },
      { type: 'general', name: '张飞', w: 1, h: 2, x: 0, y: 2 },
      { type: 'general', name: '赵云', w: 1, h: 2, x: 3, y: 2 },
      { type: 'general', name: '马超', w: 1, h: 2, x: 0, y: 4 },
      { type: 'general', name: '黄忠', w: 1, h: 2, x: 3, y: 4 }
    ]
  },
  {
    key: 'qitou',
    name: '齐头并进',
    diff: '中 · 60步',
    pieces: [
      { type: 'caocao', name: '曹操', w: 2, h: 2, x: 1, y: 0 },
      { type: 'general', name: '张飞', w: 1, h: 2, x: 0, y: 0 },
      { type: 'general', name: '赵云', w: 1, h: 2, x: 3, y: 0 },
      { type: 'general', name: '关羽', w: 2, h: 1, x: 1, y: 2 },
      { type: 'soldier', name: '卒', w: 1, h: 1, x: 1, y: 3 },
      { type: 'soldier', name: '卒', w: 1, h: 1, x: 2, y: 3 },
      { type: 'general', name: '马超', w: 2, h: 1, x: 1, y: 4 },
      { type: 'general', name: '黄忠', w: 1, h: 2, x: 0, y: 2 },
      { type: 'soldier', name: '卒', w: 1, h: 1, x: 3, y: 2 },
      { type: 'soldier', name: '卒', w: 1, h: 1, x: 3, y: 3 }
    ]
  },
  {
    key: 'bingfen',
    name: '兵分三路',
    diff: '中 · 72步',
    pieces: [
      { type: 'caocao', name: '曹操', w: 2, h: 2, x: 1, y: 0 },
      { type: 'general', name: '关羽', w: 2, h: 1, x: 1, y: 2 },
      { type: 'general', name: '张飞', w: 1, h: 2, x: 0, y: 0 },
      { type: 'general', name: '赵云', w: 1, h: 2, x: 3, y: 0 },
      { type: 'soldier', name: '卒', w: 1, h: 1, x: 0, y: 2 },
      { type: 'soldier', name: '卒', w: 1, h: 1, x: 3, y: 2 },
      { type: 'general', name: '马超', w: 1, h: 2, x: 1, y: 3 },
      { type: 'general', name: '黄忠', w: 1, h: 2, x: 2, y: 3 },
      { type: 'soldier', name: '卒', w: 1, h: 1, x: 0, y: 4 },
      { type: 'soldier', name: '卒', w: 1, h: 1, x: 3, y: 4 }
    ]
  },
  {
    key: 'cengceng',
    name: '层层设防',
    diff: '难 · 102步',
    pieces: [
      { type: 'caocao', name: '曹操', w: 2, h: 2, x: 1, y: 0 },
      { type: 'general', name: '张飞', w: 1, h: 2, x: 0, y: 0 },
      { type: 'general', name: '赵云', w: 1, h: 2, x: 3, y: 0 },
      { type: 'general', name: '关羽', w: 2, h: 1, x: 1, y: 2 },
      { type: 'general', name: '马超', w: 1, h: 2, x: 0, y: 2 },
      { type: 'general', name: '黄忠', w: 1, h: 2, x: 3, y: 2 },
      { type: 'soldier', name: '卒', w: 1, h: 1, x: 1, y: 3 },
      { type: 'soldier', name: '卒', w: 1, h: 1, x: 2, y: 3 },
      { type: 'soldier', name: '卒', w: 1, h: 1, x: 1, y: 4 },
      { type: 'soldier', name: '卒', w: 1, h: 1, x: 2, y: 4 }
    ]
  }
]

const currentLayoutKey = ref('hengdao')
const pieces = ref<Piece[]>([])
const selectedPieceId = ref<number | null>(null)
const history = ref<MoveHistory[]>([])
const stepCount = ref(0)
const elapsedSeconds = ref(0)
const isWon = ref(false)
const isAutoSolving = ref(false)
const isComputingBfs = ref(false)
const bfsStatusText = ref('局势平稳')
const hintMessage = ref('')
const hintInfo = ref<{ pieceId: number; fromX: number; fromY: number; toX: number; toY: number } | null>(null)
let timerId: ReturnType<typeof setInterval> | null = null
let autoSolveTimer: ReturnType<typeof setTimeout> | null = null

const nextLayoutKey = computed(() => {
  const idx = layouts.findIndex(l => l.key === currentLayoutKey.value)
  return layouts[(idx + 1) % layouts.length].key
})

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}

function getPieceClasses(p: Piece): string {
  if (p.type === 'caocao') {
    return 'bg-gradient-to-br from-[#8c2d19] to-[#5b190c] border-[#ffd700]/70 text-[#fff2d6]'
  }
  if (p.type === 'general') {
    if (p.name === '关羽') return 'bg-gradient-to-br from-[#283d31] to-[#18261e] border-[#5e8c71] text-[#e8f5ec]'
    if (p.name === '张飞') return 'bg-gradient-to-br from-[#262422] to-[#141312] border-[#55504a] text-[#f2ede4]'
    if (p.name === '赵云') return 'bg-gradient-to-br from-[#68707c] to-[#424851] border-[#a0abbd] text-white'
    return 'bg-gradient-to-br from-[#543b2b] to-[#36251b] border-[#8a644c] text-[#f7e6d0]'
  }
  return 'bg-gradient-to-br from-[#d4b068] to-[#ab8841] border-[#7d6026] text-[#241a0d]'
}

function getPieceStyle(p: Piece): Record<string, string> {
  return {
    boxShadow: p.type === 'caocao'
      ? 'inset 0 1px 3px rgba(255,255,255,0.3), 0 3px 6px rgba(0,0,0,0.5)'
      : 'inset 0 1px 2px rgba(255,255,255,0.2), 0 2px 4px rgba(0,0,0,0.4)'
  }
}

// 获取 4x5 棋盘被占用的状态数组 (4x5 = 20)
function getOccupiedGrid(excludePieceId?: number): (number | null)[] {
  const grid = new Array(20).fill(null)
  for (const p of pieces.value) {
    if (excludePieceId !== undefined && p.id === excludePieceId) continue
    for (let r = 0; r < p.h; r++) {
      for (let c = 0; c < p.w; c++) {
        const idx = (p.y + r) * 4 + (p.x + c)
        grid[idx] = p.id
      }
    }
  }
  return grid
}

// 检查木块移动至 (targetX, targetY) 是否合法
function canMoveTo(p: Piece, targetX: number, targetY: number): boolean {
  if (targetX < 0 || targetX + p.w > 4 || targetY < 0 || targetY + p.h > 5) return false
  const grid = getOccupiedGrid(p.id)
  for (let r = 0; r < p.h; r++) {
    for (let c = 0; c < p.w; c++) {
      const idx = (targetY + r) * 4 + (targetX + c)
      if (grid[idx] !== null) return false
    }
  }
  return true
}

// 获取木块的所有合法单步移动方向
function getValidMoves(p: Piece): { dx: number; dy: number; dirText: string }[] {
  const moves: { dx: number; dy: number; dirText: string }[] = []
  if (canMoveTo(p, p.x, p.y - 1)) moves.push({ dx: 0, dy: -1, dirText: '上移' })
  if (canMoveTo(p, p.x, p.y + 1)) moves.push({ dx: 0, dy: 1, dirText: '下移' })
  if (canMoveTo(p, p.x - 1, p.y)) moves.push({ dx: -1, dy: 0, dirText: '左移' })
  if (canMoveTo(p, p.x + 1, p.y)) moves.push({ dx: 1, dy: 0, dirText: '右移' })
  return moves
}

// 执行木块移动
function executeMove(p: Piece, dx: number, dy: number, dirText: string): boolean {
  const newX = p.x + dx
  const newY = p.y + dy
  if (!canMoveTo(p, newX, newY)) return false

  history.value.push({
    pieceId: p.id,
    name: p.name,
    fromX: p.x,
    fromY: p.y,
    toX: newX,
    toY: newY,
    dirText
  })

  p.x = newX
  p.y = newY
  stepCount.value++
  hintInfo.value = null
  hintMessage.value = ''

  sfx.woodBlockSlide()
  setTimeout(() => {
    sfx.woodBlockThud()
  }, 120)

  // 胜利判定：曹操 (2x2) 到达 (x: 1, y: 3)
  if (p.type === 'caocao' && p.x === 1 && p.y === 3) {
    onVictory()
  }

  return true
}

// 点击木块：如果只有一个可行方向直接滑动，否则高亮选中
function onPieceClick(p: Piece): void {
  if (isWon.value || isAutoSolving.value) return
  selectedPieceId.value = p.id

  const moves = getValidMoves(p)
  if (moves.length === 1) {
    executeMove(p, moves[0].dx, moves[0].dy, moves[0].dirText)
  }
}

// 指针拖拽交互
let dragStartX = 0
let dragStartY = 0
let draggingPiece: Piece | null = null

function onPointerDown(e: PointerEvent, p: Piece): void {
  if (isWon.value || isAutoSolving.value) return
  selectedPieceId.value = p.id
  draggingPiece = p
  dragStartX = e.clientX
  dragStartY = e.clientY

  const onPointerMove = (moveEv: PointerEvent) => {
    if (!draggingPiece) return
    const diffX = moveEv.clientX - dragStartX
    const diffY = moveEv.clientY - dragStartY
    const threshold = CELL_SIZE * 0.35

    if (Math.abs(diffX) > threshold && Math.abs(diffX) > Math.abs(diffY)) {
      const dir = diffX > 0 ? { dx: 1, dy: 0, text: '右移' } : { dx: -1, dy: 0, text: '左移' }
      if (executeMove(draggingPiece, dir.dx, dir.dy, dir.text)) {
        cleanup()
      }
    } else if (Math.abs(diffY) > threshold && Math.abs(diffY) > Math.abs(diffX)) {
      const dir = diffY > 0 ? { dx: 0, dy: 1, text: '下移' } : { dx: 0, dy: -1, text: '上移' }
      if (executeMove(draggingPiece, dir.dx, dir.dy, dir.text)) {
        cleanup()
      }
    }
  }

  const cleanup = () => {
    draggingPiece = null
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', cleanup)
  }

  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', cleanup)
}

// 键盘事件处理 (WASD / 方向键)
function handleKeyDown(e: KeyboardEvent): void {
  if (isWon.value || isAutoSolving.value || selectedPieceId.value === null) return
  const p = pieces.value.find(item => item.id === selectedPieceId.value)
  if (!p) return

  if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
    e.preventDefault()
    executeMove(p, 0, -1, '上移')
  } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
    e.preventDefault()
    executeMove(p, 0, 1, '下移')
  } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
    e.preventDefault()
    executeMove(p, -1, 0, '左移')
  } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
    e.preventDefault()
    executeMove(p, 1, 0, '右移')
  }
}

// 悔棋 / 撤销
function undoMove(): void {
  if (history.value.length === 0 || isAutoSolving.value) return
  const last = history.value.pop()
  if (!last) return

  const p = pieces.value.find(item => item.id === last.pieceId)
  if (p) {
    p.x = last.fromX
    p.y = last.fromY
    stepCount.value = Math.max(0, stepCount.value - 1)
    sfx.woodBlockSlide()
  }
}

// 切换阵局
function changeLayout(key: string): void {
  currentLayoutKey.value = key
  resetBoard()
}

// 重置棋盘
function resetBoard(): void {
  stopAutoSolve()
  isWon.value = false
  stepCount.value = 0
  elapsedSeconds.value = 0
  history.value = []
  hintInfo.value = null
  hintMessage.value = ''
  bfsStatusText.value = '局势平稳'

  const found = layouts.find(l => l.key === currentLayoutKey.value) || layouts[0]
  pieces.value = found.pieces.map((item, idx) => ({
    ...item,
    id: idx + 1
  }))

  selectedPieceId.value = pieces.value[0]?.id ?? null
  sfx.woodClack()
}

// 获胜结算
function onVictory(): void {
  isWon.value = true
  stopAutoSolve()
  sfx.puzzleVictoryChime()
}

function getEvaluation(): string {
  if (stepCount.value <= 45) return '神机妙算 · 绝世国手'
  if (stepCount.value <= 85) return '运筹帷幄 · 智勇双全'
  return '千回百转 · 终脱重围'
}

// ================== BFS 智能寻路算法 ==================
function serializeState(list: Piece[]): string {
  // 按照规范格式序列化：20 个字符 (C: 曹操, H: 横将, V: 竖将, S: 卒, .: 空位)
  const grid = new Array(20).fill('.')
  for (const p of list) {
    const code = p.type === 'caocao' ? 'C' : (p.w === 2 ? 'H' : (p.h === 2 ? 'V' : 'S'))
    for (let r = 0; r < p.h; r++) {
      for (let c = 0; c < p.w; c++) {
        grid[(p.y + r) * 4 + (p.x + c)] = code
      }
    }
  }
  return grid.join('')
}

interface BfsNode {
  pieces: { id: number; w: number; h: number; x: number; y: number; name: string }[]
  parent: BfsNode | null
  movedPieceId: number
  fromX: number
  fromY: number
  toX: number
  toY: number
  dirText: string
}

function solveBfs(): BfsNode | null {
  const initial = pieces.value.map(p => ({
    id: p.id,
    w: p.w,
    h: p.h,
    x: p.x,
    y: p.y,
    name: p.name,
    type: p.type
  }))

  const queue: BfsNode[] = [{
    pieces: initial,
    parent: null,
    movedPieceId: 0,
    fromX: 0,
    fromY: 0,
    toX: 0,
    toY: 0,
    dirText: ''
  }]

  const visited = new Set<string>()
  visited.add(serializeState(pieces.value))

  const maxSteps = 15000 // 搜索节点安全上限
  let iterations = 0

  while (queue.length > 0 && iterations < maxSteps) {
    iterations++
    const curr = queue.shift()!

    // 判断目标：曹操 (id 1, w:2, h:2) 到达 x: 1, y: 3
    const caocao = curr.pieces.find(p => p.w === 2 && p.h === 2)
    if (caocao && caocao.x === 1 && caocao.y === 3) {
      return curr
    }

    // 构建占用网格
    const grid = new Array(20).fill(null)
    for (const p of curr.pieces) {
      for (let r = 0; r < p.h; r++) {
        for (let c = 0; c < p.w; c++) {
          grid[(p.y + r) * 4 + (p.x + c)] = p.id
        }
      }
    }

    // 尝试移动每一个棋子
    for (const p of curr.pieces) {
      const dirs = [
        { dx: 0, dy: -1, text: '上移' },
        { dx: 0, dy: 1, text: '下移' },
        { dx: -1, dy: 0, text: '左移' },
        { dx: 1, dy: 0, text: '右移' }
      ]

      for (const d of dirs) {
        const nx = p.x + d.dx
        const ny = p.y + d.dy
        if (nx < 0 || nx + p.w > 4 || ny < 0 || ny + p.h > 5) continue

        // 检查目标区域是否为空
        let conflict = false
        for (let r = 0; r < p.h; r++) {
          for (let c = 0; c < p.w; c++) {
            const occupant = grid[(ny + r) * 4 + (nx + c)]
            if (occupant !== null && occupant !== p.id) {
              conflict = true
              break
            }
          }
          if (conflict) break
        }

        if (!conflict) {
          // 生成新状态
          const nextPieces = curr.pieces.map(item =>
            item.id === p.id ? { ...item, x: nx, y: ny } : item
          )
          // 序列化
          const key = serializeState(nextPieces as Piece[])
          if (!visited.has(key)) {
            visited.add(key)
            queue.push({
              pieces: nextPieces,
              parent: curr,
              movedPieceId: p.id,
              fromX: p.x,
              fromY: p.y,
              toX: nx,
              toY: ny,
              dirText: d.text
            })
          }
        }
      }
    }
  }

  return null
}

// 锦囊妙计：请求单步提示
function requestHint(): void {
  isComputingBfs.value = true
  bfsStatusText.value = '军师正在推演...'

  setTimeout(() => {
    const solution = solveBfs()
    isComputingBfs.value = false

    if (!solution) {
      bfsStatusText.value = '步入迷局，建议撤回'
      hintMessage.value = '当前局势过于错综或已深陷死局，不妨回退几步重试。'
      return
    }

    // 回溯出第一步
    let node: BfsNode = solution
    const path: BfsNode[] = []
    while (node.parent) {
      path.unshift(node)
      node = node.parent
    }

    if (path.length > 0) {
      const step = path[0]
      const p = pieces.value.find(item => item.id === step.movedPieceId)
      if (p) {
        selectedPieceId.value = p.id
        hintInfo.value = {
          pieceId: p.id,
          fromX: step.fromX,
          fromY: step.fromY,
          toX: step.toX,
          toY: step.toY
        }
        hintMessage.value = `妙计：将【${p.name}】向${step.dirText.slice(0, 1)}移一格。据推演尚需 ${path.length} 步破关。`
        bfsStatusText.value = `最优解尚需 ${path.length} 步`
        sfx.blip()
      }
    } else {
      hintMessage.value = '曹操已至隘口，脱险在即！'
    }
  }, 50)
}

// 自动推演演示
function toggleAutoSolve(): void {
  if (isAutoSolving.value) {
    stopAutoSolve()
    return
  }

  isAutoSolving.value = true
  runAutoSolveStep()
}

function runAutoSolveStep(): void {
  if (!isAutoSolving.value) return

  const solution = solveBfs()
  if (!solution) {
    stopAutoSolve()
    hintMessage.value = '自动推演未找到可行进路，暂停推演。'
    return
  }

  let node: BfsNode = solution
  const path: BfsNode[] = []
  while (node.parent) {
    path.unshift(node)
    node = node.parent
  }

  if (path.length === 0) {
    stopAutoSolve()
    return
  }

  const nextStep = path[0]
  const p = pieces.value.find(item => item.id === nextStep.movedPieceId)
  if (p) {
    selectedPieceId.value = p.id
    executeMove(p, nextStep.toX - nextStep.fromX, nextStep.toY - nextStep.fromY, nextStep.dirText)
  }

  if (!isWon.value && isAutoSolving.value) {
    autoSolveTimer = setTimeout(() => {
      runAutoSolveStep()
    }, 450)
  } else {
    stopAutoSolve()
  }
}

function stopAutoSolve(): void {
  isAutoSolving.value = false
  if (autoSolveTimer) {
    clearTimeout(autoSolveTimer)
    autoSolveTimer = null
  }
}

onMounted(() => {
  resetBoard()
  timerId = setInterval(() => {
    if (!isWon.value) {
      elapsedSeconds.value++
    }
  }, 1000)
})

onUnmounted(() => {
  if (timerId) clearInterval(timerId)
  stopAutoSolve()
})
</script>

<style scoped>
@keyframes fadeIn {
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
}
.animate-fade-in {
  animation: fadeIn 0.3s ease-out forwards;
}
</style>
