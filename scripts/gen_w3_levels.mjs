// 產生 W3 極光森林的 Tiled 地圖（public/levels/w3_*.tmj）。
// 用法：node scripts/gen_w3_levels.mjs [--ascii]
// 地圖以「格」（16px）描述，輸出標準 .tmj；圖塊集用 forest（順序與 snow 相同，苔地 = ground 圖層）。
// 規範見 docs/LEVEL_GUIDE.md；W3 新機制：強風（wind）、藤蔓（vine）、黑暗與燈籠（dark + lantern）。
// 每一關 = 好幾張地圖用門接起來（路線圖見 docs/GAME_DESIGN.md §7.12）。
import { captainRoom, Level, saveAll } from './levelLib.mjs'

const H = 24
const G = 18 // 一般地面頂列
const W3 = (name, w, h = H) => new Level(name, w, h, 'forest', 'forest')
const cave = (name, w, h, dark = 0) => W3(name, w, h).cave(dark)
const captain = (name, back, onward) => captainRoom(W3(name, 40), 'beaverCaptain', back, onward)

/**
 * 藤蔓上的高台：左邊 plat + 藤蔓、右邊接實心台。
 * 藤蔓掛在 vineCol，頂端是 row 這一列的單向平台（玩家爬到頂會翻上去落在平台上，再走上實心台）。
 */
function vineWall(L, vineCol, solidFrom, solidTo, row) {
  L.plat(vineCol, solidFrom - 1, row)
  L.snow(solidFrom, solidTo, row)
  L.vine(vineCol, row, G - 1)
}

/** 掛在平台下的藤蔓：平台 [col1,col2] 在 row 列，藤蔓在 vineCol、往下到 floor 列的地面。 */
function vinePlat(L, vineCol, col1, col2, row, floor) {
  L.plat(col1, col2, row)
  L.vine(vineCol, row, floor - 1)
}

const lanterns = (L, spots) => spots.forEach(([c, r]) => L.lantern(c, r))

// ═════════════════════════ W3-1：藤蔓與強風 ═════════════════════════
//   w3_1 ─┬─（地面的門）→ w3_1_hollow 大樹洞，沿藤蔓往上爬（木樁後：碎片 3）─┬→ w3_1_end 終點
//         └─（藤蔓上的門）→ w3_1_canopy 起風的樹冠（碎片 2）─────────────────┘
//                              └ 掉下去 → 走門繞回 w3_1
function w3_1() {
  const L = W3('w3_1', 118)
  L.snow(0, 51, G)
  // 順風的 6 格深谷（52–57）
  L.snow(58, 117, G)
  vineWall(L, 18, 20, 28, 12) // 藤蔓高台（碎片 1）
  L.wind(50, 60, 8, G - 1, 1)
  // 岔路：地面的門 / 藤蔓上的門；右邊是頂到天的樹幹
  vinePlat(L, 88, 88, 100, 9, G)
  L.snow(110, 117, 0, G - 1)

  L.start(3, G - 1)
  L.hint(
    'vine1',
    '藤蔓！靠近按住 {up} 抓住，{up} {down} 上下爬，爬到頂會自己翻上去。{jump} 或 ← → 可以放手。',
    12,
    17,
    G - 6,
    G - 1,
  )
  L.hint(
    'wind1',
    '強風會推著你走！風停的空檔（落葉飄起來的時候）是過谷的好時機。',
    44,
    49,
    G - 6,
    G - 1,
  )
  L.hint(
    'w3fork',
    '藤蔓上面有一扇門，地面也有一扇。樹冠風很大，樹洞比較安全！',
    80,
    87,
    G - 6,
    G - 1,
  )

  L.stars(8, G - 2, 4)
  L.enemy('whirlBat', 14, G - 6)
  L.stars(21, 10, 3)
  L.shard(1, 25, 11)
  L.enemy('spikyCaterpillar', 38, G - 1)
  L.stars(34, G - 4, 6)
  L.arc(52, G - 3, 6, G - 7)
  L.checkpoint(61, G - 1)
  L.start(64, G - 1, 'fall') // 從樹冠掉下來繞回這裡（單向）
  L.enemy('spikyCaterpillar', 72, G - 1)
  L.enemy('whirlBat', 80, G - 7)
  L.stars(70, G - 4, 6)
  L.fish(76, G - 1)
  L.stars(90, 7, 5)
  L.link(98, 8, 'w3_1_canopy')
  L.stars(94, G - 2, 5)
  L.link(105, G - 1, 'w3_1_hollow')
  return L
}

