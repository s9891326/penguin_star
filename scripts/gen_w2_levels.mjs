// 產生 W2 仙人掌峽谷的 Tiled 地圖（public/levels/w2_*.tmj）。
// 用法：node scripts/gen_w2_levels.mjs [--ascii]
// 地圖以「格」（16px）描述，輸出標準 .tmj；圖塊集用 desert（順序與 snow 相同，沙地 = ground 圖層）。
// 規範見 docs/LEVEL_GUIDE.md；W2 新機制：礦車（minecart）與套索盪勾環（grapple_ring）。
// 每一關 = 好幾張地圖用門接起來（路線圖見 docs/GAME_DESIGN.md §7.11）。
import { captainRoom, Level, saveAll } from './levelLib.mjs'

const H = 24
const G = 18 // 一般地面頂列
const W2 = (name, w, h = H) => new Level(name, w, h, 'desert', 'desert')
const cave = (name, w, h, dark = 0) => W2(name, w, h).cave(dark)
const captain = (name, back, onward) => captainRoom(W2(name, 40), 'cactusCaptain', back, onward)

/** 一段礦車：地面在 leftEnd 結束、rightStart 重新開始，軌道鋪在中間的深谷（車面和地面同高）。 */
function cartPit(L, leftEnd, rightStart, ground = G) {
  L.cart(leftEnd + 1, rightStart - 1, ground + 1)
}

/** 洞穴裡的礦車坑：4 格深，掉下去跳得回來。 */
function mineCart(L, col1, col2, ground) {
  L.clear(col1, col2, ground, ground + 3)
  L.cart(col1, col2, ground + 1)
}

const lanterns = (L, spots) => spots.forEach(([c, r]) => L.lantern(c, r))

// ═════════════════════════ W2-1：礦車、套索盪勾環 ═════════════════════════
//   w2_1 ─┬─（地面的門）→ w2_1_mine  三層礦坑（裂牆後：碎片 3）─┬→ w2_1_end 終點
//         └─（高台的門）→ w2_1_ridge 勾環峽谷（碎片 2）─────────┘
//                           └ 掉到谷底 → 走門繞回 w2_1
function w2_1() {
  const L = W2('w2_1', 118)
  L.snow(0, 37, G)
  cartPit(L, 37, 64)
  L.snow(64, 117, G)
  // 岔路：地面的門 / 平台往上的門；右邊是頂到天的岩壁
  L.plat(82, 86, 15)
  L.plat(89, 93, 12)
  L.plat(96, 104, 9)
  L.snow(112, 117, 0, G - 1)

  L.start(3, G - 1)
  L.hint(
    'cactus',
    '仙人掌槍手會射軟木塞！套住牠、按 {down} 吸收，就是神槍手帽。',
    14,
    22,
    G - 5,
    G - 1,
  )
  L.hint('cart', '前面是深谷！站上礦車，它會自己沿軌道出發。', 31, 37, G - 5, G - 1)
  L.hint('w2fork', '上面的門通往勾環峽谷，下面的門通往礦坑。要走哪一條？', 80, 94, G - 5, G - 1)

  L.stars(8, G - 2, 4)
  L.enemy('cactusGunner', 24, G - 1)
  L.stars(27, G - 3, 3)
  L.fish(32, G - 1)
  L.arc(42, G - 1, 6, G - 5)
  L.shard(1, 52, G - 3)
  L.stars(56, G - 2, 5)
  L.checkpoint(66, G - 1)
  L.start(70, G - 1, 'fall') // 從峽谷底繞回來（單向）
  L.enemy('bombCrab', 77, G - 1)
  L.stars(82, 13, 4)
  L.stars(89, 10, 4)
  L.link(101, 8, 'w2_1_ridge')
  L.link(107, G - 1, 'w2_1_mine')
  return L
}

