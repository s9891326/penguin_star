// 產生 W3 極光森林的 Tiled 地圖（public/levels/w3_*.tmj）。
// 用法：node scripts/gen_w3_levels.mjs [--ascii]
// 地圖以「格」（16px）描述，輸出標準 .tmj；圖塊集用 forest（順序與 snow 相同，苔地 = ground 圖層）。
// 規範見 docs/LEVEL_GUIDE.md；W3 新機制：強風（wind）、藤蔓（vine）、黑暗與燈籠（dark + lantern）。
import { Level } from './levelLib.mjs'

const H = 24
const G = 18 // 一般地面頂列
const W3 = (name, w, h = H) => new Level(name, w, h, 'forest', 'forest')

/**
 * 藤蔓上的高台：左邊 plat + 藤蔓、右邊接實心台。
 * 藤蔓掛在 vineCol，頂端是 row 這一列的單向平台（玩家爬到頂會翻上去落在平台上，再走上實心台）。
 */
function vineWall(L, vineCol, solidFrom, solidTo, row) {
  L.plat(vineCol, solidFrom - 1, row)
  L.snow(solidFrom, solidTo, row)
  L.vine(vineCol, row, G - 1)
}

/** 小山丘裡的密室：丘頂 row=14、中間挖出 3 格高的隧道，入口被冰牆擋住（要火焰帽燒）。 */
function fireNook(L, from, to, shardCol) {
  L.snow(from, to, 14, 17)
  L.clear(from, to - 2, 15, 17)
  L.iceWall(from + 2, from + 3, 15, 17)
  L.shard(3, shardCol, 16)
  L.stars(from + 5, 16, 2)
}

// ═════════════════════════ W3-1：藤蔓與強風 ═════════════════════════
function w3_1() {
  const L = W3('w3_1', 190)
  L.snow(0, 51, G)
  // 順風的 6 格深谷（52–57）
  L.snow(58, 91, G)
  // 逆風的 5 格深谷（92–96），谷中有一塊小平台可以救命
  L.snow(97, 189, G)
  L.plat(93, 95, 16)

  L.start(3, G - 1)
  // 藤蔓高台（選擇性，有碎片 1）
  vineWall(L, 18, 20, 30, 12)
  // 必經的高牆：一定要爬藤蔓
  vineWall(L, 34, 36, 39, 6)
  // 風區
  L.wind(50, 60, 8, G - 1, 1)
  L.wind(88, 100, 8, G - 1, -1)
  // 火焰小房間
  fireNook(L, 158, 168, 164)

  L.hint(
    'vine1',
    '藤蔓！靠近按住 {up} 抓住，{up} {down} 上下爬，爬到頂會自己翻上去。{jump} 或 ← → 可以放手。',
    12,
    17,
    G - 6,
    G - 1,
  )
  L.hint('vine2', '這面牆太高跳不上去，順著藤蔓爬上去吧！', 28, 33, G - 6, G - 1)
  L.hint(
    'wind1',
    '強風會推著你走！風停的空檔（落葉飄起來的時候）是過谷的好時機。',
    44,
    49,
    G - 6,
    G - 1,
  )
  L.hint('wind2', '這一陣是逆風，跳之前先等風停，或用拍翅撐過去。', 82, 87, G - 6, G - 1)
  L.hint(
    'fire1',
    '前面的冰牆要火焰才燒得掉：套住火苗雞、按 {down} 吸收，再按 {action} 噴火。',
    144,
    152,
    G - 6,
    G - 1,
  )

  L.stars(8, G - 2, 4)
  L.enemy('whirlBat', 14, G - 5)
  L.stars(22, 10, 6, 1) // 高台上的星星
  L.shard(1, 25, 11)
  L.arc(40, G - 1, 6, G - 5)
  L.stars(42, G - 2, 4)
  L.arc(53, G - 3, 5, G - 7)
  L.checkpoint(60, G - 1)
  L.fish(62, G - 1)
  L.enemy('spikyCaterpillar', 68, G - 1)
  L.enemy('whirlBat', 76, G - 6)
  L.stars(72, G - 3, 6)
  L.enemy('spikyCaterpillar', 82, G - 1)
  L.arc(93, G - 2, 4, G - 6)
  L.checkpoint(99, G - 1)
  L.enemy('beaverForeman', 108, G - 1)
  L.stars(104, G - 3, 5)
  L.enemy('spikyCaterpillar', 118, G - 1)
  L.enemy('whirlBat', 122, G - 6)
  L.stars(114, G - 3, 8)
  L.fish(128, G - 1)
  // 探索：藤蔓通往樹冠上的平台（碎片 2）
  vineWall(L, 130, 132, 132, 8)
  L.plat(133, 138, 8)
  L.shard(2, 136, 6)
  L.stars(133, 6, 4)
  L.checkpoint(140, G - 1)
  L.enemy('fireChick', 148, G - 1)
  L.enemy('spikyCaterpillar', 154, G - 1)
  L.enemy('beaverForeman', 174, G - 1)
  L.stars(172, G - 3, 5)
  L.goal(185, G - 1)
  return L
}