function w3_1_hollow() {
  const L = cave('w3_1_hollow', 58, 46)
  L.clear(2, 45, 3, 41)
  // 一層一層往上：每層的開口都掛著藤蔓
  L.snow(2, 38, 32, 33)
  vinePlat(L, 42, 39, 45, 32, 42)
  L.snow(9, 45, 21, 22)
  vinePlat(L, 5, 2, 8, 21, 32)
  L.snow(2, 38, 11, 12)
  vinePlat(L, 42, 39, 45, 11, 21)
  // 木樁後面的小房間：碎片 3
  L.clear(46, 55, 17, 20)
  L.block('stake', 46, 46, 17, 20)

  L.link(4, 41, 'w3_1')
  L.link(6, 10, 'w3_1_end')
  L.hint(
    'stake',
    '木樁擋路！套住海狸工頭、按 {down} 吸收，戴上工地帽按 {action} 重擊就能打壞。',
    24,
    38,
    15,
    20,
  )
  L.enemy('spikyCaterpillar', 24, 41)
  L.enemy('whirlBat', 18, 37)
  L.enemy('spikyCaterpillar', 24, 31)
  L.enemy('whirlBat', 30, 27)
  L.enemy('beaverForeman', 28, 20)
  L.enemy('spikyCaterpillar', 22, 10)
  L.stars(10, 40, 6)
  L.stars(14, 30, 6)
  L.stars(14, 19, 6)
  L.stars(26, 9, 6)
  L.stars(42, 36, 3, 0, -1)
  L.stars(5, 28, 3, 0, -1)
  L.fish(36, 41)
  L.checkpoint(12, 20)
  L.shard(3, 53, 19)
  L.stars(49, 19, 3)
  return L
}

function w3_1_canopy() {
  const L = W3('w3_1_canopy', 88, 30)
  L.snow(0, 87, 26) // 掉下來也有地面，從門繞回岔路
  L.snow(0, 9, 14, 16)
  L.plat(13, 17, 13)
  L.plat(22, 26, 12)
  L.plat(32, 36, 11)
  L.wind(18, 34, 3, 12, 1) // 順風
  L.plat(42, 47, 12)
  // 中間的樹幹：藤蔓通往更高的枝頭（碎片 2）
  L.snow(50, 57, 14, 15)
  vinePlat(L, 53, 51, 56, 6, 14)
  L.plat(62, 66, 12)
  L.plat(70, 73, 10)
  L.wind(58, 74, 3, 12, -1) // 逆風
  L.snow(76, 87, 9, 11)

  L.link(4, 13, 'w3_1')
  L.link(82, 8, 'w3_1_end')
  L.door(44, 25, 'w3_1', 'fall', 'to_w3_1_fall', '回頭路')
  L.hint('wind2', '前面是逆風！跳之前先等風停，或用拍翅撐過去。', 50, 57, 7, 13)
  L.arc(13, 11, 5, 9)
  L.stars(22, 10, 5)
  L.stars(32, 9, 5)
  L.stars(42, 10, 6)
  L.shard(2, 55, 4)
  L.stars(62, 10, 5)
  L.enemy('whirlBat', 40, 7)
  L.fish(78, 8)
  L.stars(12, 25, 6)
  L.enemy('spikyCaterpillar', 28, 25)
  L.fish(70, 25)
  return L
}

