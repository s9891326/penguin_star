// 產生 W4 珊瑚冰宮的 Tiled 地圖（public/levels/w4_*.tmj）。
// 用法：node scripts/gen_w4_levels.mjs [--ascii]
// 地圖以「格」（16px）描述，輸出標準 .tmj；圖塊集用 coral（順序與 snow 相同，珊瑚地 = ground 圖層）。
// 規範見 docs/LEVEL_GUIDE.md；W4 新機制：游泳（water 圖層）、水流（current）、潮汐升降（tide）。
// 每一關 = 好幾張地圖用門接起來（路線圖見 docs/GAME_DESIGN.md §7.13）。門都放在乾的地方（站在地上才進得去）。
import { captainRoom, Level, saveAll } from './levelLib.mjs'

const H = 28
const G = 18 // 一般地面頂列（也是潟湖水面）
const FLOOR = 24 // 潟湖底（水深 = FLOOR - G = 6 格）
const W4 = (name, w, h = H) => new Level(name, w, h, 'reef', 'coral')
const cave = (name, w, h, dark = 0) => W4(name, w, h).cave(dark)
const captain = (name, back, onward) => captainRoom(W4(name, 40, 24), 'urchinCaptain', back, onward)

/** 挖空並灌滿水：[c1,c2] 欄 × [r1,r2] 列。 */
function flood(L, c1, c2, r1, r2) {
  L.clear(c1, c2, r1, r2)
  L.pool(c1, c2, r1, r2)
}

/** 靜止的潟湖：[c1,c2] 欄、水面和地面齊平（G 列），水深到 floor 列上方。 */
const lagoon = (L, c1, c2, floor = FLOOR) => flood(L, c1, c2, G, floor - 1)

/** 潮汐盆地：和潟湖一樣挖出盆地，但水體由 tide 物件管（高潮和地面齊平、低潮完全退乾）。 */
function basin(L, c1, c2, phase = 0) {
  L.clear(c1, c2, G, FLOOR - 1)
  L.tide(c1, c2, G, FLOOR - 1, FLOOR - G, phase)
}

/** 水裡的礁石：把這幾格的水填成地形。 */
function reef(L, c1, c2, r1, r2) {
  L.snow(c1, c2, r1, r2)
  for (let c = c1; c <= c2; c++) for (let r = r1; r <= r2; r++) L.waterG[r][c] = 0
}

const lanterns = (L, spots) => spots.forEach(([c, r]) => L.lantern(c, r))

// ═════════════════════════ W4-1：游泳與水流，門藏在海底 ═════════════════════════
//   w4_1 ─┬─（礁山頂的門）→ w4_1_reef   逆流礁湖（碎片 2）─┬→ w4_1_end 終點（電力閘門：碎片 3）
//         └─（海底隧道裡的門）→ w4_1_grotto 水下洞窟 ──────┘
function w4_1() {
  const L = W4('w4_1', 122)
  L.snow(0, 121, G)
  // 潟湖 A（靜水）：學游泳
  lagoon(L, 14, 46)
  reef(L, 28, 29, 21, FLOOR - 1)
  // 潟湖 B（順流）→ 礁山。山頂有門；海底隧道通往山裡的氣室，也有門
  lagoon(L, 60, 91)
  L.current(62, 86, G, FLOOR - 1, 'right')
  L.snow(92, 112, 10, G - 1)
  L.plat(87, 91, 14)
  flood(L, 92, 96, 20, FLOOR - 1)
  flood(L, 97, 101, G, FLOOR - 1)
  L.clear(97, 108, 14, G - 1)
  L.snow(113, 121, 0, G - 1)

  L.start(3, G - 1)
  L.hint(
    'swim1',
    '前面是水！在水裡 ← → 游動，按住 {up}（或 {jump}）上浮、{down} 下潛；游出水面會自動躍起。',
    6,
    13,
    G - 6,
    G - 1,
  )
  L.hint(
    'urchin1',
    '紅刺的海膽套不走，碰到會受傷。不過套索抽得到牠，水裡也能用套索和能力！',
    14,
    20,
    G - 6,
    G - 1,
  )
  L.hint(
    'current1',
    '水裡的小泡泡是水流，會把你往同一個方向推。礁山頂有門……海底好像也有路？',
    52,
    59,
    G - 6,
    G - 1,
  )
  L.stars(5, G - 2, 4)
  L.enemy('seal', 10, G - 1)
  L.stars(17, 19, 6)
  L.enemy('spikyUrchin', 22, FLOOR - 1)
  L.enemy('umbrellaJelly', 36, 21)
  L.shard(1, 41, FLOOR - 1)
  L.stars(31, 19, 5)
  L.fish(26, 20)
  L.stars(48, G - 2, 4)
  L.checkpoint(54, G - 1)
  L.stars(64, 20, 8)
  L.enemy('umbrellaJelly', 76, 21)
  L.enemy('electricEel', 70, FLOOR - 1)
  L.stars(84, 22, 7) // 往海底隧道的星星路
  L.stars(87, 12, 5)
  L.link(104, 9, 'w4_1_reef')
  L.link(105, G - 1, 'w4_1_grotto')
  L.fish(108, G - 1)
  return L
}

