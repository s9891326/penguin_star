// 產生 W5 雲端鐘塔的 Tiled 地圖（public/levels/w5_*.tmj）。
// 用法：node scripts/gen_w5_levels.mjs [--ascii]
// 地圖以「格」（16px）描述，輸出標準 .tmj；圖塊集用 clock、背景 tower（順序與 snow 相同，鐘塔地 = ground 圖層）。
// 規範見 docs/LEVEL_GUIDE.md；W5 新機制：齒輪平台（gear_platform）、時間開關（time_switch）與時間閘門（time_gate）。
// 每一關 = 好幾張地圖用門接起來（路線圖見 docs/GAME_DESIGN.md §7.14）。門都放在站得穩的地方。
// 時間閘門一定要把通道塞滿（上有天花板、下有地面），不然玩家拍翅膀就飛過去了。
import { captainRoom, Level, saveAll } from './levelLib.mjs'

const G = 18 // 一般地面頂列（寬廣的大廳）
const W5 = (name, w, h = 28) => new Level(name, w, h, 'tower', 'clock')
const cave = (name, w, h) => W5(name, w, h).cave(0)
const captain = (name, back, onward) => captainRoom(W5(name, 40, 24), 'clockCaptain', back, onward)

/** 大廳：地面頂列 g、左右兩面牆。 */
function hall(name, w, h = 28, g = G) {
  const L = W5(name, w, h)
  L.snow(0, w - 1, g)
  L.snow(0, 0, 0, g - 1)
  L.snow(w - 1, w - 1, 0, g - 1)
  return L
}

/** 深淵：[c1,c2] 欄從 row 往下全部挖空（掉下去算死一次）。 */
const pit = (L, c1, c2, row) => L.clear(c1, c2, row, L.h - 1)

/**
 * 通往高台的小房間出口：左上角一個高台（頂列 9），下面接一排單向板讓人從地面爬回高台。
 * 兩個樓層的門（地面 + 高台）是 W5 一般關卡終點房的共同格式。
 */
function endRoom(name, w, back, high) {
  const L = hall(name, w)
  L.snow(0, 12, 9, 10)
  L.plat(18, 22, 12)
  L.link(4, G - 1, back)
  L.link(4, 8, high)
  return L
}

// ═════════════════════════ W5-1：齒輪平台入門 ═════════════════════════
//   w5_1 ─┬─（地面的門）→ w5_1_gears  齒輪機房（水平齒輪過深淵；升降齒輪上壁龕：碎片 2）─┐
//         └─（高台的門）→ w5_1_climb  升降塔（爬上去）────────────────────────────────┴→ w5_1_end（裂牆：碎片 3）
function w5_1() {
  const g = 20
  const L = hall('w5_1', 110, 30, g)
  pit(L, 22, 33, g) // 第一座深淵：搭水平齒輪過去
  L.gear(22, 24, g, 9, 0)
  L.snow(78, 92, 11, g - 1) // 高台：搭升降齒輪上去
  L.gear(75, 77, g - 1, 0, -8)

  L.start(3, g - 1)
  L.hint(
    'gear1',
    '金色的板子是齒輪平台，會自己來回移動。站上去，它會載著你走；等它停到你這一邊再上。',
    10,
    21,
    g - 6,
    g - 1,
  )
  L.hint('gear2', '這一座齒輪會往上升！搭上去，可以到高處的平台。', 66, 74, g - 6, g - 1)
  L.stars(5, g - 2, 4)
  L.enemy('seal', 12, g - 1)
  L.stars(23, g - 3, 10)
  L.checkpoint(38, g - 1)
  L.enemy('clockGull', 46, g - 5)
  L.stars(44, g - 6, 5)
  L.enemy('gearSoldier', 54, g - 1)
  L.fish(60, g - 1)
  L.stars(83, 8, 4)
  L.shard(1, 82, 10)
  L.link(88, 10, 'w5_1_climb')
  L.link(104, g - 1, 'w5_1_gears')
  return L
}