function w3_1_end() {
  const L = W3('w3_1_end', 84)
  L.snow(0, 35, G)
  L.snow(0, 12, 9, 10) // 樹冠出來的高台
  L.plat(18, 22, 12)
  // 逆風的 5 格深谷，谷中有一塊小平台可以救命
  L.plat(37, 39, 16)
  L.snow(41, 83, G)
  L.wind(32, 44, 8, G - 1, -1)
  L.link(4, 8, 'w3_1_canopy')
  L.link(4, G - 1, 'w3_1_hollow')
  L.fish(9, 8)
  L.stars(18, 10, 5)
  L.enemy('spikyCaterpillar', 22, G - 1)
  L.checkpoint(29, G - 1)
  L.arc(36, G - 3, 5, G - 7)
  L.checkpoint(46, G - 1)
  L.enemy('beaverForeman', 56, G - 1)
  L.enemy('whirlBat', 64, G - 7)
  L.stars(52, G - 4, 10)
  L.goal(78, G - 1)
  return L
}

// ═════════════════════════ W3-2：黑暗迷宮，帶火回來燒冰牆 ═════════════════════════
//   w3_2 ─┬─（地面的門）→ w3_2_maze 黑暗迷宮 ─┬→ 右下：w3_2_boss 海狸大隊長 → w3_2_end 高台
//         │        ↑                         └→ 左下：w3_2_den 火苗雞窩（碎片 2）
//         │        └──────── 帶著火焰帽繞回來（單向）────┘
//         └─（冰牆後面的門）→ w3_2_shrine 螢光祠堂（碎片 3）→ w3_2_end 地面
function w3_2() {
  const L = W3('w3_2', 116)
  L.dark = 78
  L.snow(0, 115, G)
  vineWall(L, 36, 38, 41, 8) // 必經的藤蔓高牆（黑暗中要靠燈籠找路）
  // 右邊的山壁：冰牆擋住的門
  L.snow(90, 115, 0, G - 1)
  L.clear(90, 106, 14, G - 1)
  L.iceWall(90, 91, 14, G - 1)

  L.start(3, G - 1)
  L.hint(
    'dark1',
    '森林裡好黑！碰到燈籠就會點亮。戴上火焰帽，自己身邊也會更亮。',
    2,
    10,
    G - 6,
    G - 1,
  )
  L.hint(
    'ice3',
    '冰牆後面有一扇門！要火焰才燒得開……先進旁邊的門，去迷宮裡找火苗雞吧。',
    78,
    89,
    G - 6,
    G - 1,
  )
  lanterns(L, [
    [6, G - 2],
    [20, G - 2],
    [33, G - 2],
    [40, 6],
    [48, G - 2],
    [62, G - 2],
    [80, G - 2],
    [96, G - 2],
  ])
  L.stars(9, G - 2, 4)
  L.enemy('spikyCaterpillar', 26, G - 1)
  L.enemy('whirlBat', 18, G - 7)
  L.stars(22, G - 4, 5)
  L.stars(38, 6, 2)
  L.checkpoint(46, G - 1)
  L.shard(1, 55, G - 1)
  L.enemy('spikyCaterpillar', 58, G - 1)
  L.enemy('beaverForeman', 66, G - 1)
  L.stars(62, G - 4, 6)
  L.fish(70, G - 1)
  L.checkpoint(73, G - 1)
  L.link(76, G - 1, 'w3_2_maze')
  L.start(84, G - 1, 'fire') // 從火苗雞窩繞回來（單向）
  L.link(103, G - 1, 'w3_2_shrine')
  return L
}

