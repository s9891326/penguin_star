// 產生 W7 暗面星（隱藏世界）的 Tiled 地圖（public/levels/w7_*.tmj）。
// 用法：node scripts/gen_w7_levels.mjs [--ascii]
// 新機制：反轉區 L.mirror（←→ 對調）、限時房間 L.time（秒）；敵人用暗影版 L.shadow。
// 限時房間不放檢查點：時間到或倒下都回到入口重新計時。路線圖見 docs/GAME_DESIGN.md §7.18。
import { captainRoom, Level, saveAll } from './levelLib.mjs'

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

// ═════════════════════════ W7-2：倒數迴廊（限時房間、黑暗） ═════════════════════════
//   w7_2 ─┬─（地面的門）→ w7_2_run 限時長廊 ─────────┐
//         └─（藤蔓上的門）→ w7_2_dark 無光洞（碎片 2）─┴→ w7_2_climb 限時高塔 → w7_2_end（木樁：碎片 3）
function w7_2() {
  const L = hall('w7_2', 104)
  pit(L, 28, 41, G) // 勾環深谷
  L.ring(32, G - 5)
  L.ring(38, G - 5)
  // 藤蔓高台
  L.plat(66, 67, 9)
  L.snow(68, 82, 9)
  L.vine(66, 9, G - 1)

  L.start(3, G - 1)
  L.stars(6, G - 2, 4)
  L.shadow('seal', 18, G - 1)
  L.checkpoint(24, G - 1)
  L.stars(31, G - 3, 9)
  L.shard(1, 35, G - 9)
  L.checkpoint(46, G - 1)
  L.shadow('gearSoldier', 54, G - 1)
  L.shadow('whirlBat', 60, G - 6)
  L.stars(70, 7, 5)
  L.link(78, 8, 'w7_2_dark')
  L.hint(
    'dark3',
    '門後是限時房間：進門就開始倒數，時間到會少一條命、回到入口。',
    86,
    97,
    G - 6,
    G - 1,
  )
  L.fish(88, G - 1)
  L.link(97, G - 1, 'w7_2_run')
  return L
}

function w7_2_run() {
  const L = corridor('w7_2_run', 100)
  L.time = 28
  L.link(4, 19, 'w7_2')
  L.link(95, 19, 'w7_2_climb')
  L.stars(9, 18, 5)
  L.snow(18, 19, 16, 19)
  L.shadow('seal', 25, 19)
  L.snow(31, 32, 12, 16)
  L.clear(38, 44, 20, 25) // 地上的洞
  L.arc(37, 17, 9, 14)
  L.timeSwitch('run', 50, 19, 8)
  L.stars(53, 18, 5)
  L.snow(60, 61, 16, 19)
  L.timeGate('run', 68, 69, 12, 19)
  L.shadow('gearSoldier', 77, 19)
  L.snow(84, 85, 12, 16)
  L.fish(88, 19)
  return L
}

function w7_2_dark() {
  const L = corridor('w7_2_dark', 82, 20, 9, 28)
  L.dark = 75
  L.clear(28, 36, 20, 23) // 坑裡藏著碎片 2
  L.snow(48, 49, 15, 19)
  L.plat(43, 46, 17)
  L.link(4, 19, 'w7_2')
  L.link(77, 19, 'w7_2_climb')
  L.lantern(10, 16)
  L.lantern(26, 16)
  L.lantern(42, 14)
  L.lantern(58, 16)
  L.lantern(72, 16)
  L.stars(8, 18, 4)
  L.shadow('spikyCaterpillar', 18, 19)
  L.shard(2, 34, 23)
  L.checkpoint(40, 19)
  L.shadow('whirlBat', 54, 15)
  L.stars(60, 18, 5)
  L.shadow('seal', 66, 19)
  L.fish(70, 19)
  return L
}

function w7_2_climb() {
  const L = hall('w7_2_climb', 40, 52, 48)
  L.time = 30
  L.snow(1, 15, 15, 16)
  // 左右來回往上爬
  L.plat(20, 25, 44)
  L.plat(28, 34, 40)
  L.plat(19, 25, 36)
  L.plat(8, 15, 32)
  L.plat(18, 24, 28)
  L.plat(28, 34, 24)
  L.plat(18, 24, 20)
  L.link(4, 47, 'w7_2_run')
  L.link(11, 47, 'w7_2_dark')
  L.link(4, 14, 'w7_2_end')
  L.stars(21, 42, 4)
  L.stars(29, 38, 5)
  L.shadow('clockGull', 24, 33)
  L.stars(9, 30, 5)
  L.fish(12, 31)
  L.shadow('clockGull', 26, 25)
  L.stars(29, 22, 5)
  L.stars(19, 18, 5)
  return L
}

function w7_2_end() {
  const L = hall('w7_2_end', 92)
  L.link(4, G - 1, 'w7_2_climb')
  L.stars(9, G - 2, 5)
  L.enemy('beaverForeman', 20, G - 1)
  // 木樁小屋：碎片 3
  L.snow(30, 41, G - 4, G - 1)
  L.clear(30, 39, G - 3, G - 1)
  L.block('stake', 30, 31, G - 3, G - 1)
  L.shard(3, 36, G - 2)
  L.stars(33, G - 6, 6)
  L.checkpoint(47, G - 1)
  L.mirror(51, 73, 4, G - 1)
  pit(L, 55, 67, G)
  L.snow(60, 62, 15, 16)
  L.arc(54, G - 3, 15, G - 7)
  L.shadow('gearSoldier', 78, G - 1)
  L.goal(86, G - 1)
  return L
}