function w5_1_gears() {
  const L = cave('w5_1_gears', 80, 32)
  L.clear(2, 77, 14, 23) // 機房：地面頂列 24
  pit(L, 20, 43, 24) // 兩片接力的水平齒輪
  L.gear(20, 22, 24, 8, 0)
  L.gear(33, 35, 24, 8, 0, 4) // 和上一片錯開半個週期
  L.clear(48, 52, 5, 23) // 升降井：搭齒輪上壁龕
  L.clear(53, 62, 6, 10)
  L.gear(50, 52, 23, 0, -12)

  L.link(4, 23, 'w5_1')
  L.link(74, 23, 'w5_1_end')
  L.hint('gear3', '兩片齒輪要接力：先搭第一片，到了中間再換下一片。', 10, 19, 18, 23)
  L.stars(8, 21, 6)
  L.enemy('clockGull', 36, 15)
  L.stars(22, 20, 6)
  L.checkpoint(46, 23)
  L.enemy('gearSoldier', 60, 23)
  L.stars(56, 21, 4)
  L.stars(55, 9, 6)
  L.shard(2, 60, 10)
  L.fish(57, 10)
  L.stars(66, 21, 5)
  return L
}

function w5_1_climb() {
  const L = hall('w5_1_climb', 34, 60, 56)
  L.gear(10, 12, 55, 0, -8) // 升降齒輪：到第一個平台
  L.snow(13, 22, 47, 48)
  L.plat(25, 30, 43)
  L.plat(17, 22, 39)
  L.plat(25, 30, 35)
  L.snow(13, 22, 31, 32)
  L.gear(10, 12, 31, 0, -8) // 第二片升降齒輪
  L.snow(13, 22, 23, 24)
  L.plat(25, 30, 19)
  L.plat(17, 22, 15)
  L.plat(9, 14, 11)
  L.plat(2, 8, 7)

  L.link(4, 55, 'w5_1')
  L.link(5, 6, 'w5_1_end')
  L.stars(5, 54, 3)
  L.stars(18, 46, 4)
  L.checkpoint(15, 46)
  L.enemy('gearSoldier', 19, 46)
  L.enemy('clockGull', 22, 35)
  L.stars(26, 41, 3)
  L.stars(26, 33, 3)
  L.checkpoint(16, 30)
  L.fish(20, 30)
  L.enemy('gearSoldier', 19, 22)
  L.stars(26, 17, 3)
  L.stars(18, 13, 3)
  return L
}

function w5_1_end() {
  const L = endRoom('w5_1_end', 100, 'w5_1_gears', 'w5_1_climb')
  L.hint('bomb1', '又是一面裂牆！附近的炸彈螃蟹可以給你炸彈帽，炸開它。', 22, 33, G - 6, G - 1)
  L.fish(9, 8)
  L.stars(19, 10, 5)
  L.enemy('bombCrab', 30, G - 1)
  L.enemy('clockGull', 38, G - 5)
  // 裂牆小屋：碎片 3
  L.snow(46, 57, G - 5, G - 1)
  L.clear(46, 55, G - 4, G - 1)
  L.block('cracked_wall', 46, 47, G - 4, G - 1)
  L.shard(3, 52, G - 2)
  L.stars(50, G - 7, 8)
  L.checkpoint(61, G - 1)
  pit(L, 66, 77, G)
  L.gear(66, 68, G, 9, 0)
  L.stars(67, G - 3, 10)
  L.enemy('gearSoldier', 84, G - 1)
  L.checkpoint(80, G - 1)
  L.goal(94, G - 1)
  return L
}

// ═════════════════════════ W5-2：時間開關與時間閘門 ═════════════════════════
//   w5_2 ─┬─（地面的門）→ w5_2_vault 時間金庫（碎片 2）────────────────┐
//         └─（高台的門）→ w5_2_wheel 大齒輪塔（頂端的時間閘門）─────────┴→ w5_2_foundry 鑄造廠 ─┬→ w5_2_boss 齒輪隊長 → w5_2_end 地面
//                                                                                          └→ 搭齒輪上高台（時間閘門）→ w5_2_end 高台（冰牆：碎片 3）
function w5_2() {
  const L = hall('w5_2', 116)
  L.snow(28, 47, 0, 13) // 鐘塔牆：只有穿過時間閘門的通道過得去
  pit(L, 66, 77, G)
  L.gear(66, 68, G, 9, 0)
  L.plat(88, 92, 15)
  L.plat(95, 99, 12)
  L.snow(102, 112, 9, G - 1)

  L.start(3, G - 1)
  L.hint(
    'time1',
    '紅色按鈕是時間開關！踩上去，前面的時間閘門會打開一陣子，要在它關上前衝過去。',
    6,
    15,
    G - 6,
    G - 1,
  )
  L.timeSwitch('hall', 16, G - 1, 8)
  L.timeGate('hall', 30, 31, 14, G - 1)
  L.timeSwitch('hall', 50, G - 1, 8) // 從另一邊回來時用
  L.stars(6, G - 2, 4)
  L.enemy('seal', 22, G - 1)
  L.stars(33, G - 2, 12)
  L.checkpoint(52, G - 1)
  L.enemy('gearSoldier', 58, G - 1)
  L.stars(67, G - 3, 10)
  L.enemy('clockGull', 72, G - 6)
  L.fish(80, G - 1)
  L.link(84, G - 1, 'w5_2_vault')
  L.stars(88, 13, 4)
  L.shard(1, 97, 11)
  L.stars(94, 9, 4)
  L.fish(104, 8)
  L.link(108, 8, 'w5_2_wheel')
  return L
}