function w2_1_mine() {
  const L = cave('w2_1_mine', 70, 44, 30)
  // 之字形往下：A（往右坐礦車）→ B（往左走）→ C（往右坐礦車）
  L.clear(2, 60, 4, 10)
  mineCart(L, 18, 42, 11)
  L.clear(54, 60, 11, 17)
  L.clear(2, 60, 18, 23)
  L.clear(2, 8, 24, 29)
  L.clear(2, 52, 30, 36)
  mineCart(L, 14, 36, 37)
  // 豎井的落腳平台：往回走也爬得上去
  L.plat(57, 60, 20)
  L.plat(54, 56, 16)
  L.plat(2, 4, 33)
  L.plat(6, 8, 29)
  // B 層的高低差
  L.snow(24, 27, 23, 23)
  L.snow(38, 42, 22, 23)
  // 裂牆後面的寶庫：碎片 3
  L.clear(53, 64, 33, 36)
  L.block('cracked_wall', 53, 53, 33, 36)

  L.link(4, 10, 'w2_1')
  L.link(49, 36, 'w2_1_end')
  L.hint(
    'bomb',
    '有裂縫的牆！套住炸彈螃蟹、按 {down} 吸收，用 {action} 丟炸彈把牆炸開。',
    37,
    47,
    31,
    36,
  )
  lanterns(L, [
    [9, 8],
    [30, 6],
    [48, 8],
    [57, 14],
    [40, 19],
    [12, 21],
    [5, 27],
    [24, 32],
    [44, 34],
  ])
  L.enemy('bombCrab', 48, 10)
  L.enemy('cactusGunner', 32, 23)
  L.enemy('bombCrab', 18, 23)
  L.enemy('bombCrab', 42, 36)
  L.arc(22, 9, 6, 6)
  L.stars(32, 8, 6)
  L.stars(44, 21, 6)
  L.stars(14, 22, 5)
  L.arc(18, 35, 6, 32)
  L.fish(12, 23)
  L.shard(3, 60, 35)
  L.stars(55, 35, 4)
  return L
}

function w2_1_ridge() {
  const L = W2('w2_1_ridge', 84, 34)
  L.snow(0, 83, 30) // 掉下來也有谷底，從門繞回岔路
  L.snow(0, 11, 16, 18)
  // 勾環三段：左崖 → 中間岩台 → 右崖
  for (const c of [15, 21, 27, 33]) L.ring(c, 9)
  L.snow(37, 46, 17, 19)
  L.ring(50, 10)
  L.ring(56, 10)
  L.ring(62, 9)
  L.snow(66, 83, 15, 17)

  L.link(4, 15, 'w2_1')
  L.link(78, 14, 'w2_1_end')
  L.door(42, 29, 'w2_1', 'fall', 'to_w2_1_fall', '回頭路')
  L.hint(
    'ring',
    '勾環！靠近按 {action} 把套索甩上去（不能戴能力帽），← → 推擺，{jump} 鬆手飛出去。',
    3,
    11,
    10,
    15,
  )
  L.checkpoint(39, 16)
  L.stars(17, 7, 3, 2)
  L.stars(28, 7, 3, 2)
  L.shard(2, 59, 5)
  L.stars(51, 8, 3, 2)
  L.enemy('vulture', 42, 9)
  L.fish(69, 14)
  L.stars(71, 13, 4)
  L.stars(12, 29, 5)
  L.enemy('bombCrab', 60, 29)
  L.fish(74, 29)
  return L
}

function w2_1_end() {
  const L = W2('w2_1_end', 84)
  L.snow(0, 29, G)
  L.snow(0, 12, 9, 10) // 峽谷出來的高台
  L.plat(18, 22, 12)
  cartPit(L, 29, 52)
  L.snow(52, 83, G)
  L.link(4, 8, 'w2_1_ridge')
  L.link(4, G - 1, 'w2_1_mine')
  L.fish(9, 8)
  L.stars(18, 10, 5)
  L.enemy('cactusGunner', 22, G - 1)
  L.checkpoint(27, G - 1)
  L.arc(34, G - 1, 6, G - 5)
  L.stars(43, G - 3, 5)
  L.checkpoint(54, G - 1)
  L.enemy('vulture', 62, G - 7)
  L.enemy('bombCrab', 68, G - 1)
  L.stars(60, G - 3, 8)
  L.goal(78, G - 1)
  return L
}

