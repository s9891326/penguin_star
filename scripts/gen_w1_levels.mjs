// 產生 W1 的 Tiled 地圖（public/levels/w1_*.tmj）與 P9 的能力測試場（ability_test.tmj，?dev=abilities 用）。
// 用法：node scripts/gen_w1_levels.mjs
// 地圖以「格」為單位（16px）用程式描述，輸出標準 .tmj，之後可以直接用 Tiled 開啟修改。
// 圖塊編號與圖層規範見 docs/LEVEL_GUIDE.md；Level 類別在 levelLib.mjs。
import { captainRoom, Level, saveAll } from './levelLib.mjs'

const H = 24
const G = 18 // 一般地面頂列（雪地從第 18 列起，到底）

// ═════════════════════════ 共用：多房間關卡 ═════════════════════════
// 每一關 = 好幾張地圖用門接起來（路線圖見 docs/GAME_DESIGN.md §7.10）。
// L.link() 兩邊各放一次就是雙向門；只有 L.door() + L.start() 的是單向門。

/** 洞穴房間；dark = 黑暗程度（百分比）。 */
const cave = (name, w, h, dark = 40) => new Level(name, w, h).cave(dark)

// ═════════════════════════ W1-1：走、跳、拍翅、第一次遇到岔路 ═════════════════════════
//   w1_1 ─┬─（地面的門）→ w1_1_cave 之字形洞穴（碎片 3）─┐
//         └─（高台的門）→ w1_1_sky  雲上平台（碎片 2）───┴→ w1_1_end 終點
//                           └ 掉下去 → 走門繞回 w1_1
function w1_1() {
  const L = new Level('w1_1', 114, H)
  L.snow(0, 21, G)
  // 階梯：每階 1 格
  L.snow(22, 29, G - 1)
  L.snow(30, 37, G - 2)
  L.snow(38, 47, G)
  // 3 格的小坑（教跳躍）
  L.snow(51, 62, G)
  // 8 格的大坑（教拍翅）
  L.snow(71, 113, G)
  // 岔路：地面的門 / 沿平台往上的門；右邊是頂到天的山壁，非選一扇不可
  L.plat(78, 81, 15)
  L.plat(84, 87, 12)
  L.plat(90, 98, 9)
  L.snow(108, 113, 0, G - 1)

  L.start(3, G - 1)
  L.hint('move', '按 {left} {right} 移動，跑一下就會加速！', 1, 9, G - 5, G - 1)
  L.hint(
    'jump',
    '按 {jump} 跳躍，按越久跳越高。收集星星，滿 100 顆多一條命！',
    14,
    22,
    G - 5,
    G - 1,
  )
  L.hint('gap', '坑太寬？在空中再按一次 {jump} 拍翅，可以多飛一段！', 55, 62, G - 5, G - 1)
  L.hint('flap', '拍翅最多連續 5 次，落地才會補滿。跳上高處找找看！', 72, 80, G - 5, G - 1)
  L.hint('door', '站在門前按 {up} 進門。路不只一條，上面好像也有一扇門！', 90, 107, G - 5, G - 1)

  L.stars(7, G - 2, 4)
  L.arc(15, G - 1, 5, G - 5)
  L.stars(24, G - 3, 3)
  L.stars(32, G - 4, 3)
  L.shard(1, 42, G - 3)
  L.arc(48, G - 1, 5, G - 5)
  L.checkpoint(60, G - 1)
  L.arc(63, G - 1, 8, G - 7)
  L.checkpoint(74, G - 1)
  L.stars(78, 13, 4)
  L.stars(84, 10, 4)
  L.link(95, 8, 'w1_1_sky')
  L.link(102, G - 1, 'w1_1_cave')
  // 從雲上掉下來繞回這裡（單向）
  L.start(76, G - 1, 'fall')
  return L
}