function w4_1_reef() {
  const L = W4('w4_1_reef', 92)
  L.snow(0, 91, G)
  lagoon(L, 10, 78)
  L.current(26, 66, G, FLOOR - 1, 'left') // 逆流
  // 頂到水面上的礁石要從底下鑽；海底的礁石可以躲水流
  reef(L, 22, 24, 15, 19)
  reef(L, 34, 35, 21, FLOOR - 1)
  reef(L, 52, 54, 15, 19)
  reef(L, 64, 65, 21, FLOOR - 1)
  flood(L, 42, 47, FLOOR, FLOOR + 1) // 海底的洞：碎片 2

  L.link(4, G - 1, 'w4_1')
  L.link(86, G - 1, 'w4_1_end')
  L.hint('current2', '這一段是逆流！貼著海底的礁石後面可以喘口氣。', 5, 9, G - 6, G - 1)
  L.stars(13, 20, 6)
  L.enemy('spikyUrchin', 16, FLOOR - 1)
  L.stars(22, 22, 3)
  L.enemy('umbrellaJelly', 30, 21)
  L.stars(37, 20, 5)
  L.enemy('spikyUrchin', 39, FLOOR - 1)
  L.shard(2, 45, FLOOR + 1)
  L.fish(43, FLOOR + 1)
  L.stars(52, 22, 3)
  L.enemy('electricEel', 58, FLOOR - 1)
  L.stars(58, 19, 5)
  L.enemy('umbrellaJelly', 71, 21)
  L.stars(68, 20, 6)
  L.fish(82, G - 1)
  return L
}

function w4_1_grotto() {
  const L = cave('w4_1_grotto', 60, 32, 25)
  // 上層往右游 → 豎井往下 → 下層順流往左，盡頭是有空氣的小洞
  L.clear(2, 57, 5, 9)
  flood(L, 13, 57, 10, 15)
  flood(L, 50, 57, 16, 20)
  flood(L, 9, 57, 21, 27)
  L.clear(2, 14, 17, 20)
  L.current(20, 48, 21, 27, 'left')
  reef(L, 24, 25, 5, 11)
  reef(L, 38, 39, 13, 15)
  reef(L, 40, 42, 21, 23)
  reef(L, 28, 30, 25, 27)

  L.link(5, 9, 'w4_1')
  L.link(4, 20, 'w4_1_end')
  lanterns(L, [
    [9, 7],
    [20, 13],
    [32, 12],
    [46, 12],
    [54, 18],
    [46, 23],
    [34, 23],
    [20, 23],
    [6, 18],
  ])
  L.stars(15, 12, 6)
  L.stars(24, 14, 2)
  L.enemy('umbrellaJelly', 32, 14)
  L.enemy('electricEel', 46, 15)
  L.stars(53, 16, 4, 0, 2)
  L.enemy('spikyUrchin', 48, 27)
  L.stars(43, 26, 3, -1)
  L.enemy('umbrellaJelly', 34, 25)
  L.stars(24, 23, 6)
  L.enemy('spikyUrchin', 18, 27)
  L.fish(12, 26)
  return L
}