// ═════════════════════════ W2-2：往上爬的勾環、標靶開關、小頭目 ═════════════════════════
//   w2_2 ─┬─（高台的門）→ w2_2_cliff  勾環崖壁（碎片 2）─┐
//         └─（地面的門）→ w2_2_tunnel 地下軌道 ──────────┴→ w2_2_camp 營地
//   營地 ─┬→ 射標靶開閘門（碎片 3）──→ w2_2_end 地面
//         └→ w2_2_boss 仙人掌隊長 ──→ w2_2_end 高台
function w2_2() {
  const L = W2('w2_2', 118)
  L.snow(0, 20, G)
  cartPit(L, 20, 46)
  L.snow(46, 117, G)
  L.plat(72, 76, 15)
  L.plat(79, 83, 12)
  L.plat(86, 94, 9)
  L.snow(110, 117, 0, G - 1)

  L.start(3, G - 1)
  L.hint('vulture', '禿鷹會俯衝！看牠飛過來時往旁邊閃，或套住牠。', 8, 18, G - 5, G - 1)
  L.stars(7, G - 2, 4)
  L.enemy('vulture', 16, G - 7)
  L.arc(24, G - 1, 6, G - 5)
  L.shard(1, 35, G - 5)
  L.stars(38, G - 3, 5)
  L.checkpoint(48, G - 1)
  L.enemy('cactusGunner', 58, G - 1)
  L.stars(54, G - 4, 6)
  L.fish(64, G - 1)
  L.enemy('vulture', 68, G - 9)
  L.stars(79, 10, 4)
  L.link(91, 8, 'w2_2_cliff')
  L.enemy('bombCrab', 92, G - 1)
  L.link(104, G - 1, 'w2_2_tunnel')
  return L
}

function w2_2_cliff() {
  const L = W2('w2_2_cliff', 70, 42)
  L.snow(0, 69, 38)
  // 往右爬：岩台 → 一個比一個高的勾環 → 右邊岩台 → 平台 → 崖頂的門
  L.plat(8, 11, 35)
  L.snow(14, 20, 32)
  L.ring(24, 25)
  L.ring(30, 23)
  L.ring(36, 21)
  L.ring(42, 19)
  L.snow(46, 53, 25, 27)
  L.plat(57, 61, 21)
  L.plat(62, 66, 17)
  L.plat(56, 60, 13)
  L.snow(40, 51, 10, 12)
  // 往左盪：左邊石柱上的碎片 2
  L.ring(36, 4)
  L.ring(30, 4)
  L.ring(24, 4)
  L.snow(13, 20, 11, 13)

  L.link(4, 37, 'w2_2')
  L.link(47, 9, 'w2_2_camp')
  L.hint('ring2', '勾環一個接一個！鬆手後在空中再按 {action} 就會甩向下一個。', 14, 20, 26, 31)
  L.checkpoint(49, 24)
  L.stars(25, 22, 3, 5, -2)
  L.stars(57, 19, 4)
  L.stars(62, 15, 4)
  L.stars(27, 2, 4, 3)
  L.shard(2, 16, 9)
  L.enemy('vulture', 60, 7)
  L.enemy('cactusGunner', 51, 24)
  L.enemy('bombCrab', 34, 37)
  L.stars(40, 37, 6)
  L.fish(64, 37)
  return L
}

function w2_2_tunnel() {
  const L = cave('w2_2_tunnel', 84, 30, 35)
  L.clear(2, 78, 5, 12)
  mineCart(L, 14, 38, 13)
  mineCart(L, 48, 70, 13)
  // 垂下來的鐘乳石
  L.snow(24, 26, 5, 8)
  L.snow(56, 58, 5, 7)
  // 右邊豎井往下，再往左走
  L.clear(72, 78, 13, 20)
  L.clear(30, 78, 19, 24)
  L.plat(72, 74, 21)
  L.plat(76, 78, 17)
  L.snow(50, 53, 23, 24)

  L.link(4, 12, 'w2_2')
  L.link(34, 24, 'w2_2_camp')
  lanterns(L, [
    [9, 10],
    [21, 7],
    [34, 8],
    [43, 9],
    [62, 8],
    [75, 9],
    [70, 22],
    [56, 21],
    [38, 22],
  ])
  L.enemy('bombCrab', 43, 12)
  L.enemy('cactusGunner', 46, 24)
  L.enemy('bombCrab', 62, 24)
  L.arc(16, 11, 6, 9)
  L.stars(29, 10, 6)
  L.stars(50, 10, 5)
  L.stars(61, 10, 5)
  L.stars(56, 23, 5)
  L.fish(40, 24)
  return L
}