function w1_1_cave() {
  const L = cave('w1_1_cave', 50, 38)
  // 之字形往下：A（右）→ B（左）→ C（右）→ D（左）
  L.clear(2, 47, 3, 7)
  L.clear(42, 47, 8, 11)
  L.clear(2, 47, 12, 16)
  L.clear(2, 7, 17, 20)
  L.clear(2, 47, 21, 25)
  L.clear(42, 47, 26, 29)
  L.clear(2, 47, 30, 34)
  // 豎井中間的平台：想往回走也爬得上去
  L.plat(45, 47, 12)
  L.plat(2, 4, 21)
  L.plat(45, 47, 30)
  // 走道上的高低差
  L.snow(16, 19, 7, 7)
  L.snow(28, 32, 7, 7)
  L.snow(30, 33, 16, 16)
  L.snow(14, 17, 25, 25)
  L.snow(28, 30, 25, 25)
  L.snow(20, 24, 34, 34)
  // B 天花板上的小洞：碎片 3
  L.clear(20, 25, 9, 11)
  L.shard(3, 22, 10)

  L.link(4, 7, 'w1_1')
  L.link(5, 34, 'w1_1_end')
  L.hint('dark', '洞裡好暗！碰一下燈籠就會亮起來。', 2, 12, 3, 7)
  for (const [c, r] of [
    [10, 5],
    [44, 6],
    [23, 14],
    [5, 15],
    [22, 23],
    [44, 24],
    [10, 32],
  ])
    L.lantern(c, r)
  L.stars(20, 6, 6)
  L.stars(35, 15, 5)
  L.stars(8, 15, 5)
  L.stars(19, 24, 6)
  L.stars(34, 24, 5)
  L.stars(28, 33, 8)
  L.fish(38, 34)
  return L
}

function w1_1_sky() {
  const L = new Level('w1_1_sky', 80, 28)
  L.snow(0, 79, 24) // 掉下來也有地面，從門繞回岔路
  L.snow(0, 9, 14, 16)
  L.plat(13, 17, 13)
  L.plat(21, 24, 11)
  L.plat(28, 32, 9)
  L.plat(36, 41, 12)
  L.plat(45, 48, 10)
  L.plat(52, 55, 8)
  L.plat(59, 62, 10)
  L.snow(66, 79, 9, 11)

  L.link(4, 13, 'w1_1')
  L.link(74, 8, 'w1_1_end')
  L.door(40, 23, 'w1_1', 'fall', 'to_w1_1_fall', '回頭路')
  L.arc(13, 11, 5, 9)
  L.stars(21, 9, 4)
  L.shard(2, 30, 4)
  L.stars(36, 10, 6)
  L.stars(45, 8, 4)
  L.stars(52, 6, 4)
  L.stars(59, 8, 4)
  L.fish(68, 8)
  L.stars(10, 23, 5)
  L.stars(60, 23, 5)
  return L
}

function w1_1_end() {
  const L = new Level('w1_1_end', 74, H)
  L.snow(0, 73, G)
  L.snow(0, 12, 9, 10) // 高處出口的岩台
  L.plat(18, 22, 12)
  L.link(4, 8, 'w1_1_sky')
  L.link(4, G - 1, 'w1_1_cave')
  L.fish(9, 8)
  L.stars(18, 10, 5)
  L.stars(26, G - 6, 4)
  L.hint('seal', '前面有海豹寶寶！碰到會受傷，跳過去吧。', 20, 28, G - 5, G - 1)
  L.enemy('seal', 34, G - 1)
  L.stars(31, G - 3, 8)
  L.enemy('seal', 48, G - 1)
  L.stars(46, G - 3, 6)
  L.goal(68, G - 1)
  return L
}

// ═════════════════════════ W1-2：套索、火焰帽、冰牆、小頭目 ═════════════════════════
//   w1_2 ─┬─（高台的門）→ w1_2_room 寶物房（碎片 2）─┐
//         └─（地面的門）────────────────────────────┴→ w1_2_hall 大廳
//   大廳 ─┬→ w1_2_fire 火苗雞的窩（拿火焰帽）→ 回大廳另一頭 → 燒冰牆（碎片 3）→ w1_2_end 地面
//         └→ w1_2_boss 雪球精靈隊長 ─────────────────────────────→ w1_2_end 高台
function w1_2() {
  const L = new Level('w1_2', 110, H)
  L.snow(0, 45, G)
  // 水池（跳跳魚）：池底 2 格厚
  L.snow(46, 58, G + 4)
  L.pool(46, 58, G, G + 3)
  L.snow(59, 109, G)
  // 單向平台樓梯 → 高處的門
  L.plat(66, 70, 15)
  L.plat(74, 78, 12)
  L.plat(82, 90, 9)
  L.snow(104, 109, 0, G - 1)

  L.start(3, G - 1)
  L.hint('lasso', '按 {action} 甩出套索，套住海豹寶寶！', 6, 17, G - 5, G - 1)
  L.hint(
    'hat',
    '帽子鼓起來了！按 {action} 把牠當星星吐出去，按 {down} 吸收。',
    20,
    33,
    G - 5,
    G - 1,
  )
  L.hint('water', '水裡可以游泳。小心跳出來的跳跳魚，套住牠也行！', 41, 46, G - 5, G - 1)

  L.enemy('seal', 14, G - 1)
  L.stars(8, G - 2, 4)
  L.shard(1, 30, G - 3)
  L.enemy('seal', 27, G - 1)
  L.enemy('seal', 38, G - 1)
  L.stars(36, G - 3, 4)
  L.fish(44, G - 2)
  L.enemy('jumpFish', 52, G + 3)
  L.arc(47, G - 1, 11, G - 6)
  L.checkpoint(61, G - 1)
  L.stars(66, 13, 4)
  L.stars(74, 10, 4)
  L.link(87, 8, 'w1_2_room')
  L.enemy('seal', 80, G - 1)
  L.enemy('seal', 90, G - 1)
  L.link(98, G - 1, 'w1_2_hall')
  return L
}

