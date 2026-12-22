// 產生 W7 暗面星（隱藏世界）的 Tiled 地圖（public/levels/w7_*.tmj）。
// 用法：node scripts/gen_w7_levels.mjs [--ascii]
// 新機制：反轉區 L.mirror（←→ 對調）、限時房間 L.time（秒）；敵人用暗影版 L.shadow。
// 限時房間不放檢查點：時間到或倒下都回到入口重新計時。路線圖見 docs/GAME_DESIGN.md §7.18。
import { Level, saveAll } from './levelLib.mjs'

const G = 18
const W7 = (name, w, h = 28) => new Level(name, w, h, 'shadow', 'shadow')

/** 大廳：地面頂列 g、左右兩面牆。 */
function hall(name, w, h = 28, g = G) {
  const L = W7(name, w, h)
  L.snow(0, w - 1, g)
  L.snow(0, 0, 0, g - 1)
  L.snow(w - 1, w - 1, 0, g - 1)
  return L
}

/** 室內走廊：整張填滿，只挖出 floor 列上方 height 格的通道（地面頂列 = floor）。 */
function corridor(name, w, floor = 20, height = 8, h = 26) {
  const L = W7(name, w, h).cave(0)
  L.clear(2, w - 3, floor - height, floor - 1)
  return L
}

/** 深淵：[c1,c2] 欄從 row 往下全部挖空。 */
const pit = (L, c1, c2, row) => L.clear(c1, c2, row, L.h - 1)

/** 終點房的共同格式：左上高台（高台的門）+ 地面（地面的門）。 */
function endRoom(name, w, back, high) {
  const L = hall(name, w)
  L.snow(0, 12, 9, 10)
  L.plat(18, 22, 12)
  L.link(4, G - 1, back)
  L.link(4, 8, high)
  return L
}

// ═════════════════════════ W7-1：鏡面荒原（反轉區） ═════════════════════════
//   w7_1 ─┬─（地面的門）→ w7_1_cave 鏡之洞（矮牆與垂岩）─────┐
//         └─（高台的門）→ w7_1_ridge 浮島稜線（碎片 2）──────┴→ w7_1_end（冰牆：碎片 3）
function w7_1() {
  const L = hall('w7_1', 112)
  // 反轉區裡的高牆：要先往右、再往左、再往右爬，一定得換方向
  L.mirror(22, 42, 2, G - 1)
  L.snow(35, 37, 8, G - 1)
  L.plat(28, 33, 14)
  L.plat(23, 27, 11)
  pit(L, 72, 78, G)
  L.snow(88, 101, 9, G - 1)
  L.gear(85, 87, G - 1, 0, -8)

  L.start(3, G - 1)
  L.hint('dark1', '暗面星……連影子都有自己的主意。', 5, 11, G - 6, G - 1)
  L.hint(
    'dark2',
    '紫色區域裡左右會對調！按住的方向不會變，放開再按一次就反過來了。',
    13,
    27,
    G - 6,
    G - 1,
  )
  L.stars(6, G - 2, 4)
  L.stars(29, 12, 4)
  L.shard(1, 24, 6)
  L.arc(31, 7, 5, 5)
  L.checkpoint(47, G - 1)
  L.shadow('seal', 55, G - 1)
  L.stars(58, G - 3, 5)
  L.shadow('whirlBat', 66, G - 5)
  L.arc(71, G - 3, 9, G - 6)
  L.checkpoint(82, G - 1)
  L.stars(90, 7, 5)
  L.link(97, 8, 'w7_1_ridge')
  L.link(106, G - 1, 'w7_1_cave')
  return L
}

function w7_1_cave() {
  const L = corridor('w7_1_cave', 80)
  L.link(4, 19, 'w7_1')
  L.link(75, 19, 'w7_1_end')
  L.mirror(14, 34, 12, 19)
  L.snow(20, 21, 16, 19) // 矮牆：跳過去
  L.snow(27, 28, 12, 16) // 垂岩：從下面鑽過去
  L.mirror(46, 66, 12, 19)
  L.snow(51, 52, 15, 19)
  L.plat(55, 58, 16)
  L.snow(61, 62, 12, 16)
  L.stars(8, 18, 4)
  L.shadow('seal', 24, 19)
  L.stars(29, 18, 4)
  L.checkpoint(40, 19)
  L.fish(43, 19)
  L.shadow('gearSoldier', 57, 19)
  L.stars(55, 14, 4)
  L.shadow('seal', 69, 19)
  return L
}

function w7_1_ridge() {
  const L = hall('w7_1_ridge', 86)
  pit(L, 13, 70, G)
  // 浮島：先往上再往下，中間三座在反轉區裡
  L.snow(17, 23, 16, 17)
  L.snow(29, 35, 14, 15)
  L.snow(41, 47, 12, 13)
  L.snow(53, 59, 14, 15)
  L.snow(64, 68, 16, 17)
  L.mirror(27, 49, 2, 17)
  L.link(4, G - 1, 'w7_1')
  L.link(80, G - 1, 'w7_1_end')
  L.stars(18, 14, 5)
  L.checkpoint(20, 15)
  L.shadow('seal', 33, 13)
  L.stars(30, 11, 5)
  L.shard(2, 44, 7)
  L.stars(42, 10, 5)
  L.checkpoint(56, 13)
  L.shadow('clockGull', 61, 10)
  L.fish(66, 15)
  L.stars(72, G - 2, 5)
  return L
}

function w7_1_end() {
  const L = endRoom('w7_1_end', 104, 'w7_1_cave', 'w7_1_ridge')
  L.fish(9, 8)
  L.stars(19, 10, 4)
  L.enemy('fireChick', 28, G - 1)
  // 冰牆小屋：碎片 3
  L.snow(42, 53, G - 4, G - 1)
  L.clear(42, 51, G - 3, G - 1)
  L.iceWall(42, 43, G - 3, G - 1)
  L.shard(3, 48, G - 2)
  L.stars(46, G - 6, 6)
  L.checkpoint(58, G - 1)
  // 反轉區裡等齒輪平台
  L.mirror(62, 84, 4, G - 1)
  pit(L, 66, 78, G)
  L.gear(66, 68, G, 10, 0)
  L.stars(68, G - 3, 9)
  L.shadow('gearSoldier', 88, G - 1)
  L.goal(97, G - 1)
  return L
}

const LEVELS = [w7_1, w7_1_cave, w7_1_ridge, w7_1_end]

saveAll(LEVELS)
