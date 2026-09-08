<script setup lang="ts">
/**
 * 案头手谈 · 宋代黑白子围棋死活推演与落子微物理台 (WeiqiView.vue)
 * =================================================================
 * 琴棋书画之「棋」——中国古代阴阳哲学与易道推演的最高载体：
 *   - 榧木古盘与温润云子（透光深碧黑子、凝脂白子）；
 *   - 纯正围棋算气与提子算法（连通块洪泛算法计算「气」，吃子清盘）；
 *   - 物理声学与触觉：
 *     - 云子落榧木盘清脆击木声（sfx.stoneClack）；
 *     - 提子落瓷罐清响（sfx.coinClash）；
 *     - 硬件触感微震反馈（sfx.haptic）；
 *   - 《玄玄棋经》《忘忧清乐集》宋代经典死活玄机名局：
 *     - 【金鸡独立】、【老僧抱石】、【乌龟不出头】、【天元初分】；
 *   - 自由推演手谈、悔棋、清盘与朱砂「妙手通玄」钤印。
 */
import { computed, ref } from 'vue'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'
import { vReveal } from '../lib/reveal'

type Stone = 'B' | 'W' | null
const BOARD_SIZE = 9

// 棋盘数据 (9x9)
const board = ref<Stone[][]>(
  Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null))
)

// 当前执子方：黑先白后
const currentTurn = ref<'B' | 'W'>('B')
const moveCount = ref(0)
const capturedB = ref(0) // 白棋提黑子数
const capturedW = ref(0) // 黑棋提白子数
const hoverPos = ref<{ r: number; c: number } | null>(null)
const lastMove = ref<{ r: number; c: number } | null>(null)
const solved = ref(false)

// 历史记录用于悔棋
interface HistoryStep {
  board: Stone[][]
  turn: 'B' | 'W'
  lastMove: { r: number; c: number } | null
  capturedB: number
  capturedW: number
}
const historyStack = ref<HistoryStep[]>([])

// 经典死活名局预设
interface Puzzle {
  id: string
  title: string
  book: string
  intro: string
  toPlay: 'B' | 'W'
  goal: string
  stones: Array<{ r: number; c: number; color: 'B' | 'W' }>
}

const PUZZLES: Puzzle[] = [
  {
    id: 'free',
    title: '天元初分 · 自由手谈',
    book: '易道对弈',
    intro: '无子之盘，如太极未动。随意落子，悟阴阳黑白消长之理。',
    toPlay: 'B',
    goal: '自由推演',
    stones: [],
  },
  {
    id: 'snapback',
    title: '老僧抱石 · 倒扑妙手',
    book: '《玄玄棋经》',
    intro: '白子看似连络，实则气紧。黑子投子入网，诱白提吃，而后聚而歼之。',
    toPlay: 'B',
    goal: '黑先，施展倒扑提吃白三子',
    stones: [
      { r: 1, c: 1, color: 'W' },
      { r: 1, c: 2, color: 'W' },
      { r: 2, c: 1, color: 'W' },
      { r: 0, c: 1, color: 'B' },
      { r: 0, c: 2, color: 'B' },
      { r: 1, c: 0, color: 'B' },
      { r: 2, c: 0, color: 'B' },
      { r: 3, c: 1, color: 'B' },
      { r: 2, c: 2, color: 'B' },
    ],
  },
  {
    id: 'crane',
    title: '金鸡独立 · 角隅杀着',
    book: '《忘忧清乐集》',
    intro: '角上一子立下，两边白棋气尽无法入气，如金鸡独立神妙绝伦。',
    toPlay: 'B',
    goal: '黑先，于一之二立下制胜',
    stones: [
      { r: 0, c: 0, color: 'W' },
      { r: 0, c: 2, color: 'W' },
      { r: 1, c: 0, color: 'W' },
      { r: 2, c: 0, color: 'B' },
      { r: 2, c: 1, color: 'B' },
      { r: 1, c: 2, color: 'B' },
      { r: 0, c: 3, color: 'B' },
    ],
  },
  {
    id: 'squeeze',
    title: '乌龟不出头 · 胀牯牛杀',
    book: '《玄玄棋经》',
    intro: '角隅紧逼，利用棋盘边界迫使白子气数消亡。',
    toPlay: 'B',
    goal: '黑先，紧气分断封死角隅',
    stones: [
      { r: 0, c: 1, color: 'W' },
      { r: 1, c: 1, color: 'W' },
      { r: 1, c: 2, color: 'W' },
      { r: 0, c: 0, color: 'B' },
      { r: 1, c: 0, color: 'B' },
      { r: 2, c: 1, color: 'B' },
      { r: 2, c: 2, color: 'B' },
      { r: 0, c: 3, color: 'B' },
    ],
  },
]