function w1_2_room() {
  const L = new Level('w1_2_room', 30, 14)
  L.snow(0, 29, 11)
  L.snow(0, 0, 0, 10)
  L.snow(29, 29, 0, 10)
  L.link(3, 10, 'w1_2')
  L.link(26, 10, 'w1_2_hall')
  L.stars(8, 9, 8)
  L.stars(9, 7, 6)
  L.fish(12, 10)
  L.shard(2, 20, 7)
  return L
}

function w1_2_hall() {
  const L = cave('w1_2_hall', 64, 28, 0)
  L.clear(2, 47, 4, 22) // 大廳
  L.snow(2, 11, 11, 12) // 從寶物房出來的高台
  L.plat(14, 18, 14)
  L.plat(14, 18, 18)
  L.snow(26, 37, 15, 16) // 小頭目的門在中央岩台上
  L.plat(20, 23, 17)
  // 冰牆後面的小房間
  L.clear(48, 61, 19, 22)
  L.iceWall(48, 49, 19, 22)

  L.link(5, 22, 'w1_2')
  L.link(5, 10, 'w1_2_room')
  L.link(20, 22, 'w1_2_fire', { label: '？' })
  L.link(32, 14, 'w1_2_boss', { label: '頭目' })
  L.link(42, 22, 'w1_2_fire', { tag: '_top' })
  // 單向：能從終點走回冰牆後面的話，打贏小頭目就能白拿碎片 3
  L.door(58, 22, 'w1_2_end', 'from_w1_2_hall', 'to_w1_2_end')
  L.hint('wall', '冰牆擋住去路？用火焰把它燒掉！或者……打贏頭目也有別的路。', 34, 47, 18, 22)
  L.stars(8, 21, 6)
  L.stars(14, 12, 5)
  L.stars(28, 13, 3)
  L.stars(34, 13, 3)
  L.enemy('seal', 28, 22)
  L.shard(3, 53, 21)
  L.stars(51, 21, 2)
  L.stars(54, 21, 2)
  return L
}

function w1_2_fire() {
  const L = cave('w1_2_fire', 48, 28, 30)
  // 下層往右 → 豎井往上 → 上層往左，出口在大廳的另一頭
  L.clear(2, 45, 19, 24)
  L.clear(38, 45, 11, 18)
  L.clear(2, 45, 4, 10)
  L.plat(38, 41, 20)
  L.plat(42, 45, 16)
  L.plat(38, 41, 12)
  L.snow(14, 17, 24, 24)
  L.snow(24, 28, 23, 24)
  L.snow(20, 24, 10, 10)

  L.link(4, 24, 'w1_2_hall')
  L.link(4, 10, 'w1_2_hall', { tag: '_top' })
  L.hint('fire', '套住火苗雞，按 {down} 吸收，就會得到火焰帽！按住 {action} 噴火。', 26, 37, 4, 10)
  for (const [c, r] of [
    [9, 22],
    [26, 20],
    [42, 22],
    [40, 8],
    [22, 7],
    [8, 8],
  ])
    L.lantern(c, r)
  L.enemy('seal', 20, 24)
  L.enemy('fireChick', 32, 24)
  L.enemy('fireChick', 30, 10)
  L.enemy('fireChick', 14, 10)
  L.stars(24, 21, 5)
  L.stars(43, 14, 1)
  L.stars(43, 18, 1)
  L.stars(8, 9, 4)
  L.fish(36, 24)
  return L
}