// ═════════════════════════ W3-2：黑暗與燈籠 ═════════════════════════
function w3_2() {
  const L = W3('w3_2', 200)
  L.dark = 78
  L.snow(0, 99, G)
  // 5 格深谷（100–104）：兩側各有燈籠
  L.snow(105, 199, G)

  L.start(3, G - 1)
  // 必經的藤蔓高牆（黑暗中要靠燈籠找路）
  vineWall(L, 72, 74, 77, 8)
  // 樹冠上的探索路線（碎片 2）
  vineWall(L, 108, 110, 112, 10)
  L.plat(114, 119, 9)
  L.plat(122, 126, 8)
  // 火焰小房間（碎片 3）
  fireNook(L, 150, 160, 156)

  L.hint(
    'dark1',
    '森林裡好黑！碰到燈籠就會點亮。戴上火焰帽，自己身邊也會更亮。',
    2,
    10,
    G - 6,
    G - 1,
  )
  L.hint('dark2', '深谷在黑暗中很難看見，先到燈籠旁邊再跳。', 90, 97, G - 6, G - 1)

  L.lantern(6, G - 2)
  L.stars(8, G - 2, 3)
  L.enemy('fireChick', 14, G - 1)
  L.lantern(20, G - 2)
  L.stars(24, G - 3, 4)
  L.enemy('spikyCaterpillar', 30, G - 1)
  L.lantern(34, G - 2)
  L.checkpoint(36, G - 1)
  L.shard(1, 44, G - 1)
  L.enemy('spikyCaterpillar', 46, G - 1)
  L.enemy('whirlBat', 52, G - 6)
  L.stars(50, G - 3, 6)
  L.lantern(58, G - 2)
  L.fish(60, G - 1)
  L.enemy('beaverForeman', 64, G - 1)
  L.lantern(70, G - 2)
  L.stars(66, G - 3, 4)
  // 牆頂
  L.lantern(75, 6)
  L.stars(74, 6, 4)
  L.checkpoint(82, G - 1)
  L.lantern(84, G - 2)
  L.enemy('spikyCaterpillar', 86, G - 1)
  L.lantern(96, G - 2)
  L.arc(98, G - 1, 5, G - 5)
  L.lantern(106, G - 2)
  L.checkpoint(107, G - 1)
  L.fish(108, G - 1)
  L.enemy('spikyCaterpillar', 118, G - 1)
  L.enemy('whirlBat', 126, G - 6)
  L.lantern(128, G - 2)
  L.stars(120, G - 3, 6)
  // 樹冠
  L.lantern(116, 7)
  L.shard(2, 124, 6)
  L.stars(114, 7, 5)
  L.enemy('beaverForeman', 136, G - 1)
  L.lantern(140, G - 2)
  L.checkpoint(142, G - 1)
  L.enemy('fireChick', 146, G - 1)
  L.enemy('spikyCaterpillar', 166, G - 1)
  L.lantern(168, G - 2)
  L.enemy('whirlBat', 176, G - 6)
  L.stars(170, G - 3, 6)
  L.lantern(180, G - 2)
  L.fish(184, G - 1)
  L.enemy('spikyCaterpillar', 188, G - 1)
  L.goal(195, G - 1)
  return L
}