function w5_2_vault() {
  const L = cave('w5_2_vault', 66, 24)
  L.clear(2, 63, 12, 19) // 金庫走廊：地面頂列 20
  L.link(4, 19, 'w5_2')
  L.link(61, 19, 'w5_2_foundry')
  L.timeGate('v1', 18, 19, 12, 19)
  L.timeSwitch('v1', 10, 19, 7)
  L.timeSwitch('v1', 23, 19, 7)
  L.timeGate('v2', 40, 41, 12, 19)
  L.timeSwitch('v2', 28, 19, 7)
  L.timeSwitch('v2', 45, 19, 7)
  L.hint('time2', '金庫有兩道時間閘門。每一道都要先踩自己旁邊的開關。', 5, 15, 14, 19)
  L.stars(7, 18, 3)
  L.enemy('gearSoldier', 32, 19)
  L.stars(33, 17, 4)
  L.shard(2, 36, 19)
  L.fish(37, 19)
  L.enemy('clockGull', 50, 15)
  L.stars(47, 18, 6)
  L.checkpoint(54, 19)
  return L
}

function w5_2_wheel() {
  const L = hall('w5_2_wheel', 36, 58, 54)
  L.gear(10, 12, 53, 0, -10) // 一片升降齒輪 + 一路往上的平台
  L.snow(13, 22, 43, 44)
  L.plat(25, 30, 39)
  L.plat(17, 22, 35)
  L.plat(25, 30, 31)
  L.snow(15, 22, 27, 28) // 時間開關在這個平台上
  L.plat(25, 30, 23)
  L.plat(17, 22, 19)
  L.plat(25, 30, 15)
  L.plat(17, 21, 13)
  L.snow(1, 14, 11, 12) // 頂端：時間閘門守著門
  L.snow(1, 12, 0, 6)

  L.link(4, 53, 'w5_2')
  L.link(5, 10, 'w5_2_foundry')
  L.timeSwitch('wheel', 18, 26, 14)
  L.timeGate('wheel', 10, 11, 7, 10)
  L.hint(
    'time3',
    '紅色按鈕在這座塔的中間。踩下去之後，要在時間內爬到最上面、穿過閘門。',
    14,
    22,
    21,
    26,
  )
  L.stars(5, 52, 3)
  L.stars(18, 42, 4)
  L.checkpoint(15, 42)
  L.enemy('clockGull', 22, 38)
  L.stars(26, 37, 3)
  L.enemy('gearSoldier', 19, 26)
  L.checkpoint(21, 26)
  L.stars(26, 21, 3)
  L.fish(18, 12)
  L.stars(26, 13, 3)
  return L
}

function w5_2_foundry() {
  const L = cave('w5_2_foundry', 70, 34)
  L.clear(2, 67, 4, 27) // 鑄造廠：地面頂列 28
  L.snow(2, 12, 9, 10) // 左上的高台
  L.snow(54, 67, 12, 13) // 右上的高台：時間閘門守著門
  L.snow(58, 67, 4, 7)
  L.gear(51, 53, 27, 0, -15)

  L.link(4, 8, 'w5_2_wheel')
  L.link(4, 27, 'w5_2_vault')
  L.link(64, 27, 'w5_2_boss')
  L.link(64, 11, 'w5_2_end')
  L.timeSwitch('foundry', 47, 27, 15)
  L.timeGate('foundry', 58, 59, 8, 11)
  L.hint('time4', '右邊的高台有時間閘門。先踩開關，再搭升降齒輪上去，時間很夠。', 40, 50, 22, 27)
  L.stars(8, 7, 4)
  L.stars(8, 25, 6)
  L.enemy('fireChick', 24, 27)
  L.enemy('gearSoldier', 34, 27)
  L.enemy('clockGull', 30, 18)
  L.stars(28, 24, 5)
  L.checkpoint(42, 27)
  L.stars(58, 10, 3)
  L.enemy('gearSoldier', 56, 27)
  L.fish(60, 27)
  return L
}