function w2_2_camp() {
  const L = cave('w2_2_camp', 74, 30)
  L.clear(2, 53, 4, 24) // 大廳
  L.snow(2, 11, 12, 13) // 從崖頂出來的高台
  L.plat(14, 18, 16)
  L.plat(14, 18, 20)
  L.plat(22, 25, 20)
  L.snow(28, 38, 17, 18) // 小頭目的門在中央岩台上
  L.plat(41, 45, 15)
  L.snow(48, 53, 13, 14) // 標靶開關
  L.power('camp', 'cork', 52, 12)
  // 閘門後面的倉庫
  L.clear(54, 70, 21, 24)
  L.block('gate', 54, 55, 21, 24, { id: 'camp' })

  L.link(5, 11, 'w2_2_cliff')
  L.link(5, 24, 'w2_2_tunnel')
  L.link(33, 16, 'w2_2_boss', { label: '頭目' })
  // 單向：打贏小頭目的人不能從終點那邊繞進來拿碎片 3
  L.door(67, 24, 'w2_2_end', 'from_w2_2_camp', 'to_w2_2_end')
  L.hint(
    'target',
    '閘門關著！戴上神槍手帽，用軟木塞射中高處的標靶。或者……打贏頭目也有別的路。',
    40,
    53,
    19,
    24,
  )
  L.enemy('cactusGunner', 20, 24)
  L.enemy('cactusGunner', 44, 24)
  L.stars(8, 23, 6)
  L.stars(14, 14, 5)
  L.stars(41, 13, 5)
  L.stars(29, 15, 3)
  L.stars(35, 15, 3)
  L.fish(50, 12)
  L.shard(3, 61, 23)
  L.stars(58, 23, 2)
  L.stars(63, 23, 2)
  return L
}

function w2_2_end() {
  const L = W2('w2_2_end', 88)
  L.snow(0, 32, G)
  L.snow(0, 14, 9, 10) // 打贏小頭目從高處出來：多一排星星和魚乾
  L.plat(20, 25, 9)
  // 勾環深谷（戴著能力帽的話就拍翅過去）
  L.ring(36, 11)
  L.ring(42, 11)
  L.ring(48, 11)
  L.snow(53, 87, G)
  L.start(4, G - 1, 'from_w2_2_camp')
  L.link(4, 8, 'w2_2_boss')
  L.fish(9, 8)
  L.stars(20, 7, 6)
  L.enemy('bombCrab', 22, G - 1)
  L.checkpoint(29, G - 1)
  L.stars(38, 9, 3, 2)
  L.checkpoint(55, G - 1)
  L.enemy('cactusGunner', 66, G - 1)
  L.enemy('vulture', 72, G - 7)
  L.stars(60, G - 4, 10)
  L.goal(82, G - 1)
  return L
}