function w4_1_end() {
  const L = W4('w4_1_end', 92)
  L.snow(0, 91, G)
  L.snow(0, 12, 9, 10) // 礁湖出來的高台
  L.plat(18, 22, 12)
  // 電力閘門：珊瑚小屋裡有碎片 3
  L.power('reef', 'zap', 38, G - 1)
  L.snow(42, 53, G - 5, G - 1)
  L.clear(42, 51, G - 4, G - 1)
  L.block('gate', 42, 42, G - 4, G - 1, { id: 'reef' })
  lagoon(L, 60, 74)

  L.link(4, G - 1, 'w4_1_grotto')
  L.link(4, 8, 'w4_1_reef')
  L.hint(
    'zap',
    '電力開關！套住電電鰻、按 {down} 吸收，戴上雷電帽靠近開關按 {action} 放電。',
    24,
    38,
    G - 6,
    G - 1,
  )
  L.fish(9, 8)
  L.stars(18, 10, 5)
  L.enemy('seal', 18, G - 1)
  L.enemy('electricEel', 28, G - 1)
  L.shard(3, 48, G - 2)
  L.stars(44, G - 2, 3)
  L.stars(43, G - 7, 9)
  L.checkpoint(56, G - 1)
  L.stars(62, 20, 10)
  L.enemy('umbrellaJelly', 67, 23)
  L.enemy('snowSprite', 80, G - 1)
  L.goal(86, G - 1)
  return L
}

// ═════════════════════════ W4-2：潮汐升降與潮汐電梯 ═════════════════════════
//   w4_2 ─┬─（高台的門）→ w4_2_tidal  三片潮汐盆地（碎片 2）────┐
//         └─（地面的門）→ w4_2_cellar 漲潮地窖（冰牆後：碎片 3）┴→ w4_2_well 潮汐井
//   潮汐井 ─┬→ 搭漲潮上到井口 ─────→ w4_2_end 高台
//           └→ w4_2_boss 海膽隊長 ─→ w4_2_end 地面
function w4_2() {
  const L = W4('w4_2', 116)
  L.snow(0, 115, G)
  basin(L, 12, 40, 0)
  L.plat(25, 28, 21)
  basin(L, 52, 64, 5) // 和前一片相反的潮位
  L.plat(74, 78, 15)
  L.plat(81, 85, 12)
  L.plat(88, 96, 9)
  L.snow(108, 115, 0, G - 1)

  L.start(3, G - 1)
  L.hint(
    'tide1',
    '這片水會漲退！高潮時水面和地面齊平，低潮時退到乾，可以走在海底。',
    4,
    11,
    G - 6,
    G - 1,
  )
  L.hint('tide2', '掉進坑裡別慌：等下一次漲潮，游上來就好。', 44, 51, G - 6, G - 1)
  L.stars(5, G - 2, 4)
  L.stars(14, FLOOR - 1, 6)
  L.enemy('spikyUrchin', 21, FLOOR - 1)
  L.fish(26, 20)
  L.enemy('umbrellaJelly', 32, 20)
  L.enemy('spikyUrchin', 36, FLOOR - 1)
  L.checkpoint(46, G - 1)
  L.shard(1, 58, FLOOR - 1)
  L.stars(54, 20, 3)
  L.stars(61, 20, 3)
  L.checkpoint(68, G - 1)
  L.enemy('snowSprite', 80, G - 1)
  L.stars(74, 13, 4)
  L.stars(81, 10, 4)
  L.link(93, 8, 'w4_2_tidal')
  L.enemy('seal', 92, G - 1)
  L.link(102, G - 1, 'w4_2_cellar')
  return L
}