const captain = (name, back, onward) =>
  captainRoom(new Level(name, 40, H), 'spriteCaptain', back, onward)

function w1_2_end() {
  const L = new Level('w1_2_end', 84, H)
  L.snow(0, 83, G)
  L.snow(0, 14, 9, 10) // 打贏小頭目從高處出來：多一排星星和魚乾
  L.plat(20, 25, 9)
  L.plat(31, 36, 9)
  L.start(4, G - 1, 'from_w1_2_hall')
  L.link(4, 8, 'w1_2_boss')
  L.fish(9, 8)
  L.stars(20, 7, 6)
  L.stars(31, 7, 6)
  L.enemy('seal', 26, G - 1)
  L.enemy('fireChick', 40, G - 1)
  L.stars(30, G - 3, 8)
  L.enemy('seal', 54, G - 1)
  L.enemy('fireChick', 64, G - 1)
  L.stars(50, G - 3, 8)
  L.goal(78, G - 1)
  return L
}

// ═════════════════════════ W1-3：冰面、雪球精靈、迷宮 ═════════════════════════
//   w1_3 ─┬─（地面的門）→ w1_3_cave 冰窟 ─┬→ w1_3_boss 小頭目 → w1_3_end 地面
//         │                              └→ 冰窟左下的門：繞回 w1_3 的起點附近（單向）
//         └─（高台的門）→ w1_3_tower 高塔 ─┬→ 塔頂 → w1_3_end 高台
//                                        └→ 塔中間 → w1_3_room 密室（碎片 2）→ 冰窟深處
function w1_3() {
  const L = new Level('w1_3', 124, H)
  L.snow(0, 15, G)
  // 冰面長廊
  L.ice(16, 44, G, G + 5)
  // 斜坡山丘
  L.snow(45, 48, G)
  const top = L.rampUp(49, G, 3)
  L.snow(52, 58, top)
  L.rampDown(59, top, 3)
  L.snow(62, 75, G)
  // 水池 + 跳跳魚
  L.snow(76, 87, G + 4)
  L.pool(76, 87, G, G + 3)
  L.snow(88, 123, G)
  // 通往高塔的單向平台樓梯；右邊是山壁
  L.plat(91, 95, 15)
  L.plat(98, 102, 12)
  L.plat(105, 113, 9)
  L.snow(118, 123, 0, G - 1)

  L.start(3, G - 1)
  L.hint('slide', '跑動中按 {down} 可以腹部滑行，在冰面上滑得更遠！', 8, 20, G - 5, G - 1)
  L.hint(
    'snow',
    '套住雪球精靈、按 {down} 吸收，會得到冰晶帽。按 {action} 吹冰息，敵人會變成冰塊！',
    52,
    66,
    G - 8,
    G - 1,
  )
  L.hint('tower', '上面的門通往高塔，下面的門通往冰窟。要走哪一條？', 90, 104, G - 8, G - 1)

  L.stars(6, G - 2, 6)
  L.enemy('seal', 12, G - 1)
  L.stars(18, G - 2, 8, 3)
  L.shard(1, 31, G - 2)
  L.enemy('seal', 28, G - 1)
  L.enemy('seal', 38, G - 1)
  L.checkpoint(46, G - 1)
  L.start(47, G - 1, 'loop') // 冰窟的回頭路從這裡出來（單向）
  L.enemy('snowSprite', 55, top - 1)
  L.stars(52, top - 3, 6)
  L.stars(64, G - 3, 8)
  L.enemy('jumpFish', 80, G + 3)
  L.enemy('jumpFish', 84, G + 3)
  L.arc(77, G - 1, 10, G - 6)
  L.checkpoint(89, G - 1)
  L.stars(98, 10, 4)
  L.link(110, 8, 'w1_3_tower')
  L.enemy('seal', 102, G - 1)
  L.link(112, G - 1, 'w1_3_cave')
  return L
}