// ═════════════════════════ W2-3：礦坑迷宮與石柱塔 ═════════════════════════
//   w2_3 ─┬─（地面的門）→ w2_3_mine 大礦坑 ─┬→ w2_3_boss 小頭目 → w2_3_end 地面（裂牆：碎片 3）
//         │                               └→ 左邊的門：繞回 w2_3 中段（單向）
//         └─（高台的門）→ w2_3_spire 石柱塔 ─┬→ 塔頂 → w2_3_end 高台
//                                          └→ 塔中間 → w2_3_nest 禿鷹巢（碎片 2）→ 大礦坑深處
function w2_3() {
  const L = W2('w2_3', 126)
  L.snow(0, 20, G)
  cartPit(L, 20, 46)
  L.snow(46, 66, G)
  L.ring(70, 11)
  L.ring(76, 11)
  L.ring(82, 11)
  L.snow(87, 125, G)
  L.plat(93, 97, 15)
  L.plat(100, 104, 12)
  L.plat(107, 115, 9)
  L.snow(120, 125, 0, G - 1)

  L.start(3, G - 1)
  L.hint(
    'spire',
    '上面的門通往石柱塔，下面的門通往大礦坑。礦坑裡很容易繞回來！',
    91,
    105,
    G - 5,
    G - 1,
  )
  L.stars(8, G - 2, 4)
  L.enemy('cactusGunner', 15, G - 1)
  L.arc(24, G - 1, 6, G - 5)
  L.enemy('vulture', 32, G - 8)
  L.shard(1, 38, G - 5)
  L.checkpoint(48, G - 1)
  L.start(51, G - 1, 'loop') // 大礦坑的回頭路從這裡出來（單向）
  L.enemy('bombCrab', 59, G - 1)
  L.fish(63, G - 1)
  L.stars(72, 9, 3, 2)
  L.stars(78, 9, 3, 2)
  L.checkpoint(89, G - 1)
  L.stars(100, 10, 4)
  L.link(112, 8, 'w2_3_spire')
  L.enemy('bombCrab', 104, G - 1)
  L.link(116, G - 1, 'w2_3_mine')
  return L
}

function w2_3_mine() {
  const L = cave('w2_3_mine', 72, 52, 40)
  // A 層（往右）→ 中間豎井 → B 層左右都能走：左 = 回頭路，右 = 往下
  L.clear(2, 66, 4, 9)
  mineCart(L, 12, 34, 10)
  L.clear(40, 46, 10, 17)
  L.clear(2, 69, 18, 23)
  L.clear(62, 69, 24, 31)
  // C 層（往左）→ D 層（往右坐礦車）→ 小頭目
  L.clear(10, 69, 32, 37)
  L.clear(10, 16, 38, 40)
  L.clear(10, 69, 41, 45)
  mineCart(L, 24, 50, 46)
  // 豎井的落腳平台
  L.plat(40, 42, 20)
  L.plat(44, 46, 15)
  L.plat(62, 64, 34)
  L.plat(67, 69, 29)
  L.plat(10, 12, 41)
  L.snow(22, 25, 23, 23)
  L.snow(34, 38, 36, 37)

  L.link(4, 9, 'w2_3')
  L.door(4, 23, 'w2_3', 'loop', 'to_w2_3_loop', '？')
  L.link(56, 37, 'w2_3_nest')
  L.link(64, 45, 'w2_3_boss', { label: '頭目' })
  lanterns(L, [
    [8, 7],
    [23, 6],
    [38, 7],
    [58, 7],
    [43, 14],
    [30, 20],
    [9, 21],
    [54, 21],
    [65, 27],
    [48, 35],
    [28, 34],
    [13, 39],
    [36, 43],
    [58, 43],
  ])
  L.enemy('bombCrab', 52, 9)
  L.enemy('cactusGunner', 28, 23)
  L.enemy('bombCrab', 14, 23)
  L.enemy('bombCrab', 54, 23)
  L.enemy('cactusGunner', 44, 37)
  L.enemy('bombCrab', 24, 37)
  L.enemy('cactusGunner', 56, 45)
  L.arc(15, 8, 6, 5)
  L.stars(26, 7, 6)
  L.fish(63, 9)
  L.stars(58, 8, 4)
  L.stars(12, 22, 6)
  L.stars(50, 22, 6)
  L.stars(26, 36, 6)
  L.stars(30, 43, 8)
  L.fish(19, 45)
  return L
}

