// 產生 W4 珊瑚冰宮的 Tiled 地圖（public/levels/w4_*.tmj）。
// 用法：node scripts/gen_w4_levels.mjs [--ascii]
// 地圖以「格」（16px）描述，輸出標準 .tmj；圖塊集用 coral（順序與 snow 相同，珊瑚地 = ground 圖層）。
// 規範見 docs/LEVEL_GUIDE.md；W4 新機制：游泳（water 圖層）、水流（current）、潮汐升降（tide）。
import { Level } from './levelLib.mjs'

const H = 28
const G = 18 // 一般地面頂列（也是潟湖水面）
const FLOOR = 24 // 潟湖底（水深 = FLOOR - G = 6 格）
const W4 = (name, w, h = H) => new Level(name, w, h, 'reef', 'coral')

/** 靜止的潟湖：[c1,c2] 欄、水面和地面齊平（G 列），水深到 floor 列上方。 */
function lagoon(L, c1, c2, floor = FLOOR) {
  L.clear(c1, c2, G, floor - 1)
  L.pool(c1, c2, G, floor - 1)
}

/** 潮汐盆地：和潟湖一樣挖出盆地，但水體由 tide 物件管（高潮和地面齊平、低潮完全退乾）。 */
function basin(L, c1, c2, drop, phase = 0, floor = FLOOR) {
  L.clear(c1, c2, G, floor - 1)
  L.tide(c1, c2, G, floor - 1, drop, phase)
}

/** 小山丘裡的密室：丘頂 row=14、中間挖出 3 格高的隧道，入口被冰牆擋住（要火焰帽燒）。 */
function fireNook(L, from, to, shardCol) {
  L.snow(from, to, 14, 17)
  L.clear(from, to - 2, 15, 17)
  L.iceWall(from + 2, from + 3, 15, 17)
  L.shard(3, shardCol, 16)
  L.stars(from + 5, 16, 2)
}

// ═════════════════════════ W4-1：珊瑚潟湖（游泳與水流） ═════════════════════════
function w4_1() {
  const L = W4('w4_1', 200)
  L.snow(0, 199, G)
  L.start(3, G - 1)

  // 潟湖 A（靜水）：學游泳
  lagoon(L, 14, 44)
  L.snow(28, 29, 21, FLOOR - 1) // 海底礁柱
  // 潟湖 B（順流）：水流往右推，海底洞穴藏著碎片 2
  lagoon(L, 59, 100)
  L.clear(70, 74, FLOOR, FLOOR + 2)
  L.pool(70, 74, FLOOR, FLOOR + 2)
  L.current(61, 96, G, FLOOR - 1, 'right')
  // 潟湖 C（逆流）：要頂著水流游過去，礁柱可以躲一下
  lagoon(L, 113, 150)
  L.snow(122, 124, 22, FLOOR - 1)
  L.snow(134, 136, 21, FLOOR - 1)
  L.current(115, 148, G, FLOOR - 1, 'left')
  fireNook(L, 168, 178, 174)

  L.hint(
    'swim1',
    '前面是水！在水裡 ← → 游動，按住 {up}（或 {jump}）上浮、{down} 下潛；游出水面會自動躍起。',
    6,
    13,
    G - 6,
    G - 1,
  )
  L.hint(
    'current1',
    '水裡的小泡泡是水流，會把你往同一個方向推。順流省力，逆流就要多游一點。',
    52,
    58,
    G - 6,
    G - 1,
  )
  L.hint(
    'urchin1',
    '紅刺的海膽不能套，碰到會受傷。用星星子彈打，或從上面游過去。',
    14,
    20,
    G - 6,
    G - 1,
  )
  L.hint('current2', '這一段是逆流！貼著海底的礁柱後面可以喘口氣。', 106, 112, G - 6, G - 1)
  L.hint(
    'fire1',
    '前面的冰牆要火焰才燒得掉：套住火苗雞、按 {down} 吸收，再按 {action} 噴火。',
    156,
    164,
    G - 6,
    G - 1,
  )

  L.stars(5, G - 2, 4)
  L.enemy('seal', 10, G - 1)
  // 潟湖 A
  L.stars(17, 19, 6)
  L.enemy('spikyUrchin', 22, FLOOR - 1)
  L.enemy('umbrellaJelly', 36, 21)
  L.stars(30, 19, 4, 1)
  L.shard(1, 40, FLOOR - 1)
  L.enemy('spikyUrchin', 34, FLOOR - 1)
  L.fish(31, 20)
  // 小島
  L.stars(46, G - 2, 4)
  L.checkpoint(52, G - 1)
  L.fish(55, G - 1)
  // 潟湖 B：順流，星星排成一條路
  L.stars(62, 20, 10)
  L.enemy('electricEel', 80, FLOOR - 1)
  L.enemy('umbrellaJelly', 88, 21)
  L.shard(2, 72, FLOOR + 2)
  L.stars(72, FLOOR, 2, 0, 1)
  L.stars(92, 20, 5)
  // 小島
  L.checkpoint(106, G - 1)
  L.fish(108, G - 1)
  L.enemy('snowSprite', 109, G - 1)
  // 潟湖 C：逆流
  L.stars(116, 20, 8)
  L.enemy('spikyUrchin', 128, FLOOR - 1)
  L.enemy('umbrellaJelly', 130, 20)
  L.stars(126, 19, 4)
  L.enemy('electricEel', 142, FLOOR - 1)
  L.stars(140, 20, 6)
  L.enemy('umbrellaJelly', 146, 21)
  // 終點前
  L.checkpoint(154, G - 1)
  L.fish(156, G - 1)
  L.enemy('fireChick', 162, G - 1)
  L.stars(183, G - 2, 5)
  L.enemy('seal', 188, G - 1)
  L.goal(195, G - 1)
  return L
}