function w4_2_tidal() {
  const L = W4('w4_2_tidal', 92)
  L.snow(0, 91, G)
  // 三片盆地，潮位錯開
  basin(L, 12, 26, 0)
  basin(L, 33, 53, 3)
  basin(L, 60, 76, 6)
  L.plat(18, 20, 21)
  L.plat(66, 69, 21)
  // 中間那片上空的礁石：趁高潮從水面跳上去（碎片 2）
  L.plat(36, 39, 14)
  L.snow(42, 48, 10, 11)

  L.link(4, G - 1, 'w4_2')
  L.link(86, G - 1, 'w4_2_well')
  L.hint(
    'tide4',
    '三片潮汐盆地的潮位是錯開的。水漲高的時候，跳得到平常搆不著的地方！',
    5,
    11,
    G - 6,
    G - 1,
  )
  L.stars(14, 20, 4)
  L.enemy('spikyUrchin', 22, FLOOR - 1)
  L.fish(29, G - 1)
  L.stars(36, 12, 4)
  L.shard(2, 45, 8)
  L.stars(36, FLOOR - 1, 6)
  L.enemy('spikyUrchin', 48, FLOOR - 1)
  L.enemy('umbrellaJelly', 50, 20)
  L.checkpoint(56, G - 1)
  L.stars(62, 20, 4)
  L.enemy('electricEel', 72, FLOOR - 1)
  L.stars(78, G - 2, 5)
  return L
}

function w4_2_cellar() {
  const L = cave('w4_2_cellar', 66, 36, 25)
  // 上層（潮汐坑）→ 右邊豎井往下 → 下層往左
  L.clear(2, 63, 6, 11)
  L.clear(14, 26, 12, 17)
  L.tide(14, 26, 12, 17, 6, 0)
  L.clear(34, 46, 12, 17)
  L.tide(34, 46, 12, 17, 6, 5)
  L.clear(56, 63, 12, 24)
  L.clear(20, 63, 25, 30)
  L.plat(56, 58, 27)
  L.plat(61, 63, 23)
  L.plat(56, 58, 18)
  // 冰牆後面的冰庫：碎片 3
  L.clear(8, 19, 27, 30)
  L.iceWall(18, 19, 27, 30)

  L.link(5, 11, 'w4_2')
  L.link(25, 30, 'w4_2_well')
  L.hint(
    'fire2',
    '冰牆要火焰才燒得掉：套住火苗雞、按 {down} 吸收，再按 {action} 噴火。',
    22,
    40,
    26,
    30,
  )
  lanterns(L, [
    [9, 9],
    [30, 9],
    [51, 9],
    [60, 15],
    [58, 22],
    [48, 28],
    [32, 28],
    [22, 28],
  ])
  L.stars(17, 15, 6)
  L.enemy('spikyUrchin', 20, 17)
  L.enemy('spikyUrchin', 30, 11)
  L.stars(37, 15, 6)
  L.enemy('electricEel', 40, 17)
  L.fish(53, 11)
  L.enemy('fireChick', 44, 30)
  L.enemy('snowSprite', 34, 30)
  L.stars(36, 29, 8)
  L.shard(3, 11, 29)
  L.stars(13, 29, 4)
  return L
}