function w2_3_spire() {
  const L = cave('w2_3_spire', 44, 62)
  L.clear(2, 41, 3, 57)
  // 一層一層左右交錯往上，每層只有一邊有開口；開口可以踩平台，也可以盪勾環
  L.snow(2, 31, 47, 48)
  L.snow(12, 41, 36, 37)
  L.snow(2, 31, 25, 26)
  L.snow(12, 41, 14, 15)
  L.plat(36, 40, 53)
  L.plat(3, 7, 42)
  L.plat(36, 40, 31)
  L.plat(3, 7, 20)
  L.ring(33, 44)
  L.ring(10, 33)
  L.ring(33, 22)
  L.ring(10, 11)

  L.link(5, 57, 'w2_3')
  L.link(38, 35, 'w2_3_nest', { label: '？' })
  L.link(38, 13, 'w2_3_end')
  L.checkpoint(20, 24)
  L.enemy('bombCrab', 20, 57)
  L.enemy('cactusGunner', 14, 46)
  L.enemy('vulture', 20, 40)
  L.enemy('cactusGunner', 24, 35)
  L.enemy('bombCrab', 14, 24)
  L.enemy('vulture', 24, 6)
  L.stars(10, 56, 6)
  L.stars(8, 45, 6)
  L.stars(16, 34, 6)
  L.fish(4, 24)
  L.stars(16, 23, 3)
  L.stars(18, 12, 8)
  return L
}

function w2_3_nest() {
  const L = W2('w2_3_nest', 44, 20)
  L.snow(0, 43, 16)
  L.snow(0, 0, 0, 15)
  L.snow(43, 43, 0, 15)
  // 勾環一路盪到巢裡
  L.ring(10, 9)
  L.ring(16, 8)
  L.ring(22, 7)
  L.snow(26, 32, 9, 10)
  L.plat(21, 23, 12)
  L.link(3, 15, 'w2_3_spire')
  L.link(40, 15, 'w2_3_mine')
  L.enemy('vulture', 20, 5)
  L.stars(12, 6, 3, 2)
  L.stars(10, 15, 6)
  L.shard(2, 29, 7)
  L.fish(34, 15)
  return L
}

function w2_3_end() {
  const L = W2('w2_3_end', 96)
  L.snow(0, 56, G)
  L.snow(0, 14, 9, 10) // 塔頂出來的高台
  L.plat(19, 23, 12)
  // 裂牆小丘：炸開左側入口，裡面有碎片 3
  L.snow(38, 49, G - 5, G - 1)
  L.clear(38, 47, G - 4, G - 1)
  L.block('cracked_wall', 38, 38, G - 4, G - 1)
  cartPit(L, 56, 78)
  L.snow(78, 95, G)

  L.link(4, G - 1, 'w2_3_boss')
  L.link(4, 8, 'w2_3_spire')
  L.hint('bomb2', '又是有裂縫的牆！附近的炸彈螃蟹可以幫上忙。', 18, 36, G - 5, G - 1)
  L.fish(10, 8)
  L.stars(19, 10, 5)
  L.enemy('bombCrab', 26, G - 1)
  L.enemy('vulture', 32, G - 8)
  L.shard(3, 45, G - 2)
  L.stars(41, G - 2, 3)
  L.stars(39, G - 7, 9)
  L.checkpoint(53, G - 1)
  L.arc(61, G - 1, 6, G - 5)
  L.enemy('vulture', 66, G - 9)
  L.stars(70, G - 3, 5)
  L.checkpoint(80, G - 1)
  L.enemy('cactusGunner', 86, G - 1)
  L.goal(91, G - 1)
  return L
}

// ═════════════════════════ W2-BOSS：響尾蛇鏢客 ═════════════════════════
function w2_boss() {
  const L = W2('w2_boss', 40, 24)
  L.snow(0, 39, 20)
  L.snow(0, 0, 0, 19)
  L.snow(39, 39, 0, 19)
  L.plat(5, 10, 17)
  L.plat(29, 34, 17)
  L.start(4, 19)
  L.boss('rattlesnake', 31, 19)
  L.fish(18, 19)
  L.fish(22, 19)
  return L
}

saveAll([
  w2_1,
  w2_1_mine,
  w2_1_ridge,
  w2_1_end,
  w2_2,
  w2_2_cliff,
  w2_2_tunnel,
  w2_2_camp,
  () => captain('w2_2_boss', 'w2_2_camp', 'w2_2_end'),
  w2_2_end,
  w2_3,
  w2_3_mine,
  w2_3_spire,
  w2_3_nest,
  () => captain('w2_3_boss', 'w2_3_mine', 'w2_3_end'),
  w2_3_end,
  w2_boss,
])