function w1_3_cave() {
  const L = cave('w1_3_cave', 64, 42, 45)
  // A 層（往右）→ 中間豎井 → B 層左右都能走：左 = 回頭路，右 = 往下
  L.clear(2, 40, 3, 8)
  L.clear(33, 40, 9, 14)
  L.clear(2, 61, 15, 20)
  L.clear(54, 61, 21, 26)
  // C 層（往左）→ D 層（往右）→ 小頭目
  L.clear(12, 61, 27, 32)
  L.clear(12, 19, 33, 34)
  L.clear(12, 61, 35, 39)
  // 冰地板
  L.clear(12, 30, 9, 9)
  L.ice(12, 30, 9)
  L.clear(8, 26, 21, 21)
  L.ice(8, 26, 21)
  L.clear(28, 50, 33, 33)
  L.ice(28, 50, 33)
  // 豎井的落腳平台
  L.plat(33, 35, 12)
  L.plat(38, 40, 16)
  L.plat(54, 56, 24)
  L.plat(59, 61, 20)
  L.plat(12, 14, 35)
  // 高低差
  L.snow(44, 48, 19, 20)
  L.snow(22, 25, 31, 32)
  L.snow(34, 38, 39, 39)
  // 密室來的門在 C 層右上的岩架（頂上挖高，站著才不會頂到頭）
  L.clear(42, 52, 24, 26)
  L.snow(44, 50, 28, 28)

  L.link(4, 8, 'w1_3')
  L.door(4, 20, 'w1_3', 'loop', 'to_w1_3_loop', '？')
  L.link(47, 27, 'w1_3_room')
  L.link(58, 39, 'w1_3_boss', { label: '頭目' })
  L.hint('combo', '冰塊可以站上去，也能從側面撞過去踢飛敵人。', 12, 24, 3, 8)
  for (const [c, r] of [
    [8, 6],
    [28, 6],
    [37, 13],
    [20, 18],
    [6, 18],
    [50, 18],
    [57, 25],
    [40, 30],
    [16, 31],
    [28, 37],
    [54, 37],
  ])
    L.lantern(c, r)
  L.enemy('snowSprite', 22, 8)
  L.enemy('seal', 16, 20)
  L.enemy('seal', 50, 20)
  L.enemy('snowSprite', 36, 32)
  L.enemy('seal', 28, 39)
  L.enemy('fireChick', 46, 39)
  L.stars(14, 7, 6)
  L.stars(9, 19, 6)
  L.fish(12, 20)
  L.stars(44, 17, 5)
  L.stars(28, 31, 6)
  L.stars(40, 38, 5)
  L.fish(52, 39)
  return L
}

function w1_3_tower() {
  const L = cave('w1_3_tower', 40, 62, 0)
  L.clear(2, 37, 3, 57)
  // 一層一層左右交錯往上，每層只有一邊有開口
  L.snow(2, 29, 48, 49)
  L.snow(10, 37, 38, 39)
  L.snow(2, 29, 28, 29)
  L.snow(10, 37, 18, 19)
  L.snow(2, 24, 9, 10)
  // 落腳平台
  L.plat(32, 36, 53)
  L.plat(4, 8, 43)
  L.plat(32, 36, 33)
  L.plat(4, 8, 23)
  L.plat(29, 33, 14)
  L.plat(27, 30, 10)

  L.link(5, 57, 'w1_3')
  L.link(34, 37, 'w1_3_room', { label: '？' })
  L.link(6, 8, 'w1_3_end')
  L.enemy('seal', 20, 57)
  L.enemy('snowSprite', 16, 47)
  L.enemy('seal', 22, 37)
  L.enemy('fireChick', 16, 27)
  L.enemy('snowSprite', 24, 17)
  L.checkpoint(22, 27)
  L.stars(10, 56, 6)
  L.stars(8, 46, 6)
  L.stars(14, 36, 6)
  L.fish(4, 27)
  L.stars(16, 16, 6)
  L.stars(12, 7, 6)
  return L
}

function w1_3_room() {
  const L = new Level('w1_3_room', 30, 14)
  L.snow(0, 29, 11)
  L.snow(0, 0, 0, 10)
  L.snow(29, 29, 0, 10)
  L.link(3, 10, 'w1_3_tower')
  L.link(26, 10, 'w1_3_cave')
  L.plat(11, 16, 8)
  L.stars(8, 9, 6)
  L.stars(11, 6, 5)
  L.fish(21, 10)
  L.shard(2, 19, 6)
  return L
}