// ═════════════════════════ W7-3：影之塔（反轉 + 限時 + 黑暗、暗影小頭目） ═════════════════════════
//   w7_3 ─┬─（地面的門）→ w7_3_maze 反轉暗洞 → w7_3_boss 暗影隊長 ─┐
//         └─（高台的門）→ w7_3_spire 限時反轉塔（碎片 2）─────────┴→ w7_3_end（裂牆：碎片 3）
function w7_3() {
  const L = hall('w7_3', 116)
  pit(L, 20, 34, G)
  L.snow(25, 29, 15, 16) // 深谷中央的浮島
  L.mirror(17, 37, 2, G - 1)
  pit(L, 56, 66, G)
  L.gear(56, 58, G, 8, 0)
  L.snow(92, 105, 9, G - 1)
  L.gear(89, 91, G - 1, 0, -8)

  L.start(3, G - 1)
  L.stars(6, G - 2, 4)
  L.shadow('seal', 13, G - 1)
  L.stars(25, 12, 5)
  L.shard(1, 27, 9)
  L.checkpoint(41, G - 1)
  L.shadow('cactusGunner', 50, G - 1)
  L.stars(57, G - 3, 9)
  L.checkpoint(70, G - 1)
  L.shadow('gearSoldier', 78, G - 1)
  L.stars(94, 7, 5)
  L.link(101, 8, 'w7_3_spire')
  L.link(110, G - 1, 'w7_3_maze')
  return L
}

function w7_3_maze() {
  const L = corridor('w7_3_maze', 88, 20, 10, 28)
  L.dark = 60
  L.link(4, 19, 'w7_3')
  L.link(83, 19, 'w7_3_boss')
  L.mirror(12, 36, 10, 19)
  // 折返的隔板：先爬左邊、再回頭往右
  L.snow(28, 29, 13, 19)
  L.plat(23, 27, 17)
  L.plat(17, 21, 14)
  L.mirror(50, 74, 10, 19)
  L.snow(56, 57, 15, 19)
  L.snow(64, 65, 10, 16)
  L.lantern(9, 16)
  L.lantern(24, 13)
  L.lantern(43, 16)
  L.lantern(60, 14)
  L.lantern(78, 16)
  L.stars(17, 12, 4)
  L.shadow('spikyCaterpillar', 33, 19)
  L.checkpoint(43, 19)
  L.fish(46, 19)
  L.shadow('seal', 61, 19)
  L.stars(67, 18, 5)
  L.shadow('whirlBat', 72, 14)
  return L
}

function w7_3_spire() {
  const L = hall('w7_3_spire', 40, 56, 52)
  L.time = 35
  L.snow(1, 14, 15, 16)
  L.mirror(1, 38, 22, 42) // 中段左右對調
  L.plat(12, 18, 48)
  L.plat(22, 28, 44)
  L.plat(30, 36, 40)
  L.plat(20, 26, 36)
  L.plat(9, 15, 32)
  L.plat(20, 26, 28)
  L.plat(30, 36, 24)
  L.plat(18, 26, 20)
  L.link(4, 51, 'w7_3')
  L.link(4, 14, 'w7_3_end')
  L.stars(13, 46, 5)
  L.stars(31, 38, 5)
  L.shadow('clockGull', 24, 33)
  L.shard(2, 5, 30)
  L.fish(12, 31)
  L.shadow('whirlBat', 30, 27)
  L.stars(31, 22, 5)
  L.stars(19, 18, 6)
  return L
}

function w7_3_end() {
  const L = endRoom('w7_3_end', 112, 'w7_3_boss', 'w7_3_spire')
  L.fish(9, 8)
  L.stars(19, 10, 4)
  L.enemy('bombCrab', 28, G - 1)
  // 裂牆小屋：碎片 3
  L.snow(42, 53, G - 4, G - 1)
  L.clear(42, 51, G - 3, G - 1)
  L.block('cracked_wall', 42, 43, G - 3, G - 1)
  L.shard(3, 48, G - 2)
  L.stars(46, G - 6, 6)
  L.checkpoint(58, G - 1)
  // 最後的反轉區：浮島接力
  L.mirror(62, 92, 2, G - 1)
  pit(L, 66, 88, G)
  L.snow(70, 73, 16, 17)
  L.snow(77, 80, 13, 14)
  L.snow(84, 86, 16, 17)
  L.stars(70, 14, 4)
  L.stars(77, 11, 4)
  L.shadow('gearSoldier', 97, G - 1)
  L.goal(105, G - 1)
  return L
}

// ═════════════════════════ W7-BOSS：暗影藍企鵝（鏡像戰，場地左右對稱） ═════════════════════════
function w7_boss() {
  const L = W7('w7_boss', 40, 24)
  L.snow(0, 39, 20)
  L.snow(0, 0, 0, 19)
  L.snow(39, 39, 0, 19)
  L.plat(6, 11, 16)
  L.plat(28, 33, 16)
  L.plat(17, 22, 13)
  L.start(4, 19)
  L.boss('shadowPenguin', 35, 19)
  L.fish(19, 12)
  L.fish(20, 12)
  return L
}

saveAll([
  w7_1,
  w7_1_cave,
  w7_1_ridge,
  w7_1_end,
  w7_2,
  w7_2_run,
  w7_2_dark,
  w7_2_climb,
  w7_2_end,
  w7_3,
  w7_3_maze,
  () => captainRoom(W7('w7_3_boss', 40, 24), 'shadowCaptain', 'w7_3_maze', 'w7_3_end'),
  w7_3_spire,
  w7_3_end,
  w7_boss,
])