const currentPuzzleIdx = ref(0)
const currentPuzzle = computed(() => PUZZLES[currentPuzzleIdx.value]!)

function loadPuzzle(idx: number): void {
  currentPuzzleIdx.value = idx
  const p = PUZZLES[idx]!
  board.value = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null))
  p.stones.forEach((s) => {
    board.value[s.r]![s.c] = s.color
  })
  currentTurn.value = p.toPlay
  moveCount.value = 0
  capturedB.value = 0
  capturedW.value = 0
  lastMove.value = null
  historyStack.value = []
  solved.value = false
  sfx.flip()
  toast(`已布设古谱名局：【${p.title}】`)
}

/** 围棋算法：获取某块连通棋子的全部坐标与外气集合 */
function getGroupAndLiberties(b: Stone[][], startR: number, startC: number): {
  color: Stone
  stones: Array<{ r: number; c: number }>
  liberties: Set<string>
} {
  const color = b[startR]![startC]
  const stones: Array<{ r: number; c: number }> = []
  const liberties = new Set<string>()
  if (!color) return { color: null, stones, liberties }

  const visited = new Set<string>()
  const queue: Array<{ r: number; c: number }> = [{ r: startR, c: startC }]
  visited.add(`${startR},${startC}`)

  const dirs = [
    [-1, 0], [1, 0], [0, -1], [0, 1],
  ]

  while (queue.length > 0) {
    const { r, c } = queue.pop()!
    stones.push({ r, c })

    dirs.forEach(([dr, dc]) => {
      const nr = r + dr!
      const nc = c + dc!
      if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE) {
        const neighbor = b[nr]![nc]
        if (neighbor === null) {
          liberties.add(`${nr},${nc}`)
        } else if (neighbor === color && !visited.has(`${nr},${nc}`)) {
          visited.add(`${nr},${nc}`)
          queue.push({ r: nr, c: nc })
        }
      }
    })
  }

  return { color, stones, liberties }
}

/** 尝试在 (r, c) 落子 */
function playMove(r: number, c: number): void {
  if (board.value[r]![c] !== null) return

  const turn = currentTurn.value
  const opponent: Stone = turn === 'B' ? 'W' : 'B'

  // 1. 深拷贝棋盘预模拟落子
  const nextBoard: Stone[][] = board.value.map((row) => [...row])
  nextBoard[r]![c] = turn

  // 2. 检查四周敌子是否有气尽被提吃的
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]]
  const capturedStones: Array<{ r: number; c: number }> = []
  const checkedOpponents = new Set<string>()

  dirs.forEach(([dr, dc]) => {
    const nr = r + dr!
    const nc = c + dc!
    if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE) {
      if (nextBoard[nr]![nc] === opponent && !checkedOpponents.has(`${nr},${nc}`)) {
        const group = getGroupAndLiberties(nextBoard, nr, nc)
        group.stones.forEach((s) => checkedOpponents.add(`${s.r},${s.c}`))
        if (group.liberties.size === 0) {
          capturedStones.push(...group.stones)
        }
      }
    }
  })

  // 3. 提吃对方死子
  if (capturedStones.length > 0) {
    capturedStones.forEach((s) => {
      nextBoard[s.r]![s.c] = null
    })
  } else {
    // 若未提子，检查自身是否有气（自杀禁手检查）
    const selfGroup = getGroupAndLiberties(nextBoard, r, c)
    if (selfGroup.liberties.size === 0) {
      sfx.blip()
      toast('此着无气，属禁入自尽之点')
      return
    }
  }

  // 4. 保存历史记录用于悔棋
  historyStack.value.push({
    board: board.value.map((row) => [...row]),
    turn: currentTurn.value,
    lastMove: lastMove.value ? { ...lastMove.value } : null,
    capturedB: capturedB.value,
    capturedW: capturedW.value,
  })

  // 5. 应用新棋盘并鸣落子声与微震
  board.value = nextBoard
  lastMove.value = { r, c }
  moveCount.value++
  sfx.stoneClack(0.09)
  sfx.haptic(16)

  if (capturedStones.length > 0) {
    if (turn === 'B') {
      capturedW.value += capturedStones.length
    } else {
      capturedB.value += capturedStones.length
    }
    sfx.coinClash(0.06)
    toast(`${turn === 'B' ? '黑子' : '白子'}提得 ${capturedStones.length} 子！`)

    if (currentPuzzle.value.id !== 'free') {
      solved.value = true
      sfx.sealStamp(0.12)
      toast('妙着得手！解开古谱玄机')
    }
  }

  // 切换行棋方
  currentTurn.value = opponent
}