function w1_3_end() {
  const L = new Level('w1_3_end', 88, H)
  L.snow(0, 87, G)
  L.snow(0, 14, 9, 10) // 塔頂出來的高台
  L.plat(19, 23, 12)
  // 冰牆小屋：左側入口是冰牆，裡面有碎片 3
  L.snow(40, 51, G - 5, G - 1)
  L.clear(40, 49, G - 4, G - 1)
  L.iceWall(40, 40, G - 4, G - 1)

  L.link(4, G - 1, 'w1_3_boss')
  L.link(4, 8, 'w1_3_tower')
  L.hint('wall3', '又是一面冰牆！前面的火苗雞可以給你火焰帽。', 18, 38, G - 5, G - 1)
  L.fish(10, 8)
  L.stars(19, 10, 5)
  L.enemy('fireChick', 26, G - 1)
  L.enemy('seal', 34, G - 1)
  L.shard(3, 46, G - 2)
  L.stars(42, G - 2, 4)
  L.stars(41, G - 7, 9)
  L.enemy('snowSprite', 60, G - 1)
  L.enemy('seal', 70, G - 1)
  L.stars(56, G - 3, 12)
  L.goal(82, G - 1)
  return L
}

// ═════════════════════════ BOSS：滾雪球大熊 ═════════════════════════
function w1_boss() {
  const L = new Level('w1_boss', 40, 24)
  L.snow(0, 39, 20)
  L.snow(0, 0, 0, 19)
  L.snow(39, 39, 0, 19)
  L.plat(5, 10, 17)
  L.plat(29, 34, 17)
  L.start(4, 19)
  L.boss('snowBear', 31, 19)
  L.fish(18, 19)
  L.fish(22, 19)
  return L
}

// ═════════════════════════ P9：能力測試場（?dev=abilities） ═════════════════════════
// 一條由左到右的長走廊：每一站有一隻「能力來源」敵人，加上該能力的關卡互動，
// 互動沒做對就過不了擋路的牆。站與站之間用整面牆隔開（上半是岩壁、下半是機關）。
function ability_test() {
  const L = new Level('ability_test', 145, 24)
  L.snow(0, 144, 20)
  L.start(3, 19)
  L.checkpoint(5, 19)
  L.enemy('fireChick', 8, 19)
  L.enemy('snowSprite', 11, 19)
  /** 一道擋路的牆：上半岩壁（第 0–11 列），下半（第 12–19 列）留給機關 */
  const wall = (col) => L.snow(col, col, 0, 11)

  // 1 雷電：電電鰻 → 電力開關 → 閘門
  L.enemy('electricEel', 16, 19)
  L.add('switch', 24 * 16, 18 * 16, 16, 32, { id: 'power', needs: 'zap' })
  wall(30)
  L.add('gate', 30 * 16, 12 * 16, 16, 8 * 16, { id: 'power' })
  L.stars(26, 18, 3)

  // 2 神槍手：仙人掌槍手 → 遠處的標靶開關 → 閘門
  L.enemy('cactusGunner', 34, 19)
  L.add('switch', 52 * 16, 18 * 16, 16, 32, { id: 'target', needs: 'cork' })
  wall(54)
  L.add('gate', 54 * 16, 12 * 16, 16, 8 * 16, { id: 'target' })
  L.stars(40, 19, 8, 1)

  // 3 旋風：旋風蝙蝠 → 風扇（吹一下就把玩家往上送，飛越高牆）
  L.enemy('whirlBat', 59, 14)
  L.add('fan', 74 * 16, 3 * 16, 2 * 16, 17 * 16)
  L.snow(78, 78, 5, 19)
  L.stars(74, 12, 5, 0, -2)

  // 4 工地：海狸工頭 → 木樁
  L.enemy('beaverForeman', 84, 19)
  wall(95)
  L.add('stake', 95 * 16, 12 * 16, 16, 8 * 16)

  // 5 炸彈：炸彈螃蟹 → 裂牆
  L.enemy('bombCrab', 101, 19)
  wall(112)
  L.add('cracked_wall', 112 * 16, 12 * 16, 16, 8 * 16)

  // 6 雨傘：傘傘水母 → 落石區
  L.enemy('umbrellaJelly', 116, 14)
  L.add('rock_fall', 122 * 16, 2 * 16, 10 * 16, 18 * 16)
  L.stars(122, 19, 10)
  L.goal(140, 19)
  return L
}

saveAll([
  w1_1,
  w1_1_cave,
  w1_1_sky,
  w1_1_end,
  w1_2,
  w1_2_room,
  w1_2_hall,
  w1_2_fire,
  () => captain('w1_2_boss', 'w1_2_hall', 'w1_2_end'),
  w1_2_end,
  w1_3,
  w1_3_cave,
  w1_3_tower,
  w1_3_room,
  () => captain('w1_3_boss', 'w1_3_cave', 'w1_3_end'),
  w1_3_end,
  w1_boss,
  ability_test,
])