function w4_2_well() {
  const L = cave('w4_2_well', 66, 42)
  L.clear(2, 40, 22, 31) // 井底的大廳
  L.plat(12, 18, 28)
  // 水池 → 水道 → 潮汐井：井底低潮是乾的，漲潮時游上去，退潮前爬到井口
  flood(L, 33, 40, 32, 35)
  flood(L, 41, 43, 32, 35)
  L.clear(44, 51, 6, 35)
  L.clear(52, 63, 6, 15)
  L.tide(44, 51, 16, 35, 20, 0)
  L.plat(44, 46, 26) // 沒趕上漲潮時的落腳處

  L.link(5, 31, 'w4_2_tidal')
  L.link(10, 31, 'w4_2_cellar')
  L.link(26, 31, 'w4_2_boss', { label: '頭目' })
  L.link(60, 15, 'w4_2_end')
  L.hint(
    'tide3',
    '潛過水道就是潮汐電梯：井底乾的時候先等著，漲潮了就往上游，在退潮前爬到頂！',
    28,
    40,
    26,
    35,
  )
  L.enemy('spikyUrchin', 19, 31)
  L.stars(12, 26, 7)
  L.fish(30, 31)
  L.stars(35, 34, 6)
  L.stars(48, 32, 7, 0, -2)
  L.enemy('umbrellaJelly', 48, 22)
  L.stars(53, 13, 5)
  return L
}

function w4_2_end() {
  const L = W4('w4_2_end', 90)
  L.snow(0, 89, G)
  L.snow(0, 14, 9, 10) // 井口出來的高台
  L.plat(19, 24, 12)
  basin(L, 34, 48, 0)
  basin(L, 54, 68, 5)
  L.link(4, G - 1, 'w4_2_boss')
  L.link(4, 8, 'w4_2_well')
  L.fish(10, 8)
  L.stars(19, 10, 6)
  L.enemy('seal', 24, G - 1)
  L.checkpoint(30, G - 1)
  L.stars(37, FLOOR - 1, 8)
  L.enemy('spikyUrchin', 42, FLOOR - 1)
  L.checkpoint(51, G - 1)
  L.stars(57, 20, 8)
  L.enemy('electricEel', 62, FLOOR - 1)
  L.enemy('snowSprite', 76, G - 1)
  L.goal(84, G - 1)
  return L
}

// ═════════════════════════ W4-3：水流迷宮與冰宮塔 ═════════════════════════
//   w4_3 ─┬─（地面的門）→ w4_3_rapids 水流迷宮 ─┬→ w4_3_boss 小頭目 → w4_3_end 地面（冰牆：碎片 3）
//         │                                   └→ 左邊的門：繞回 w4_3 中段（單向）
//         └─（高台的門）→ w4_3_spire 冰宮塔 ─┬→ 塔頂 → w4_3_end 高台
//                                          └→ 塔中間 → w4_3_room 珍珠房（碎片 2）→ 水流迷宮深處
function w4_3() {
  const L = W4('w4_3', 118)
  L.snow(0, 117, G)
  // 潟湖 A：順流 + 海底礁柱
  lagoon(L, 12, 44)
  L.current(13, 43, G, FLOOR - 1, 'right')
  reef(L, 22, 23, 20, FLOOR - 1)
  reef(L, 34, 35, 20, FLOOR - 1)
  // 潟湖 B + 上升水流的豎井，井口接右邊的高台
  lagoon(L, 58, 77)
  L.snow(70, 71, 6, 17)
  flood(L, 72, 77, 6, 17)
  L.snow(78, 92, 6, 17)
  L.current(72, 77, 6, FLOOR - 1, 'up')
  // 高台右邊往下的平台（想走地面的門就下去，也爬得回來）
  L.plat(93, 96, 14)
  L.plat(98, 101, 10)
  L.snow(110, 117, 0, G - 1)

  L.start(3, G - 1)
  L.hint('current3', '水流還會往上！順著上升水流游進豎井，一口氣升到頂。', 46, 57, G - 6, G - 1)
  L.hint('w4fork', '這扇門通往冰宮塔；再往右跳下去，地面的門通往水流迷宮。', 79, 92, 1, 5)
  L.stars(5, G - 2, 4)
  L.enemy('seal', 8, G - 1)
  L.stars(14, 20, 6)
  L.enemy('spikyUrchin', 18, FLOOR - 1)
  L.enemy('umbrellaJelly', 28, 21)
  L.enemy('electricEel', 30, FLOOR - 1)
  L.stars(26, 19, 6)
  L.shard(1, 40, FLOOR - 1)
  L.checkpoint(48, G - 1)
  L.start(51, G - 1, 'loop') // 水流迷宮的回頭路從這裡出來（單向）
  L.fish(55, G - 1)
  L.stars(60, 21, 6)
  L.enemy('spikyUrchin', 64, FLOOR - 1)
  L.stars(75, 20, 4, 0, -4)
  L.checkpoint(80, 5)
  L.link(88, 5, 'w4_3_spire')
  L.stars(98, 8, 4)
  L.enemy('snowSprite', 97, G - 1)
  L.link(105, G - 1, 'w4_3_rapids')
  return L
}