/** 悔棋 */
function undoMove(): void {
  if (historyStack.value.length === 0) return
  const prev = historyStack.value.pop()!
  board.value = prev.board
  currentTurn.value = prev.turn
  lastMove.value = prev.lastMove
  capturedB.value = prev.capturedB
  capturedW.value = prev.capturedW
  moveCount.value = Math.max(0, moveCount.value - 1)
  solved.value = false
  sfx.woodClack(0.06)
  toast('已收回前着')
}

/** 清盘复位 */
function resetBoard(): void {
  loadPuzzle(currentPuzzleIdx.value)
}

function onHoverCell(r: number, c: number): void {
  hoverPos.value = { r, c }
  sfx.tick()
}

function onLeaveGrid(): void {
  hoverPos.value = null
}
</script>

<template>
  <main class="page weiqi-page">
    <!-- 顶栏介绍 -->
    <div class="card intro-card" v-reveal>
      <div class="intro-header">
        <div>
          <h2>案头手谈 · 宋代黑白子围棋死活推演台</h2>
          <p class="sub">
            琴棋书画之「棋」——局方而静，棋圆而动。黑白两色演阴阳，九路方寸辨死活。
            落子有声，榧木生香。
          </p>
        </div>

        <div class="puzzle-tabs">
          <button
            v-for="(p, idx) in PUZZLES"
            :key="p.id"
            class="tab-btn"
            :class="{ on: currentPuzzleIdx === idx }"
            @click="loadPuzzle(idx)"
          >
            {{ p.title.split(' · ')[0] }}
          </button>
        </div>
      </div>
    </div>

    <!-- 案几与对弈台 -->
    <div class="weiqi-bench-layout" v-reveal="60">
      <!-- 左侧：黑子棋罐与提子 -->
      <div class="stone-bowl black-bowl card">
        <div class="bowl-cap">
          <span class="bowl-seal">黑</span>
          <b>云子墨玉</b>
        </div>
        <div class="bowl-inner black-inner">
          <div class="stone-pile">
            <span v-for="i in 8" :key="'b' + i" class="visual-stone black" />
          </div>
        </div>
        <div class="bowl-stats">
          <span>提得白子：<b>{{ capturedW }}</b> 子</span>
          <span v-if="currentTurn === 'B'" class="turn-badge">执黑当令</span>
        </div>
      </div>

      <!-- 中央：榧木棋盘 -->
      <div class="board-card card">
        <div class="board-top-bar">
          <div class="cur-puzzle-info">
            <b>{{ currentPuzzle.title }}</b>
            <small>{{ currentPuzzle.book }} · {{ currentPuzzle.goal }}</small>
          </div>
          <div class="board-actions">
            <button class="ghost sm" :disabled="historyStack.length === 0" @click="undoMove">
              ↩ 悔棋
            </button>
            <button class="ghost sm" @click="resetBoard">
              🔄 拂盘重来
            </button>
          </div>
        </div>

        <!-- 9×9 榧木实体纹理棋盘 -->
        <div class="wood-board-wrap" @mouseleave="onLeaveGrid">
          <div class="wood-board">
            <!-- 棋盘网格线条 -->
            <svg class="board-grid-svg" viewBox="0 0 450 450" aria-label="围棋盘面">
              <!-- 边框双线 -->
              <rect x="25" y="25" width="400" height="400" class="outer-grid-line" />

              <!-- 经纬交叉线 (9x9, 间距 50px) -->
              <g class="grid-lines">
                <line
                  v-for="i in 9" :key="'h' + i"
                  x1="25" :y1="25 + (i - 1) * 50"
                  x2="425" :y2="25 + (i - 1) * 50"
                  class="grid-line"
                />
                <line
                  v-for="i in 9" :key="'v' + i"
                  :x1="25 + (i - 1) * 50" y1="25"
                  :x2="25 + (i - 1) * 50" y2="425"
                  class="grid-line"
                />
              </g>

              <!-- 星位与天元 (4个角星 + 1个天元) -->
              <circle cx="125" cy="125" r="3.2" class="star-point" />
              <circle cx="325" cy="125" r="3.2" class="star-point" />
              <circle cx="225" cy="225" r="3.8" class="star-point tianyuan" />
              <circle cx="125" cy="325" r="3.2" class="star-point" />
              <circle cx="325" cy="325" r="3.2" class="star-point" />
            </svg>

            <!-- 棋盘交叉点交互层 (9x9 按钮格) -->
            <div class="intersections-layer">
              <div
                v-for="r in 9" :key="'r' + r"
                class="intersection-row"
              >
                <button
                  v-for="c in 9" :key="'c' + c"
                  class="intersection-dot"
                  :class="{
                    hasStone: board[r - 1]![c - 1] !== null,
                    isLast: lastMove?.r === r - 1 && lastMove?.c === c - 1,
                  }"
                  :aria-label="`落子 ${r}行${c}列`"
                  @mouseenter="onHoverCell(r - 1, c - 1)"
                  @click="playMove(r - 1, c - 1)"
                >
                  <!-- 实际棋子实体 -->
                  <span
                    v-if="board[r - 1]![c - 1] === 'B'"
                    class="stone-entity black-stone"
                  />
                  <span
                    v-else-if="board[r - 1]![c - 1] === 'W'"
                    class="stone-entity white-stone"
                  />

                  <!-- 悬停幽灵棋子指示 -->
                  <span
                    v-else-if="hoverPos?.r === r - 1 && hoverPos?.c === c - 1"
                    class="ghost-stone"
                    :class="currentTurn === 'B' ? 'ghost-black' : 'ghost-white'"
                  />
                </button>
              </div>
            </div>

            <!-- 解开古局朱砂通玄印章 -->
            <div v-if="solved" class="solved-seal-wrap">
              <span class="solved-seal">妙手通玄</span>
            </div>
          </div>
        </div>

        <div class="board-footer">
          <span>局势已行：第 <b>{{ moveCount }}</b> 手</span>
          <span class="board-hint">点击十字路口即可落子，围困无气者立提</span>
        </div>
      </div>

      <!-- 右侧：白子棋罐与提子 -->
      <div class="stone-bowl white-bowl card">
        <div class="bowl-cap">
          <span class="bowl-seal">白</span>
          <b>凝脂白玉</b>
        </div>
        <div class="bowl-inner white-inner">
          <div class="stone-pile">
            <span v-for="i in 8" :key="'w' + i" class="visual-stone white" />
          </div>
        </div>
        <div class="bowl-stats">
          <span>提得黑子：<b>{{ capturedB }}</b> 子</span>
          <span v-if="currentTurn === 'W'" class="turn-badge">执白当令</span>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