// ═════════════════════════ W3-3：風、藤蔓與黑暗一起來 ═════════════════════════
function w3_3() {
  const L = W3('w3_3', 230)
  L.dark = 55
  L.snow(0, 44, G)
  // 順風 7 格深谷（45–51）、逆風 5 格深谷（75–79）、藤蔓上的風 6 格深谷（120–125）
  L.snow(52, 74, G)
  L.snow(80, 119, G)
  L.snow(126, 229, G)

  L.start(3, G - 1)
  vineWall(L, 24, 26, 30, 9) // 必經高牆 1
  vineWall(L, 100, 102, 106, 9) // 必經高牆 2（牆外有風）
  L.wind(43, 53, 6, G - 1, 1)
  L.wind(73, 82, 6, G - 1, -1)
  L.wind(96, 108, 4, G - 1, -1) // 爬藤蔓時也會被風吹
  L.wind(118, 128, 6, G - 1, 1)
  L.plat(46, 50, 16) // 順風谷中的踏腳平台
  L.plat(76, 78, 15)
  // 樹冠探索（碎片 2）：藤蔓接空中平台連跳
  vineWall(L, 56, 58, 58, 8)
  L.plat(60, 63, 7)
  L.plat(66, 69, 6)
  // 火焰小房間（碎片 3）
  fireNook(L, 190, 200, 196)

  L.hint('combo1', '風和藤蔓一起來：爬藤蔓時風也會推你，握緊藤蔓慢慢爬。', 90, 95, G - 6, G - 1)

  L.lantern(6, G - 2)
  L.stars(8, G - 2, 4)
  L.enemy('spikyCaterpillar', 14, G - 1)
  L.enemy('whirlBat', 18, G - 6)
  L.lantern(21, G - 2)
  L.lantern(34, 5)
  L.stars(30, 7, 4)
  L.arc(36, G - 1, 6, G - 5)
  L.checkpoint(40, G - 1)
  L.arc(45, G - 3, 7, G - 7)
  L.shard(1, 53, G - 1)
  L.fish(54, G - 1)
  L.enemy('beaverForeman', 66, G - 1)
  L.lantern(62, G - 2)
  L.shard(2, 67, 4)
  L.stars(60, 5, 3)
  L.checkpoint(72, G - 1)
  L.arc(75, G - 3, 5, G - 7)
  L.enemy('spikyCaterpillar', 86, G - 1)
  L.lantern(84, G - 2)
  L.enemy('whirlBat', 92, G - 6)
  L.stars(86, G - 3, 4)
  L.lantern(98, G - 2)
  L.checkpoint(110, G - 1)
  L.lantern(104, 7)
  L.stars(102, 7, 4)
  L.fish(112, G - 1)
  L.enemy('spikyCaterpillar', 114, G - 1)
  L.arc(119, G - 3, 7, G - 7)
  L.lantern(127, G - 2)
  L.checkpoint(130, G - 1)
  L.enemy('beaverForeman', 138, G - 1)
  L.enemy('whirlBat', 146, G - 6)
  L.lantern(148, G - 2)
  L.stars(140, G - 3, 8)
  L.enemy('spikyCaterpillar', 156, G - 1)
  L.enemy('spikyCaterpillar', 164, G - 1)
  L.lantern(160, G - 2)
  L.fish(170, G - 1)
  L.enemy('fireChick', 178, G - 1)
  L.lantern(182, G - 2)
  L.checkpoint(186, G - 1)
  L.enemy('whirlBat', 208, G - 6)
  L.enemy('beaverForeman', 214, G - 1)
  L.lantern(212, G - 2)
  L.stars(204, G - 3, 8)
  L.goal(225, G - 1)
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

for (const make of [w3_1, w3_2, w3_3, w3_boss]) {
  const level = make()
  level.save()
  if (process.argv.includes('--ascii')) {
    console.log(`\n=== ${level.name} (${level.w}×${level.h}) ===`)
    console.log(level.ascii())
  }
}
console.log('已輸出：w3_1 w3_2 w3_3 w3_boss')