function w4_3_rapids() {
  const L = cave('w4_3_rapids', 76, 46)
  // A 層（往右）：左洞、右洞兩條往下的路
  L.clear(2, 72, 4, 9)
  flood(L, 12, 72, 10, 14)
  flood(L, 28, 34, 15, 21)
  flood(L, 66, 72, 15, 21)
  // B 層：中間不通。左半 = 回頭路；右半 = 往下
  flood(L, 8, 46, 22, 27)
  L.clear(2, 13, 18, 21)
  flood(L, 50, 72, 22, 27)
  flood(L, 66, 72, 28, 33)
  // B 層右半左端的小氣室（珍珠房的門）
  L.clear(50, 60, 18, 21)
  reef(L, 50, 55, 22, 27)
  // C 層（往左）→ 盡頭的氣室 → 小頭目
  flood(L, 18, 72, 34, 40)
  L.clear(6, 22, 30, 33)
  // 礁石與水流
  reef(L, 44, 46, 4, 10)
  reef(L, 20, 22, 26, 27)
  reef(L, 40, 41, 34, 36)
  reef(L, 54, 55, 38, 40)
  L.current(14, 64, 10, 14, 'right')
  L.current(12, 27, 22, 27, 'left')
  L.current(66, 72, 15, 33, 'down')
  L.current(24, 64, 34, 40, 'left')

  L.link(5, 9, 'w4_3')
  L.door(4, 21, 'w4_3', 'loop', 'to_w4_3_loop', '？')
  L.link(52, 21, 'w4_3_room')
  L.link(9, 33, 'w4_3_boss', { label: '頭目' })
  L.stars(14, 12, 8)
  L.enemy('umbrellaJelly', 38, 13)
  L.enemy('spikyUrchin', 52, 14)
  L.stars(50, 12, 6)
  L.enemy('electricEel', 60, 14)
  L.stars(31, 17, 3, 0, 2)
  L.enemy('spikyUrchin', 34, 27)
  L.stars(12, 24, 6)
  L.fish(42, 26)
  L.stars(69, 17, 5, 0, 3)
  L.enemy('umbrellaJelly', 62, 26)
  L.enemy('spikyUrchin', 62, 40)
  L.enemy('electricEel', 48, 40)
  L.stars(44, 38, 8)
  L.enemy('umbrellaJelly', 30, 38)
  L.stars(24, 36, 6)
  L.fish(13, 33)
  return L
}

function w4_3_spire() {
  const L = cave('w4_3_spire', 44, 64)
  // 底層：水池 → 上升水流的豎井 → 第二層
  L.clear(2, 31, 46, 55)
  flood(L, 24, 41, 56, 60)
  flood(L, 34, 41, 44, 55)
  L.current(34, 41, 44, 60, 'up')
  // 第二層：往左走平台上去
  L.clear(2, 41, 36, 43)
  L.clear(2, 9, 30, 35)
  L.plat(3, 7, 39)
  L.plat(3, 7, 34)
  // 第三層：水池 → 第二道上升水流 → 塔頂
  L.clear(2, 31, 20, 29)
  flood(L, 24, 41, 30, 33)
  flood(L, 34, 41, 16, 29)
  L.current(34, 41, 16, 33, 'up')
  L.clear(2, 41, 5, 15)

  L.link(5, 55, 'w4_3')
  L.link(14, 29, 'w4_3_room', { label: '？' })
  L.link(6, 15, 'w4_3_end')
  L.enemy('seal', 16, 55)
  L.stars(8, 54, 6)
  L.enemy('spikyUrchin', 29, 60)
  L.stars(26, 58, 6)
  L.stars(37, 54, 5, 0, -2)
  L.enemy('snowSprite', 22, 43)
  L.stars(14, 42, 8)
  L.fish(28, 43)
  L.checkpoint(18, 29)
  L.enemy('umbrellaJelly', 28, 32)
  L.stars(37, 28, 5, 0, -2)
  L.enemy('snowSprite', 20, 15)
  L.stars(12, 13, 10)
  L.fish(30, 15)
  return L
}