function w3_2_maze() {
  const L = cave('w3_2_maze', 60, 40, 78)
  // 上層兩個洞：左邊的洞通往左下角，右邊的洞通往右下角，下層中間不通
  L.clear(2, 56, 4, 9)
  L.clear(18, 24, 10, 15)
  L.clear(50, 56, 10, 15)
  L.clear(2, 26, 16, 21)
  L.clear(33, 56, 16, 21)
  L.clear(2, 8, 22, 27)
  L.clear(33, 39, 22, 27)
  L.clear(2, 27, 28, 33)
  L.clear(33, 56, 28, 33)
  // 往回爬的藤蔓
  vinePlat(L, 20, 18, 21, 10, 22)
  vinePlat(L, 53, 53, 56, 10, 22)
  vinePlat(L, 4, 2, 5, 22, 34)
  vinePlat(L, 36, 36, 39, 22, 34)
  L.snow(34, 37, 8, 9)

  L.link(4, 9, 'w3_2')
  L.link(23, 33, 'w3_2_den', { label: '？' })
  L.link(50, 33, 'w3_2_boss', { label: '頭目' })
  lanterns(L, [
    [8, 7],
    [22, 7],
    [46, 7],
    [14, 19],
    [51, 13],
    [42, 19],
    [6, 25],
    [38, 25],
    [16, 31],
    [46, 31],
  ])
  L.enemy('spikyCaterpillar', 30, 9)
  L.enemy('whirlBat', 42, 6)
  L.enemy('spikyCaterpillar', 12, 21)
  L.enemy('beaverForeman', 46, 21)
  L.enemy('spikyCaterpillar', 14, 33)
  L.enemy('spikyCaterpillar', 42, 33)
  L.stars(10, 8, 6)
  L.stars(39, 8, 6)
  L.stars(11, 20, 5)
  L.stars(42, 20, 5)
  L.stars(9, 32, 6)
  L.stars(42, 32, 5)
  L.fish(25, 21)
  L.fish(55, 33)
  return L
}

function w3_2_den() {
  const L = cave('w3_2_den', 48, 26, 60)
  L.clear(2, 45, 4, 20)
  L.snow(24, 45, 11, 12) // 樓上（碎片 2）
  vinePlat(L, 21, 20, 23, 11, 21)
  L.snow(34, 36, 9, 10)

  L.link(4, 20, 'w3_2_maze')
  L.door(42, 20, 'w3_2', 'fire', 'to_w3_2_fire', '回頭路')
  L.hint(
    'fire1',
    '火苗雞的窩！套住牠、按 {down} 吸收，就有火焰帽。帶著火回去燒開冰牆吧！',
    8,
    19,
    14,
    20,
  )
  lanterns(L, [
    [8, 18],
    [20, 18],
    [34, 18],
    [28, 8],
    [42, 7],
  ])
  L.enemy('fireChick', 16, 20)
  L.enemy('fireChick', 32, 20)
  L.enemy('whirlBat', 12, 12)
  L.enemy('spikyCaterpillar', 29, 10)
  L.stars(10, 19, 5)
  L.stars(26, 19, 6)
  L.stars(25, 9, 5)
  L.shard(2, 42, 9)
  L.fish(38, 10)
  return L
}

function w3_2_shrine() {
  const L = cave('w3_2_shrine', 66, 26, 50)
  L.clear(2, 63, 6, 19)
  // 中間的祭壇：爬藤蔓上去，再從另一邊下來
  L.snow(26, 38, 11, 19)
  vinePlat(L, 24, 23, 25, 11, 20)
  L.plat(41, 45, 15)

  L.link(4, 19, 'w3_2')
  // 單向：打贏小頭目的人不能從終點那邊繞進來拿碎片 3
  L.door(60, 19, 'w3_2_end', 'from_w3_2_shrine', 'to_w3_2_end')
  lanterns(L, [
    [8, 17],
    [20, 17],
    [29, 9],
    [35, 9],
    [48, 17],
    [58, 17],
  ])
  L.stars(10, 18, 6)
  L.enemy('spikyCaterpillar', 16, 19)
  L.enemy('whirlBat', 48, 12)
  L.shard(3, 32, 9)
  L.stars(41, 13, 5)
  L.enemy('beaverForeman', 52, 19)
  L.fish(56, 19)
  return L
}