.weiqi-page {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}

.intro-card {
  padding: var(--sp-4) var(--sp-5);
}

.intro-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--sp-4);
}

.puzzle-tabs {
  display: flex;
  gap: 6px;
  background: var(--inset);
  padding: 3px;
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line);
  flex-wrap: wrap;
}

.tab-btn {
  padding: 4px 12px;
  background: none;
  border: none;
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--dim);
  border-radius: 2px;
  cursor: pointer;
  transition: all var(--dur-fast) var(--ease-out);
}

.tab-btn.on {
  background: var(--panel);
  color: var(--gold);
  font-weight: 700;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
}

/* 案几三列布局 */
.weiqi-bench-layout {
  display: grid;
  grid-template-columns: 200px 1fr 200px;
  gap: var(--sp-4);
  align-items: start;
}

/* 棋罐样式 */
.stone-bowl {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--sp-4);
  gap: var(--sp-3);
  background: var(--panel-2);
}

.bowl-cap {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  width: 100%;
  border-bottom: var(--rule-hair) solid var(--line);
  padding-bottom: 6px;
}

.bowl-seal {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  background: var(--gold);
  color: var(--on-accent);
  font-family: var(--display);
  font-size: 0.8rem;
  font-weight: 700;
  border-radius: 2px;
}

.bowl-inner {
  width: 110px;
  height: 110px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  border: 4px solid var(--line);
  box-shadow: inset 0 8px 18px rgba(0, 0, 0, 0.2);
}

.black-inner {
  background: #252220;
}

.white-inner {
  background: #e8e2d4;
}

.stone-pile {
  display: flex;
  flex-wrap: wrap;
  width: 60px;
  height: 60px;
  justify-content: center;
  align-content: center;
  gap: 4px;
}

.visual-stone {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.35);
}