function w4_3_room() {
  const L = W4('w4_3_room', 34, 20)
  L.snow(0, 33, 12)
  L.snow(0, 0, 0, 11)
  L.snow(33, 33, 0, 11)
  flood(L, 9, 24, 12, 17) // 珍珠池
  L.link(4, 11, 'w4_3_spire')
  L.link(29, 11, 'w4_3_rapids')
  L.enemy('spikyUrchin', 13, 17)
  L.stars(10, 14, 6)
  L.stars(18, 14, 6)
  L.shard(2, 20, 17)
  L.fish(26, 11)
  return L
}

function w4_3_end() {
  const L = W4('w4_3_end', 104)
  L.snow(0, 103, G)
  L.snow(0, 14, 9, 10) // 塔頂出來的高台
  L.plat(19, 23, 12)
  // 冰牆小屋：碎片 3
  L.snow(36, 47, G - 5, G - 1)
  L.clear(36, 45, G - 4, G - 1)
  L.iceWall(36, 37, G - 4, G - 1)
  // 兩片錯開的潮汐盆地 + 逆流的潟湖
  basin(L, 54, 62, 0)
  basin(L, 65, 73, 5)
  lagoon(L, 78, 92)
  L.current(79, 91, G, FLOOR - 1, 'left')

  L.link(4, G - 1, 'w4_3_boss')
  L.link(4, 8, 'w4_3_spire')
  L.hint('fire3', '又是一面冰牆！附近的火苗雞可以給你火焰帽。', 18, 35, G - 6, G - 1)
  L.fish(10, 8)
  L.stars(19, 10, 5)
  L.enemy('fireChick', 24, G - 1)
  L.enemy('seal', 31, G - 1)
  L.shard(3, 43, G - 2)
  L.stars(39, G - 2, 3)
  L.stars(37, G - 7, 9)
  L.checkpoint(51, G - 1)
  L.stars(56, FLOOR - 1, 5)
  L.enemy('spikyUrchin', 69, FLOOR - 1)
  L.stars(67, 20, 5)
  L.checkpoint(76, G - 1)
  L.enemy('umbrellaJelly', 85, 21)
  L.stars(81, 20, 8)
  L.goal(98, G - 1)
  return L
}

// ═════════════════════════ W4-BOSS：鮟鱇燈籠王 ═════════════════════════
function w4_boss() {
  const L = W4('w4_boss', 40, 24)
  L.snow(0, 39, 20)
  L.snow(0, 0, 0, 19)
  L.snow(39, 39, 0, 19)
  L.plat(5, 10, 17)
  L.plat(29, 34, 17)
  L.start(4, 19)
  L.boss('anglerKing', 31, 19)
  L.fish(18, 19)
  L.fish(22, 19)
  return L
}

saveAll([
  w4_1,
  w4_1_reef,
  w4_1_grotto,
  w4_1_end,
  w4_2,
  w4_2_tidal,
  w4_2_cellar,
  w4_2_well,
  () => captain('w4_2_boss', 'w4_2_well', 'w4_2_end'),
  w4_2_end,
  w4_3,
  w4_3_rapids,
  w4_3_spire,
  w4_3_room,
  () => captain('w4_3_boss', 'w4_3_rapids', 'w4_3_end'),
  w4_3_end,
  w4_boss,
])
