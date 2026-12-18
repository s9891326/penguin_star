// 產生 W2 仙人掌峽谷的 Tiled 地圖（public/levels/w2_*.tmj）。
// 用法：node scripts/gen_w2_levels.mjs [--ascii]
// 地圖以「格」（16px）描述，輸出標準 .tmj；圖塊集用 desert（順序與 snow 相同，沙地 = ground 圖層）。
// 規範見 docs/LEVEL_GUIDE.md；W2 新機制：礦車（minecart）與套索盪勾環（grapple_ring）。
import { Level } from './levelLib.mjs'

const H = 24
const G = 18 // 一般地面頂列
const W2 = (name, w, h = H) => new Level(name, w, h, 'desert', 'desert')

/** 一段礦車：地面在 leftEnd 結束、rightStart 重新開始，軌道鋪在中間的深谷（車面和地面同高）。 */
function cartPit(L, leftEnd, rightStart, ground = G) {
  L.cart(leftEnd + 1, rightStart - 1, ground + 1)
}

// ═════════════════════════ W2-1：礦車、套索盪勾環 ═════════════════════════
function w2_1() {
  const L = W2('w2_1', 160)
  L.snow(0, 40, G)
  // 礦車深谷：41–72（32 格）
  L.snow(73, 96, G)
  // 勾環深谷：97–127（31 格），5 個勾環一路接過去
  L.snow(128, 159, G)
  // 探索：谷口後的單向平台樓梯（碎片 2）
  L.plat(132, 136, 15)
  L.plat(139, 143, 12)
  L.plat(146, 150, 9)
  cartPit(L, 40, 73)

  L.start(3, G - 1)
  L.hint(
    'cactus',
    '仙人掌槍手會射軟木塞！套住牠、按 {down} 吸收，就是神槍手帽。',
    14,
    22,
    G - 5,
    G - 1,
  )
  L.hint('cart', '前面是深谷！站上礦車，它會自己沿軌道出發。', 34, 40, G - 5, G - 1)
  L.hint(
    'ring',
    '勾環！靠近按 {action} 把套索甩上去（不能戴能力帽），← → 推擺，{jump} 鬆手飛出去。',
    90,
    96,
    G - 6,
    G - 1,
  )

  L.stars(8, G - 2, 4)
  L.enemy('cactusGunner', 22, G - 1)
  L.stars(26, G - 3, 3)
  L.fish(34, G - 1)
  // 礦車上方的星星弧（跳起來吃）+ 碎片 1
  L.arc(46, G - 1, 6, G - 5)
  L.shard(1, 58, G - 3)
  L.stars(62, G - 2, 6)
  L.checkpoint(76, G - 1)
  L.enemy('bombCrab', 84, G - 1)
  L.stars(80, G - 3, 6)
  L.enemy('vulture', 90, G - 6)
  L.ring(100, 11)
  L.ring(106, 11)
  L.ring(112, 11)
  L.ring(118, 11)
  L.ring(124, 11)
  L.stars(102, 9, 3, 2)
  L.stars(114, 9, 3, 2)
  L.checkpoint(130, G - 1)
  L.fish(131, G - 1)
  L.enemy('cactusGunner', 142, G - 1)
  L.enemy('bombCrab', 152, G - 1)
  L.stars(134, 13, 3)
  L.stars(141, 10, 3)
  L.shard(2, 148, 7)
  // 碎片 3：掉到谷底的小平台才拿得到，再用低處的勾環盪回主線（有風險的探索）
  L.plat(106, 110, 20)
  L.shard(3, 108, 19)
  L.ring(113, 15)
  L.goal(156, G - 1)
  return L
}