function w3_2_end() {
  const L = W3('w3_2_end', 88)
  L.dark = 60
  L.snow(0, 40, G)
  L.snow(0, 14, 9, 10) // 打贏小頭目從高處出來：多一排星星和魚乾
  L.plat(20, 25, 9)
  // 5 格深谷（41–45）：兩側各有燈籠
  L.snow(46, 87, G)
  L.start(4, G - 1, 'from_w3_2_shrine')
  L.link(4, 8, 'w3_2_boss')
  L.hint('dark2', '深谷在黑暗中很難看見，先到燈籠旁邊再跳。', 28, 37, G - 6, G - 1)
  lanterns(L, [
    [8, G - 2],
    [12, 7],
    [23, 7],
    [38, G - 2],
    [48, G - 2],
    [62, G - 2],
    [78, G - 2],
  ])
  L.fish(9, 8)
  L.stars(20, 7, 3)
  L.enemy('spikyCaterpillar', 24, G - 1)
  L.stars(16, G - 4, 6)
  L.checkpoint(34, G - 1)
  L.arc(41, G - 2, 5, G - 6)
  L.checkpoint(51, G - 1)
  L.enemy('spikyCaterpillar', 60, G - 1)
  L.enemy('whirlBat', 68, G - 7)
  L.stars(56, G - 4, 8)
  L.goal(82, G - 1)
  return L
}

// ═════════════════════════ W3-3：兩條路在森林之心會合，再分開 ═════════════════════════
//   w3_3 ─┬─（藤蔓上的門）→ w3_3_canopy 風暴樹冠（碎片 2）─┐            ┌→ 往上爬 ─────→ w3_3_end 高台
//         └─（地面的門）→ w3_3_cavern 樹根地道 ────────────┴→ w3_3_heart ┴→ w3_3_boss 頭目 → w3_3_end 地面
//              ↑            └→ 左邊的門：繞回 w3_3（單向）     森林之心（木樁後：碎片 3）
//              └ 從樹冠掉下去也會繞回來
function w3_3() {
  const L = W3('w3_3', 122)
  L.dark = 55
  L.snow(0, 44, G)
  // 順風 7 格深谷（45–51），谷中有踏腳平台
  L.snow(52, 121, G)
  L.plat(46, 50, 16)
  L.wind(43, 53, 6, G - 1, 1)
  vineWall(L, 24, 26, 30, 9) // 必經高牆
  vinePlat(L, 88, 88, 101, 9, G)
  L.wind(80, 92, 4, G - 1, -1) // 爬藤蔓時也會被風吹
  L.snow(112, 121, 0, G - 1)

  L.start(3, G - 1)
  L.hint(
    'combo1',
    '風和藤蔓一起來：爬藤蔓時風也會推你，握緊藤蔓慢慢爬。上下兩條路會在森林深處會合！',
    74,
    87,
    G - 6,
    G - 1,
  )
  lanterns(L, [
    [6, G - 2],
    [21, G - 2],
    [28, 7],
    [42, G - 2],
    [54, G - 2],
    [70, G - 2],
    [86, G - 2],
    [95, 7],
    [102, G - 2],
  ])
  L.stars(8, G - 2, 4)
  L.enemy('spikyCaterpillar', 14, G - 1)
  L.enemy('whirlBat', 17, G - 8)
  L.stars(26, 7, 2)
  L.checkpoint(37, G - 1)
  L.shard(1, 48, 13)
  L.arc(45, G - 3, 3, G - 5)
  L.checkpoint(56, G - 1)
  L.start(59, G - 1, 'loop') // 樹冠掉下來、地道的回頭路都從這裡出來（單向）
  L.enemy('beaverForeman', 68, G - 1)
  L.stars(62, G - 4, 8)
  L.fish(78, G - 1)
  L.stars(90, 7, 4)
  L.link(98, 8, 'w3_3_canopy')
  L.link(107, G - 1, 'w3_3_cavern')
  return L
}