// ═════════════════════════ W4-2：潮汐洞窟（潮汐升降） ═════════════════════════
function w4_2() {
  const L = W4('w4_2', 220)
  L.snow(0, 219, G)
  L.start(3, G - 1)

  // 盆地 A：高潮和地面齊平、低潮完全退乾，海底走得過去
  basin(L, 12, 40, 6, 0)
  L.plat(26, 29, 21)
  // 深坑 B：和 A 相反的潮位，低潮時掉進去要等水漲才好出來
  basin(L, 53, 68, 6, 5)
  // 潮汐電梯：潟湖 → 隧道 → 豎井。井底在低潮時是乾的，要等漲潮游上去
  lagoon(L, 81, 100)
  L.snow(101, 103, 4, 21) // 隔牆（22–23 列是隧道）
  L.clear(101, 103, 22, FLOOR - 1)
  L.pool(101, 103, 22, FLOOR - 1)
  L.clear(104, 109, 4, FLOOR - 1)
  L.tide(104, 109, 4, FLOOR - 1, 20, 0)
  L.snow(110, 126, 4, 17) // 井口右邊的高台（落下去就回到地面）
  L.clear(101, 103, 10, 11) // 左牆裡的小壁龕（碎片 2）
  fireNook(L, 190, 200, 196)

  L.hint(
    'tide1',
    '這片水會漲退！高潮時水面和地面齊平，低潮時退到乾，可以走在海底。',
    4,
    11,
    G - 6,
    G - 1,
  )
  L.hint('tide2', '掉進坑裡別慌：等下一次漲潮，游上來就好。', 46, 52, G - 6, G - 1)
  L.hint(
    'tide3',
    '潮汐電梯：井底乾的時候先等著，漲潮了就往上游，在退潮前爬到頂！',
    94,
    100,
    G - 6,
    G - 1,
  )
  L.hint(
    'fire2',
    '前面的冰牆要火焰才燒得掉：套住火苗雞、按 {down} 吸收，再按 {action} 噴火。',
    176,
    184,
    G - 6,
    G - 1,
  )

  L.stars(5, G - 2, 4)
  // 盆地 A
  L.stars(14, FLOOR - 1, 6)
  L.enemy('spikyUrchin', 20, FLOOR - 1)
  L.fish(27, 20)
  L.enemy('spikyUrchin', 34, FLOOR - 1)
  L.stars(36, 22, 3)
  L.enemy('umbrellaJelly', 32, 20)
  // 小島
  L.checkpoint(46, G - 1)
  L.stars(48, G - 2, 3)
  // 深坑 B
  L.shard(1, 60, FLOOR - 1)
  L.enemy('spikyUrchin', 56, FLOOR - 1)
  L.stars(62, 20, 4)
  L.enemy('electricEel', 66, FLOOR - 1)
  // 陸地
  L.checkpoint(74, G - 1)
  L.fish(76, G - 1)
  L.enemy('snowSprite', 78, G - 1)
  // 潟湖 + 隧道 + 豎井
  L.stars(83, 20, 8)
  L.enemy('electricEel', 92, FLOOR - 1)
  L.stars(94, 22, 4)
  L.stars(105, FLOOR - 1, 3)
  L.enemy('umbrellaJelly', 107, 14)
  L.stars(104, 8, 8, 0, 2)
  L.shard(2, 102, 11)
  L.stars(112, 3, 6)
  L.checkpoint(122, 3)
  L.arc(128, 3, 6, 1)
  // 落到地面之後
  L.stars(134, G - 2, 4)
  L.enemy('spikyUrchin', 140, G - 1)
  L.fish(144, G - 1)
  L.enemy('seal', 150, G - 1)
  L.stars(150, G - 3, 5)
  L.enemy('spikyUrchin', 158, G - 1)
  L.checkpoint(168, G - 1)
  L.enemy('fireChick', 180, G - 1)
  L.stars(203, G - 2, 5)
  L.enemy('spikyUrchin', 208, G - 1)
  L.goal(215, G - 1)
  return L
}

