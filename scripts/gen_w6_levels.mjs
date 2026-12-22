// 產生 W6 暴風要塞的 Tiled 地圖（public/levels/w6_*.tmj，不含最終戰的 w6_final 以外全部在這裡）。
// 用法：node scripts/gen_w6_levels.mjs [--ascii]
// W6 = 前面五個世界的機制綜合 + 能力謎題：主路線上的裂牆 / 木樁 / 冰牆 / 開關要用能力才打得開，
// 打得開它的來源敵人一定放在同一個房間（打掉了就走門再進來，敵人會重新出現）。
// 敵人用精英版（L.elite：血量兩倍、走比較快、泛紫色）。路線圖見 docs/GAME_DESIGN.md §7.15。
import { captainRoom, Level, saveAll } from './levelLib.mjs'

const G = 18
const W6 = (name, w, h = 28) => new Level(name, w, h, 'fortress', 'fortress')

/** 大廳：地面頂列 g、左右兩面牆。 */
function hall(name, w, h = 28, g = G) {
  const L = W6(name, w, h)
  L.snow(0, w - 1, g)
  L.snow(0, 0, 0, g - 1)
  L.snow(w - 1, w - 1, 0, g - 1)
  return L
}

/** 室內走廊：整張填滿，只挖出 floor 列上方 height 格的通道（地面頂列 = floor）。 */
function corridor(name, w, floor = 20, height = 8, h = 26) {
  const L = W6(name, w, h).cave(0)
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

// ═════════════════════════ W6-1：要塞外牆（強風、齒輪、礦車） ═════════════════════════
//   w6_1 ─┬─（地面的門）→ w6_1_yard 軍械庫（炸彈炸裂牆；碎片 2）────┐
//         └─（高台的門）→ w6_1_wall 城牆（礦車、工地帽打木樁）──────┴→ w6_1_end（冰牆：碎片 3）
function w6_1() {
  const L = hall('w6_1', 112)
  pit(L, 30, 39, G) // 逆風的深谷：搭齒輪平台過去
  L.wind(29, 40, 8, G - 1, -1)
  L.gear(30, 32, G, 7, 0)
  L.snow(84, 98, 9, G - 1) // 高台
  L.gear(81, 83, G - 1, 0, -8)

  L.start(3, G - 1)
  L.hint(
    'fort1',
    '暴風要塞！前面學過的機關全部都在這裡，有些路要戴對能力帽才打得開。',
    6,
    14,
    G - 6,
    G - 1,
  )
  L.stars(6, G - 2, 4)
  L.elite('seal', 16, G - 1)
  L.elite('seal', 24, G - 1)
  L.stars(31, G - 4, 8)
  L.checkpoint(44, G - 1)
  L.elite('gearSoldier', 56, G - 1)
  L.elite('clockGull', 62, G - 6)
  L.stars(58, G - 3, 6)
  L.shard(1, 66, G - 7)
  L.plat(64, 68, G - 4)
  L.fish(74, G - 1)
  L.stars(86, 7, 5)
  L.link(94, 8, 'w6_1_wall')
  L.link(106, G - 1, 'w6_1_yard')
  return L
}

function w6_1_yard() {
  const L = corridor('w6_1_yard', 74)
  L.link(4, 19, 'w6_1')
  L.link(70, 19, 'w6_1_end')
  L.hint('fort2', '裂牆擋住了路。套住炸彈螃蟹、吸收牠，用炸彈帽炸開。', 16, 26, 14, 19)
  L.stars(8, 18, 5)
  L.enemy('bombCrab', 22, 19)
  L.elite('seal', 30, 19)
  L.block('cracked_wall', 38, 39, 12, 19)
  L.checkpoint(44, 19)
  L.plat(48, 53, 17)
  L.plat(55, 60, 14)
  L.clear(54, 61, 10, 11) // 平台上面挖高，站得下
  L.shard(2, 58, 13)
  L.stars(48, 16, 5)
  L.elite('gearSoldier', 52, 19)
  L.fish(64, 19)
  return L
}

function w6_1_wall() {
  const L = hall('w6_1_wall', 80)
  pit(L, 16, 33, G)
  L.cart(16, 33, G + 1) // 礦車過深谷
  L.snow(52, 66, 0, 9) // 城門樓：只剩下面一條通道
  L.link(4, G - 1, 'w6_1')
  L.link(74, G - 1, 'w6_1_end')
  L.stars(19, G - 4, 12)
  L.elite('clockGull', 24, G - 7)
  L.checkpoint(37, G - 1)
  L.hint('fort3', '木樁要用工地帽的大鐵鎚打。海狸工頭就在這附近。', 38, 46, G - 6, G - 1)
  L.enemy('beaverForeman', 44, G - 1)
  L.block('stake', 58, 59, 10, G - 1)
  L.stars(61, G - 2, 5)
  L.fish(70, G - 1)
  return L
}

function w6_1_end() {
  const L = endRoom('w6_1_end', 100, 'w6_1_yard', 'w6_1_wall')
  L.fish(9, 8)
  L.stars(19, 10, 5)
  L.enemy('fireChick', 28, G - 1)
  L.hint('fort4', '冰牆後面藏著警徽碎片！火苗雞可以給你火焰帽。', 30, 38, G - 6, G - 1)
  L.snow(42, 53, G - 5, G - 1)
  L.clear(42, 51, G - 4, G - 1)
  L.iceWall(42, 43, G - 4, G - 1)
  L.shard(3, 48, G - 2)
  L.stars(46, G - 7, 8)
  L.checkpoint(58, G - 1)
  pit(L, 64, 75, G)
  L.gear(64, 66, G, 9, 0)
  L.stars(65, G - 3, 10)
  L.elite('gearSoldier', 84, G - 1)
  L.checkpoint(80, G - 1)
  L.goal(94, G - 1)
  return L
}

// ═════════════════════════ W6-2：要塞水道（水流、潮汐、藤蔓、黑暗） ═════════════════════════
//   w6_2 ─┬─（地面的門）→ w6_2_sewer 黑暗水道（雷電開閘門；碎片 2）──┐
//         └─（藤蔓上的門）→ w6_2_tower 水塔（神槍手射標靶）─────────┴→ w6_2_engine 潮汐機房 → w6_2_end（木樁：碎片 3）
function w6_2() {
  const L = hall('w6_2', 104)
  L.clear(26, 45, G, G + 5)
  L.pool(26, 45, G, G + 5) // 水道：逆流游過去
  L.current(28, 43, G + 1, G + 5, 'left')
  // 藤蔓高台
  L.plat(70, 71, 9)
  L.snow(72, 84, 9)
  L.vine(70, 9, G - 1)

  L.start(3, G - 1)
  L.stars(6, G - 2, 4)
  L.elite('spikyUrchin', 18, G - 1)
  L.stars(28, G - 2, 12)
  L.checkpoint(50, G - 1)
  L.elite('whirlBat', 58, G - 5)
  L.shard(1, 36, G + 4)
  L.elite('spikyCaterpillar', 62, G - 1)
  L.stars(73, 7, 5)
  L.link(80, 8, 'w6_2_tower')
  L.fish(90, G - 1)
  L.link(98, G - 1, 'w6_2_sewer')
  return L
}

function w6_2_sewer() {
  const L = corridor('w6_2_sewer', 76, 20, 8, 28)
  L.dark = 60
  L.clear(20, 35, 20, 24)
  L.pool(20, 35, 20, 24)
  L.current(22, 33, 21, 24, 'right')
  L.link(4, 19, 'w6_2')
  L.link(72, 19, 'w6_2_engine')
  L.lantern(10, 16)
  L.lantern(38, 16)
  L.lantern(62, 16)
  L.stars(8, 18, 5)
  L.shard(2, 28, 23)
  L.checkpoint(40, 19)
  L.hint('fort5', '電力開關！套住電電鰻戴上雷電帽，靠近開關放電。', 42, 50, 14, 19)
  L.enemy('electricEel', 48, 19)
  L.power('sewer', 'zap', 54, 19)
  L.block('gate', 58, 59, 12, 19, { id: 'sewer' })
  L.elite('seal', 66, 19)
  return L
}

function w6_2_tower() {
  const L = hall('w6_2_tower', 40, 50, 46)
  // 三段藤蔓往上爬：每段頂端一格單向平台接實心台
  L.vine(8, 36, 45)
  L.plat(8, 8, 36)
  L.snow(9, 30, 36, 37)
  L.vine(31, 26, 35)
  L.plat(31, 31, 26)
  L.snow(10, 30, 26, 27)
  L.vine(9, 16, 25)
  L.plat(9, 9, 16)
  L.snow(10, 38, 16, 17)
  L.snow(10, 38, 0, 8) // 上層的天花板：閘門才塞得滿
  L.link(4, 45, 'w6_2')
  L.link(35, 15, 'w6_2_engine')
  L.stars(12, 34, 6)
  L.elite('clockGull', 20, 31)
  L.checkpoint(26, 35)
  L.stars(18, 24, 6)
  L.checkpoint(14, 25)
  L.hint('fort6', '標靶要用軟木塞打。仙人掌槍手能給你神槍手帽。', 13, 18, 11, 15)
  L.enemy('cactusGunner', 18, 15)
  L.power('tower', 'cork', 24, 15)
  L.block('gate', 28, 29, 9, 15, { id: 'tower' })
  L.fish(32, 15)
  return L
}

function w6_2_engine() {
  const L = hall('w6_2_engine', 84)
  for (const [c1, c2, phase] of [
    [18, 29, 0],
    [40, 51, 4],
  ]) {
    L.clear(c1, c2, G, G + 5)
    L.tide(c1, c2, G, G + 5, 6, phase)
  }
  L.link(4, G - 1, 'w6_2_sewer')
  L.link(12, G - 1, 'w6_2_tower')
  L.link(78, G - 1, 'w6_2_end')
  L.stars(20, G - 3, 8)
  L.checkpoint(34, G - 1)
  L.elite('electricEel', 45, G + 4)
  L.stars(42, G - 3, 8)
  L.elite('gearSoldier', 60, G - 1)
  L.elite('fireChick', 68, G - 1)
  L.fish(72, G - 1)
  return L
}

function w6_2_end() {
  const L = hall('w6_2_end', 88)
  L.link(4, G - 1, 'w6_2_engine')
  L.elite('umbrellaJelly', 16, G - 5)
  L.stars(12, G - 2, 6)
  L.enemy('beaverForeman', 24, G - 1)
  // 木樁小屋：碎片 3
  L.snow(32, 43, G - 5, G - 1)
  L.clear(32, 41, G - 4, G - 1)
  L.block('stake', 32, 33, G - 4, G - 1)
  L.shard(3, 38, G - 2)
  L.stars(36, G - 7, 8)
  L.checkpoint(50, G - 1)
  pit(L, 56, 67, G)
  L.gear(56, 58, G, 9, 0)
  L.stars(57, G - 3, 10)
  L.checkpoint(72, G - 1)
  L.goal(82, G - 1)
  return L
}

// ═════════════════════════ W6-3：暴風塔（時間閘門、齒輪、勾環、小頭目） ═════════════════════════
//   w6_3 ─┬─（地面的門）→ w6_3_hold 貨艙（炸裂牆）→ w6_3_boss 齒輪隊長 ──┐
//         └─（高台的門）→ w6_3_spire 雷雲尖塔（雷電開閘門；碎片 2）──────┴→ w6_3_end（冰牆：碎片 3）
function w6_3() {
  const L = hall('w6_3', 116)
  L.snow(26, 45, 0, 13) // 時間閘門通道
  pit(L, 56, 69, G) // 勾環深谷
  L.ring(60, G - 5)
  L.ring(66, G - 5)
  L.snow(92, 106, 9, G - 1)
  L.gear(89, 91, G - 1, 0, -8)

  L.start(3, G - 1)
  L.timeSwitch('storm', 14, G - 1, 8)
  L.timeGate('storm', 28, 29, 14, G - 1)
  L.timeSwitch('storm', 48, G - 1, 8)
  L.stars(6, G - 2, 4)
  L.elite('seal', 20, G - 1)
  L.stars(31, G - 2, 12)
  L.checkpoint(51, G - 1)
  L.stars(59, G - 3, 9)
  L.shard(1, 63, G - 3)
  L.checkpoint(73, G - 1)
  L.elite('gearSoldier', 80, G - 1)
  L.stars(94, 7, 5)
  L.link(101, 8, 'w6_3_spire')
  L.link(111, G - 1, 'w6_3_hold')
  return L
}

function w6_3_hold() {
  const L = corridor('w6_3_hold', 70)
  L.link(4, 19, 'w6_3')
  L.link(66, 19, 'w6_3_boss')
  L.stars(8, 18, 5)
  L.enemy('bombCrab', 18, 19)
  L.elite('beaverForeman', 26, 19)
  L.block('cracked_wall', 34, 35, 12, 19)
  L.checkpoint(40, 19)
  L.elite('gearSoldier', 48, 19)
  L.elite('fireChick', 54, 19)
  L.fish(58, 19)
  L.stars(44, 16, 8)
  return L
}

function w6_3_spire() {
  const L = hall('w6_3_spire', 36, 56, 52)
  L.gear(29, 31, 51, 0, -12)
  L.snow(8, 28, 39, 40)
  L.gear(5, 7, 39, 0, -12)
  L.snow(8, 28, 27, 28)
  L.gear(29, 31, 27, 0, -11)
  L.snow(1, 28, 16, 17)
  L.snow(1, 28, 0, 8)

  L.link(4, 51, 'w6_3')
  L.link(4, 15, 'w6_3_end')
  L.stars(10, 50, 6)
  L.elite('whirlBat', 18, 46)
  L.checkpoint(20, 38)
  L.shard(2, 12, 37)
  L.stars(14, 36, 6)
  L.elite('clockGull', 18, 33)
  L.checkpoint(16, 26)
  L.elite('gearSoldier', 14, 26)
  L.enemy('electricEel', 22, 15)
  L.power('spire', 'zap', 16, 15)
  L.block('gate', 10, 11, 9, 15, { id: 'spire' })
  L.fish(7, 15)
  return L
}

function w6_3_end() {
  const L = endRoom('w6_3_end', 104, 'w6_3_boss', 'w6_3_spire')
  L.fish(9, 8)
  L.stars(19, 10, 5)
  L.enemy('fireChick', 28, G - 1)
  L.snow(42, 53, G - 5, G - 1)
  L.clear(42, 51, G - 4, G - 1)
  L.iceWall(42, 43, G - 4, G - 1)
  L.shard(3, 48, G - 2)
  L.stars(46, G - 7, 8)
  L.checkpoint(60, G - 1)
  L.elite('gearSoldier', 70, G - 1)
  L.elite('cactusGunner', 80, G - 1)
  L.fish(88, G - 1)
  L.goal(98, G - 1)
  return L
}

// ═════════════════════════ W6-BOSS：海象男爵 ═════════════════════════
function w6_boss() {
  const L = W6('w6_boss', 40, 24)
  L.snow(0, 39, 20)
  L.snow(0, 0, 0, 19)
  L.snow(39, 39, 0, 19)
  L.plat(5, 10, 17)
  L.plat(29, 34, 17)
  L.start(4, 19)
  L.boss('baronTusk', 30, 19)
  L.fish(18, 19)
  L.fish(22, 19)
  return L
}

// ═════════════════════════ 最終戰第一階段：暗霧星靈（打倒男爵後由劇情接過來） ═════════════════════════
function w6_final() {
  const L = W6('w6_final', 40, 24)
  L.snow(0, 39, 20)
  L.snow(0, 0, 0, 19)
  L.snow(39, 39, 0, 19)
  L.plat(4, 10, 16)
  L.plat(29, 35, 16)
  L.plat(16, 23, 13)
  L.start(4, 19)
  L.boss('mistSpirit', 28, 19)
  L.enemy('cactusGunner', 34, 19) // 給一個遠程能力的來源
  L.fish(18, 12)
  L.fish(21, 12)
  return L
}

saveAll([
  w6_1,
  w6_1_yard,
  w6_1_wall,
  w6_1_end,
  w6_2,
  w6_2_sewer,
  w6_2_tower,
  w6_2_engine,
  w6_2_end,
  w6_3,
  w6_3_hold,
  () => captainRoom(W6('w6_3_boss', 40, 24), 'clockCaptain', 'w6_3_hold', 'w6_3_end'),
  w6_3_spire,
  w6_3_end,
  w6_boss,
  w6_final,
])