function w3_3_canopy() {
  const L = W3('w3_3_canopy', 86, 30)
  L.snow(0, 85, 26)
  L.snow(0, 9, 14, 16)
  L.plat(14, 17, 12)
  L.plat(23, 26, 10)
  L.wind(11, 28, 2, 13, -1)
  L.plat(32, 35, 12)
  L.snow(39, 46, 14, 15)
  vinePlat(L, 41, 40, 43, 6, 14)
  L.plat(48, 50, 5) // 枝頭：碎片 2
  L.plat(52, 55, 12)
  L.plat(61, 64, 10)
  L.wind(47, 67, 2, 13, 1)
  L.snow(70, 85, 10, 12)

  L.link(4, 13, 'w3_3')
  L.link(80, 9, 'w3_3_heart')
  L.door(44, 25, 'w3_3', 'loop', 'to_w3_3_loop', '回頭路')
  L.stars(14, 10, 4)
  L.stars(23, 8, 4)
  L.stars(32, 10, 4)
  L.shard(2, 49, 3)
  L.stars(52, 10, 4)
  L.stars(61, 8, 4)
  L.enemy('whirlBat', 30, 6)
  L.enemy('whirlBat', 58, 5)
  L.fish(73, 9)
  L.enemy('spikyCaterpillar', 24, 25)
  L.stars(14, 25, 5)
  L.fish(66, 25)
  return L
}

function w3_3_cavern() {
  const L = cave('w3_3_cavern', 64, 42, 60)
  // A 層（往右）→ 右邊豎井 → B 層（往左）→ 中間的洞 → C 層；B 層走到底是回頭路
  L.clear(2, 58, 4, 9)
  L.clear(52, 58, 10, 17)
  L.clear(2, 58, 18, 23)
  L.clear(24, 30, 24, 31)
  L.clear(10, 61, 32, 37)
  vinePlat(L, 56, 55, 58, 10, 24)
  vinePlat(L, 26, 24, 27, 24, 38)
  L.wind(33, 50, 18, 23, 1) // 地道裡的逆風
  L.snow(26, 30, 8, 9)
  L.snow(42, 45, 36, 37)

  L.link(4, 9, 'w3_3')
  L.door(4, 23, 'w3_3', 'loop', 'to_w3_3_loop', '？')
  L.link(58, 37, 'w3_3_heart')
  lanterns(L, [
    [8, 7],
    [22, 7],
    [40, 7],
    [55, 7],
    [54, 21],
    [38, 21],
    [28, 21],
    [10, 21],
    [28, 35],
    [15, 35],
    [48, 35],
  ])
  L.enemy('spikyCaterpillar', 18, 9)
  L.enemy('whirlBat', 36, 7)
  L.enemy('spikyCaterpillar', 42, 23)
  L.enemy('spikyCaterpillar', 14, 23)
  L.enemy('beaverForeman', 38, 37)
  L.enemy('spikyCaterpillar', 50, 37)
  L.stars(10, 8, 6)
  L.stars(44, 8, 6)
  L.stars(36, 22, 6)
  L.stars(8, 22, 5)
  L.stars(32, 36, 6)
  L.fish(12, 37)
  return L
}