function w5_2_end() {
  const L = endRoom('w5_2_end', 100, 'w5_2_boss', 'w5_2_foundry')
  L.fish(9, 8)
  L.stars(19, 10, 5)
  L.enemy('gearSoldier', 26, G - 1)
  L.hint('fire5', '冰牆後面有東西！火苗雞的火焰帽可以燒掉它。', 24, 37, G - 6, G - 1)
  // 冰牆小屋：碎片 3
  L.snow(40, 51, G - 5, G - 1)
  L.clear(40, 49, G - 4, G - 1)
  L.iceWall(40, 41, G - 4, G - 1)
  L.shard(3, 46, G - 2)
  L.stars(44, G - 7, 8)
  L.checkpoint(56, G - 1)
  pit(L, 62, 73, G)
  L.gear(62, 64, G, 9, 0)
  L.stars(63, G - 3, 10)
  L.enemy('clockGull', 78, G - 5)
  L.enemy('gearSoldier', 82, G - 1)
  L.checkpoint(78, G - 1)
  L.goal(94, G - 1)
  return L
}

// ═════════════════════════ W5-3：鐘塔頂的綜合挑戰 ═════════════════════════
//   w5_3 ─┬─（地面的門，過時間閘門）→ w5_3_cogs 齒輪迷宮 ─┬→ w5_3_boss 齒輪隊長 → w5_3_end 地面（電力閘門：碎片 3）
//         │                                           └→ w5_3_nook 壁龕（時間閘門：碎片 2）
//         └─（高台的門）→ w5_3_belfry 鐘樓（四段升降齒輪 + 時間閘門）→ w5_3_end 高台
function w5_3() {
  const g = 20
  const L = hall('w5_3', 120, 30, g)
  pit(L, 16, 27, g)
  L.gear(16, 18, g, 9, 0)
  L.snow(43, 57, 11, g - 1) // 高台：搭升降齒輪上去
  L.gear(40, 42, g - 1, 0, -8)
  L.snow(62, 81, 0, 15) // 鐘塔牆：時間閘門通道
  pit(L, 94, 105, g)
  L.gear(94, 96, g, 9, 0)

  L.start(3, g - 1)
  L.stars(6, g - 2, 4)
  L.enemy('gearSoldier', 10, g - 1)
  L.stars(17, g - 3, 10)
  L.checkpoint(31, g - 1)
  L.enemy('clockGull', 36, g - 5)
  L.shard(1, 54, 10)
  L.stars(46, 9, 5)
  L.link(50, 10, 'w5_3_belfry')
  L.enemy('seal', 60, g - 1)
  L.hint('time5', '又是時間閘門！先踩開關，再一口氣衝過長長的通道。', 56, 63, g - 6, g - 1)
  L.timeSwitch('face', 58, g - 1, 9)
  L.timeGate('face', 64, 65, 16, g - 1)
  L.timeSwitch('face', 84, g - 1, 9)
  L.stars(67, g - 2, 12)
  L.checkpoint(86, g - 1)
  L.enemy('gearSoldier', 90, g - 1)
  L.stars(95, g - 3, 10)
  L.enemy('clockGull', 100, g - 6)
  L.fish(108, g - 1)
  L.link(112, g - 1, 'w5_3_cogs')
  return L
}

function w5_3_cogs() {
  const L = cave('w5_3_cogs', 80, 32)
  L.clear(2, 77, 6, 25) // 齒輪迷宮：地面頂列 26
  L.snow(29, 42, 13, 14) // 壁龕的高台
  L.gear(26, 28, 25, 0, -12)
  pit(L, 46, 61, 26)
  L.gear(46, 48, 26, 6, 0)
  L.gear(56, 58, 26, 3, 0, 4)

  L.link(4, 25, 'w5_3')
  L.link(75, 25, 'w5_3_boss')
  L.link(36, 12, 'w5_3_nook')
  L.stars(8, 23, 6)
  L.enemy('electricEel', 18, 25)
  L.enemy('gearSoldier', 22, 25)
  L.checkpoint(24, 25)
  L.stars(30, 11, 6)
  L.enemy('clockGull', 40, 8)
  L.stars(46, 22, 6)
  L.enemy('clockGull', 52, 18)
  L.checkpoint(66, 25)
  L.enemy('gearSoldier', 70, 25)
  L.fish(72, 25)
  return L
}