// ═════════════════════════ W4-3：水流迷宮（水流、潮汐一起來） ═════════════════════════
function w4_3() {
  const L = W4('w4_3', 240)
  L.snow(0, 239, G)
  L.start(3, G - 1)

  // 潟湖 A：順流 + 海底礁柱與敵人，碎片 1 放在礁柱頂
  lagoon(L, 12, 55)
  L.snow(22, 23, 20, FLOOR - 1)
  L.snow(34, 35, 19, FLOOR - 1)
  L.snow(44, 45, 21, FLOOR - 1)
  L.current(13, 54, G, FLOOR - 1, 'right')
  // 潟湖 B + 上升水流的豎井（頂端有平台，碎片 2 在左牆頂）
  lagoon(L, 63, 78)
  L.clear(73, 78, 4, G - 1)
  L.pool(73, 78, 4, G - 1)
  L.snow(71, 72, 4, 17) // 豎井左牆（水面上）
  L.snow(79, 95, 4, 17) // 豎井右邊的高台
  L.current(73, 78, 4, FLOOR - 1, 'up')
  // 三個潮汐盆地，潮位錯開
  basin(L, 126, 135, 6, 0)
  basin(L, 138, 147, 6, 3)
  basin(L, 150, 159, 6, 6)
  // 逆流峽谷：一路有電電鰻
  lagoon(L, 166, 200)
  L.current(168, 198, G, FLOOR - 1, 'left')
  L.snow(178, 179, 22, FLOOR - 1)
  L.snow(188, 189, 21, FLOOR - 1)
  fireNook(L, 212, 222, 218)

  L.hint('current3', '水流還會往上！順著上升水流游進豎井，一口氣升到頂。', 58, 62, G - 6, G - 1)
  L.hint('tide4', '三片潮汐盆地的潮位是錯開的：看水位，挑好走的那一片過。', 118, 125, G - 6, G - 1)
  L.hint(
    'fire3',
    '前面的冰牆要火焰才燒得掉：套住火苗雞、按 {down} 吸收，再按 {action} 噴火。',
    200,
    208,
    G - 6,
    G - 1,
  )

  L.stars(5, G - 2, 4)
  L.enemy('seal', 8, G - 1)
  // 潟湖 A
  L.stars(14, 20, 8)
  L.shard(1, 22, 19)
  L.enemy('spikyUrchin', 18, FLOOR - 1)
  L.enemy('umbrellaJelly', 28, 21)
  L.stars(26, 19, 6)
  L.enemy('electricEel', 40, FLOOR - 1)
  L.enemy('spikyUrchin', 50, FLOOR - 1)
  L.enemy('umbrellaJelly', 46, 20)
  // 小島
  L.checkpoint(58, G - 1)
  L.fish(60, G - 1)
  // 潟湖 B + 豎井
  L.stars(64, 21, 6)
  L.enemy('spikyUrchin', 68, FLOOR - 1)
  L.stars(74, 20, 5, 0, -4)
  L.shard(2, 71, 3)
  L.stars(82, 3, 8)
  L.checkpoint(92, 3)
  // 落到地面
  L.arc(98, 3, 7, 0)
  L.stars(106, G - 2, 5)
  L.enemy('seal', 108, G - 1)
  L.enemy('snowSprite', 114, G - 1)
  L.checkpoint(116, G - 1)
  L.fish(120, G - 1)
  // 盆地
  L.stars(128, FLOOR - 1, 5)
  L.enemy('spikyUrchin', 130, FLOOR - 1)
  L.stars(140, FLOOR - 1, 5)
  L.enemy('spikyUrchin', 143, FLOOR - 1)
  L.stars(152, FLOOR - 1, 5)
  L.enemy('electricEel', 156, FLOOR - 1)
  L.enemy('umbrellaJelly', 144, 19)
  L.checkpoint(162, G - 1)
  L.fish(164, G - 1)
  // 逆流峽谷
  L.stars(168, 20, 8)
  L.enemy('electricEel', 172, FLOOR - 1)
  L.enemy('umbrellaJelly', 182, 20)
  L.enemy('electricEel', 184, FLOOR - 1)
  L.stars(182, 19, 5)
  L.enemy('spikyUrchin', 192, FLOOR - 1)
  L.enemy('umbrellaJelly', 194, 20)
  L.checkpoint(204, G - 1)
  L.enemy('fireChick', 206, G - 1)
  L.stars(226, G - 2, 5)
  L.enemy('spikyUrchin', 230, G - 1)
  L.goal(236, G - 1)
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

for (const make of [w4_1, w4_2, w4_3, w4_boss]) {
  const level = make()
  level.save()
  if (process.argv.includes('--ascii')) {
    console.log(`\n=== ${level.name} (${level.w}×${level.h}) ===`)
    console.log(level.ascii())
  }
}
console.log('已輸出：w4_1 w4_2 w4_3 w4_boss')