// ═════════════════════════ W2-2：長距離礦車與盪勾環連跳 ═════════════════════════
function w2_2() {
  const L = W2('w2_2', 200)
  L.snow(0, 24, G)
  // 礦車 1：25–54（30 格），上空有禿鷹
  L.snow(55, 70, G)
  // 勾環往上爬：深谷 71–99，勾環一個比一個高，最後落在稍低的岩台（row 16）
  L.snow(100, 118, 16, G + 5)
  L.snow(119, 125, G)
  // 礦車 2：126–161
  L.snow(162, 199, G)
  cartPit(L, 24, 55)
  cartPit(L, 125, 162)

  L.start(3, G - 1)
  L.hint('vulture', '禿鷹會俯衝！看牠飛過來時往旁邊閃，或套住牠。', 8, 20, G - 5, G - 1)
  L.hint(
    'ring2',
    '勾環一個接一個！鬆手後在空中再按 {action} 就會甩向下一個。',
    62,
    70,
    G - 6,
    G - 1,
  )

  L.stars(7, G - 2, 4)
  L.enemy('vulture', 16, G - 6)
  L.enemy('cactusGunner', 21, G - 1)
  L.arc(29, G - 1, 6, G - 5)
  L.enemy('vulture', 40, G - 7)
  L.stars(36, G - 3, 5)
  L.shard(1, 46, G - 5)
  L.checkpoint(58, G - 1)
  L.fish(60, G - 1)
  L.enemy('bombCrab', 65, G - 1)
  // 勾環樓梯：由低到高
  L.ring(74, 13)
  L.ring(80, 12)
  L.ring(86, 11)
  L.ring(92, 10)
  L.ring(98, 8)
  L.stars(76, 11, 3, 2, -1)
  L.shard(2, 89, 8)
  L.checkpoint(104, 15)
  L.enemy('cactusGunner', 108, 15)
  L.enemy('vulture', 112, 5)
  L.stars(102, 13, 8)
  // 回地面（平台只是順路的踏板）
  L.plat(119, 121, 17)
  L.stars(120, 15, 3)
  L.checkpoint(121, G - 1)
  L.enemy('bombCrab', 122, G - 1)
  L.arc(130, G - 1, 6, G - 5)
  L.shard(3, 143, G - 5)
  L.enemy('vulture', 140, G - 8)
  L.enemy('vulture', 152, G - 7)
  L.stars(148, G - 3, 5)
  L.checkpoint(165, G - 1)
  L.fish(167, G - 1)
  L.enemy('cactusGunner', 178, G - 1)
  L.enemy('bombCrab', 188, G - 1)
  L.stars(172, G - 3, 8)
  L.goal(195, G - 1)
  return L
}

// ═════════════════════════ W2-3：礦車 + 勾環 + 各種敵人 ═════════════════════════
function w2_3() {
  const L = W2('w2_3', 220)
  L.snow(0, 20, G)
  // 礦車 1：21–46；下車後是一段上方有岩壁的走廊
  L.snow(47, 62, G)
  // 勾環 + 礦車並進：63–110 深谷，礦車走下面、勾環在上面（上面比較高風險，但能拿碎片 2）
  L.snow(111, 124, G)
  // 單向平台爬升（碎片 3）
  L.plat(114, 118, 14)
  L.plat(121, 125, 10)
  // 礦車 2：125–160（上空沒有勾環，禿鷹護衛）
  L.snow(161, 180, G)
  // 最後的勾環三連（落差向下）
  L.snow(181, 187, 20, G + 5)
  L.snow(207, 219, G)
  cartPit(L, 20, 47)
  L.cart(63, 110, G + 1)
  cartPit(L, 124, 161)

  L.start(3, G - 1)
  L.hint('combo', '礦車和勾環可以一起用：先坐車，再抓勾環，高處有好東西。', 12, 20, G - 5, G - 1)

  L.stars(8, G - 2, 4)
  L.enemy('cactusGunner', 14, G - 1)
  L.arc(25, G - 1, 6, G - 5)
  L.enemy('vulture', 34, G - 7)
  L.shard(1, 40, G - 5)
  L.checkpoint(49, G - 1)
  L.enemy('bombCrab', 57, G - 1)
  L.enemy('bombCrab', 51, G - 1)
  L.fish(60, G - 1)
  // 上下兩層：下層礦車，上層勾環（碎片 2）
  L.stars(68, G - 3, 8)
  L.enemy('vulture', 78, G - 8)
  L.ring(70, 10)
  L.ring(76, 10)
  L.ring(82, 9)
  L.ring(88, 9)
  L.shard(2, 88, 7)
  L.enemy('vulture', 96, G - 7)
  L.stars(98, G - 2, 6)
  L.checkpoint(113, G - 1)
  L.enemy('cactusGunner', 120, G - 1)
  L.shard(3, 123, 8)
  L.stars(114, 12, 4)
  L.arc(129, G - 1, 6, G - 5)
  L.enemy('vulture', 138, G - 7)
  L.enemy('vulture', 150, G - 8)
  L.stars(142, G - 3, 6)
  L.checkpoint(164, G - 1)
  L.fish(166, G - 1)
  L.enemy('bombCrab', 172, G - 1)
  L.enemy('cactusGunner', 177, G - 1)
  L.stars(168, G - 3, 8)
  // 勾環三連：從高台跳出去
  L.ring(188, 13)
  L.ring(194, 13)
  L.ring(200, 13)
  L.ring(205, 13)
  L.stars(190, 11, 3, 2)
  L.checkpoint(209, G - 1)
  L.enemy('vulture', 212, G - 6)
  L.goal(216, G - 1)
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

for (const make of [w2_1, w2_2, w2_3, w2_boss]) {
  const level = make()
  level.save()
  if (process.argv.includes('--ascii')) {
    console.log(`\n=== ${level.name} (${level.w}×${level.h}) ===`)
    console.log(level.ascii())
  }
}
console.log('已輸出：w2_1 w2_2 w2_3 w2_boss')