.visual-stone.black {
  background: radial-gradient(circle at 35% 35%, #423d38, #181614);
}

.visual-stone.white {
  background: radial-gradient(circle at 35% 35%, #ffffff, #dcd5c4);
  border: 1px solid rgba(0, 0, 0, 0.15);
}

.bowl-stats {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  font-size: 11.5px;
  color: var(--dim);
}

.bowl-stats b {
  color: var(--gold);
  font-size: 13px;
}

.turn-badge {
  display: inline-block;
  padding: 2px 8px;
  background: var(--gold);
  color: var(--on-accent);
  border-radius: 2px;
  font-family: var(--display);
  font-size: 10.5px;
  font-weight: 700;
}

/* 棋盘主体 */
.board-card {
  padding: var(--sp-4);
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  align-items: center;
}

.board-top-bar {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: var(--rule-hair) solid var(--line);
  padding-bottom: var(--sp-2);
}

.cur-puzzle-info b {
  display: block;
  font-family: var(--display);
  font-size: var(--fs-h3);
}

.cur-puzzle-info small {
  font-size: 11.5px;
  color: var(--dim);
}

.board-actions {
  display: flex;
  gap: 6px;
}

/* 榧木纹理容器 */
.wood-board-wrap {
  position: relative;
  width: 100%;
  max-width: 480px;
  aspect-ratio: 1 / 1;
  background: #d4a76a; /* 传统黄榧木底色 */
  border: 12px solid #8c5828;
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.28), inset 0 2px 6px rgba(255, 255, 255, 0.3);
  border-radius: 4px;
  display: grid;
  place-items: center;
  padding: 12px;
}

.wood-board {
  position: relative;
  width: 100%;
  height: 100%;
}

.board-grid-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.outer-grid-line {
  fill: none;
  stroke: #452814;
  stroke-width: 2.4;
}

.grid-line {
  stroke: #5c381c;
  stroke-width: 1.2;
}

.star-point {
  fill: #452814;
}

.star-point.tianyuan {
  fill: #8b2518;
}

/* 交叉点按钮网格 (9x9) */
.intersections-layer {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-rows: repeat(9, 1fr);
  width: 100%;
  height: 100%;
}

.intersection-row {
  display: grid;
  grid-template-columns: repeat(9, 1fr);
}

.intersection-dot {
  position: relative;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  display: grid;
  place-items: center;
}

/* 实体棋子 */
.stone-entity {
  width: 82%;
  height: 82%;
  border-radius: 50%;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.45);
  animation: drop-stone 0.18s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.black-stone {
  background: radial-gradient(circle at 35% 35%, #423d38, #181614);
}

.white-stone {
  background: radial-gradient(circle at 35% 35%, #ffffff, #dcd5c4);
  border: 1px solid rgba(0, 0, 0, 0.15);
}

.intersection-dot.isLast .stone-entity::after {
  content: '';
  position: absolute;
  width: 6px;
  height: 6px;
  background: var(--gold);
  border-radius: 50%;
}

/* 悬停微影 */
.ghost-stone {
  width: 65%;
  height: 65%;
  border-radius: 50%;
  opacity: 0.45;
  pointer-events: none;
}

.ghost-black {
  background: #181614;
}

.ghost-white {
  background: #ffffff;
}

/* 解开死活盖印 */
.solved-seal-wrap {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  pointer-events: none;
  animation: pop-seal 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.solved-seal {
  display: block;
  padding: 8px 16px;
  border: 3px solid #b83125;
  color: #b83125;
  background: rgba(247, 244, 237, 0.9);
  font-family: var(--display);
  font-size: 1.4rem;
  font-weight: 700;
  border-radius: 4px;
  letter-spacing: 0.12em;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
}

.board-footer {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11.5px;
  color: var(--dim);
  border-top: var(--rule-hair) solid var(--line);
  padding-top: var(--sp-2);
}

.board-footer b {
  color: var(--gold);
}

@keyframes drop-stone {
  from {
    transform: scale(1.35) translateY(-8px);
    opacity: 0.8;
  }
  to {
    transform: scale(1) translateY(0);
    opacity: 1;
  }
}

@keyframes pop-seal {
  from {
    transform: translate(-50%, -50%) scale(0.6);
    opacity: 0;
  }
  to {
    transform: translate(-50%, -50%) scale(1);
    opacity: 1;
  }
}

@media (max-width: 860px) {
  .weiqi-bench-layout {
    grid-template-columns: 1fr;
  }
  .stone-bowl {
    flex-direction: row;
    justify-content: space-around;
  }
}
</style>