function w3_3_heart() {
  const L = cave('w3_3_heart', 70, 46, 30)
  L.clear(2, 67, 4, 40)
  L.snow(2, 12, 18, 19) // 從樹冠下來的高台
  L.plat(18, 22, 20)
  // 中央的大樹：兩側有藤蔓，樹幹裡是木樁擋住的樹洞（碎片 3）
  L.snow(30, 38, 24, 40)
  L.clear(30, 36, 37, 40)
  L.block('stake', 30, 30, 37, 40)
  vinePlat(L, 28, 28, 29, 24, 41)
  vinePlat(L, 40, 39, 41, 24, 41)
  // 右上：起風的長藤蔓 → 高處的出口
  L.snow(44, 51, 26, 27)
  vinePlat(L, 48, 46, 51, 12, 26)
  L.wind(42, 51, 12, 25, -1)
  L.snow(52, 67, 12, 13)

  L.link(5, 40, 'w3_3_cavern')
  L.link(5, 17, 'w3_3_canopy')
  L.link(60, 40, 'w3_3_boss', { label: '頭目' })
  L.link(64, 11, 'w3_3_end')
  L.hint(
    'heart',
    '兩條路在這裡會合。沿著藤蔓一路往上爬，或往右邊去找頭目！樹洞裡好像還有東西……',
    2,
    16,
    34,
    40,
  )
  lanterns(L, [
    [10, 38],
    [9, 15],
    [25, 38],
    [34, 21],
    [46, 23],
    [55, 9],
    [44, 38],
    [56, 38],
  ])
  L.checkpoint(33, 23)
  L.enemy('beaverForeman', 18, 40)
  L.enemy('spikyCaterpillar', 50, 40)
  L.enemy('whirlBat', 22, 14)
  L.enemy('whirlBat', 58, 32)
  L.enemy('spikyCaterpillar', 57, 11)
  L.stars(10, 39, 5)
  L.stars(18, 18, 5)
  L.stars(28, 34, 4, 0, -2)
  L.stars(48, 22, 4, 0, -2)
  L.stars(46, 39, 6)
  L.fish(8, 17)
  L.fish(54, 11)
  L.shard(3, 34, 39)
  return L
}

function w3_3_end() {
  const L = W3('w3_3_end', 92)
  L.dark = 40
  L.snow(0, 38, G)
  L.snow(0, 14, 9, 10) // 樹頂出來的高台
  L.plat(19, 23, 12)
  // 逆風 6 格深谷（39–44）
  L.snow(45, 91, G)
  L.plat(41, 42, 16)
  L.wind(36, 47, 6, G - 1, -1)
  L.link(4, G - 1, 'w3_3_boss')
  L.link(4, 8, 'w3_3_heart')
  lanterns(L, [
    [8, G - 2],
    [21, 9],
    [36, G - 2],
    [47, G - 2],
    [62, G - 2],
    [80, G - 2],
  ])
  L.fish(10, 8)
  L.stars(19, 10, 5)
  L.enemy('spikyCaterpillar', 22, G - 1)
  L.enemy('whirlBat', 28, G - 7)
  L.checkpoint(33, G - 1)
  L.arc(39, G - 3, 6, G - 7)
  L.checkpoint(50, G - 1)
  L.enemy('beaverForeman', 60, G - 1)
  L.enemy('spikyCaterpillar', 70, G - 1)
  L.stars(56, G - 4, 10)
  L.goal(86, G - 1)
  return L
}

// ═════════════════════════ W3-BOSS：貓頭鷹魔術師 ═════════════════════════
function w3_boss() {
  const L = W3('w3_boss', 40, 24)
  L.snow(0, 39, 20)
  L.snow(0, 0, 0, 19)
  L.snow(39, 39, 0, 19)
  L.plat(5, 10, 17)
  L.plat(29, 34, 17)
  L.start(4, 19)
  L.boss('owlMagician', 31, 19)
  L.fish(18, 19)
  L.fish(22, 19)
  return L
}

saveAll([
  w3_1,
  w3_1_hollow,
  w3_1_canopy,
  w3_1_end,
  w3_2,
  w3_2_maze,
  w3_2_den,
  w3_2_shrine,
  () => captain('w3_2_boss', 'w3_2_maze', 'w3_2_end'),
  w3_2_end,
  w3_3,
  w3_3_canopy,
  w3_3_cavern,
  w3_3_heart,
  () => captain('w3_3_boss', 'w3_3_heart', 'w3_3_end'),
  w3_3_end,
  w3_boss,
])