function w5_3_nook() {
  const L = hall('w5_3_nook', 34, 20, 12)
  L.snow(18, 33, 0, 7) // 通道：4 格高
  L.link(4, 11, 'w5_3_cogs')
  L.timeGate('nook', 20, 21, 8, 11)
  L.timeSwitch('nook', 12, 11, 7)
  L.timeSwitch('nook', 26, 11, 7)
  L.hint('time6', '壁龕的門是時間閘門，開關就在門前。', 6, 14, 6, 11)
  L.stars(8, 10, 4)
  L.shard(2, 28, 11)
  L.stars(24, 10, 3)
  return L
}

function w5_3_belfry() {
  const L = hall('w5_3_belfry', 36, 64, 60)
  L.gear(29, 31, 59, 0, -11) // 左右交替的四段升降齒輪，每段頂端接一個平台
  L.snow(5, 28, 48, 49)
  L.gear(2, 4, 48, 0, -12)
  L.snow(5, 28, 36, 37)
  L.gear(29, 31, 36, 0, -12)
  L.snow(5, 28, 24, 25)
  L.gear(2, 4, 24, 0, -11)
  L.snow(5, 28, 13, 14)
  L.snow(5, 20, 0, 8) // 頂端：時間閘門守著門

  L.link(4, 59, 'w5_3')
  L.link(14, 12, 'w5_3_end')
  L.timeGate('belfry', 8, 9, 9, 12)
  L.timeSwitch('belfry', 22, 23, 16)
  L.hint(
    'time7',
    '紅色按鈕在這一層。踩下去之後，搭最後一片升降齒輪上去，穿過閘門。',
    16,
    26,
    18,
    23,
  )
  L.stars(8, 58, 5)
  L.enemy('gearSoldier', 18, 47)
  L.checkpoint(10, 47)
  L.stars(8, 42, 4)
  L.enemy('clockGull', 18, 41)
  L.checkpoint(10, 35)
  L.stars(14, 33, 5)
  L.enemy('gearSoldier', 20, 35)
  L.checkpoint(15, 23)
  L.stars(8, 18, 4)
  L.fish(26, 12)
  L.enemy('clockGull', 20, 17)
  return L
}

function w5_3_end() {
  const L = endRoom('w5_3_end', 110, 'w5_3_boss', 'w5_3_belfry')
  L.fish(9, 8)
  L.stars(19, 10, 5)
  L.hint(
    'zap2',
    '電力開關！套住電電鰻、按 {down} 吸收，戴上雷電帽靠近開關按 {action} 放電。',
    24,
    38,
    G - 6,
    G - 1,
  )
  L.enemy('electricEel', 28, G - 1)
  L.enemy('gearSoldier', 34, G - 1)
  // 電力閘門小屋：碎片 3
  L.power('z', 'zap', 40, G - 1)
  L.snow(46, 57, G - 5, G - 1)
  L.clear(46, 55, G - 4, G - 1)
  L.block('gate', 46, 47, G - 4, G - 1, { id: 'z' })
  L.shard(3, 52, G - 2)
  L.stars(50, G - 7, 8)
  L.checkpoint(62, G - 1)
  pit(L, 68, 79, G)
  L.gear(68, 70, G, 9, 0)
  L.stars(69, G - 3, 10)
  L.enemy('clockGull', 84, G - 5)
  L.enemy('gearSoldier', 90, G - 1)
  L.checkpoint(86, G - 1)
  L.goal(104, G - 1)
  return L
}

// ═════════════════════════ W5-BOSS：機械布穀鳥 ═════════════════════════
function w5_boss() {
  const L = W5('w5_boss', 40, 24)
  L.snow(0, 39, 20)
  L.snow(0, 0, 0, 19)
  L.snow(39, 39, 0, 19)
  L.plat(5, 10, 17)
  L.plat(29, 34, 17)
  L.start(4, 19)
  L.boss('mechanicalCuckoo', 31, 19)
  L.fish(18, 19)
  L.fish(22, 19)
  return L
}

saveAll([
  w5_1,
  w5_1_gears,
  w5_1_climb,
  w5_1_end,
  w5_2,
  w5_2_vault,
  w5_2_wheel,
  w5_2_foundry,
  () => captain('w5_2_boss', 'w5_2_foundry', 'w5_2_end'),
  w5_2_end,
  w5_3,
  w5_3_cogs,
  w5_3_nook,
  w5_3_belfry,
  () => captain('w5_3_boss', 'w5_3_cogs', 'w5_3_end'),
  w5_3_end,
  w5_boss,
])
