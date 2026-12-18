// 產生 W1 的 Tiled 地圖（public/levels/w1_*.tmj）與 P9 的能力測試場（ability_test.tmj，?dev=abilities 用）。
// 用法：node scripts/gen_w1_levels.mjs
// 地圖以「格」為單位（16px）用程式描述，輸出標準 .tmj，之後可以直接用 Tiled 開啟修改。
// 圖塊編號與圖層規範見 docs/LEVEL_GUIDE.md。
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'levels')
const T = {
  snowTop: 0,
  snow: 1,
  iceTop: 2,
  ice: 3,
  wood: 4,
  water: 5,
  waterTop: 6,
  slopeUp: 7,
  slopeDown: 8,
}

class Level {
  constructor(name, w, h, background = 'snow') {
    this.name = name
    this.w = w
    this.h = h
    this.background = background
    const grid = () => Array.from({ length: h }, () => Array(w).fill(0))
    this.ground = grid() // 0 空、1 雪、2 斜坡（上坡）、3 斜坡（下坡）
    this.iceG = grid()
    this.oneway = grid()
    this.waterG = grid()
    this.objects = []
    this.nextId = 1
  }

  // ───── 地形 ─────
  /** 雪地：cols [x1,x2] 從 top 列一路填到底。 */
  snow(x1, x2, top, bottom = this.h - 1) {
    for (let c = x1; c <= x2; c++) for (let r = top; r <= bottom; r++) this.ground[r][c] = 1
  }
  ice(x1, x2, top, bottom = top) {
    for (let c = x1; c <= x2; c++) for (let r = top; r <= bottom; r++) this.iceG[r][c] = 1
  }
  plat(x1, x2, row) {
    for (let c = x1; c <= x2; c++) this.oneway[row][c] = 1
  }
  pool(x1, x2, top, bottom) {
    for (let c = x1; c <= x2; c++) for (let r = top; r <= bottom; r++) this.waterG[r][c] = 1
  }
  clear(x1, x2, r1, r2) {
    for (let c = x1; c <= x2; c++)
      for (let r = r1; r <= r2; r++) this.ground[r][c] = this.iceG[r][c] = this.oneway[r][c] = 0
  }
  /** 往右上的斜坡：從 col x 起，base 是起點的地面頂列；每格升高 1，回傳坡頂的新地面列。 */
  rampUp(x, base, steps) {
    for (let i = 0; i < steps; i++) {
      this.ground[base - 1 - i][x + i] = 2
      for (let r = base - i; r < this.h; r++) this.ground[r][x + i] = 1
    }
    return base - steps
  }
  /** 往右下的斜坡：從 col x 起，base 是起點的地面頂列；每格降低 1，回傳坡底的新地面列。 */
  rampDown(x, base, steps) {
    for (let i = 0; i < steps; i++) {
      this.ground[base + i][x + i] = 3
      for (let r = base + i + 1; r < this.h; r++) this.ground[r][x + i] = 1
    }
    return base + steps
  }

  // ───── 物件（座標單位：格） ─────
  add(type, x, y, w = 0, h = 0, props = {}, name = '') {
    const properties = Object.entries(props).map(([n, v]) => ({
      name: n,
      type: typeof v === 'number' ? 'int' : 'string',
      value: v,
    }))
    this.objects.push({
      id: this.nextId++,
      name: name || type,
      type,
      class: type,
      x,
      y,
      width: w,
      height: h,
      rotation: 0,
      visible: true,
      ...(w === 0 && h === 0 ? { point: true } : {}),
      ...(properties.length ? { properties } : {}),
    })
  }
  /** 腳底中央對齊 (col, row) 這格的下緣：站在 row 的格子裡、腳踩在它下面那一列。 */
  feet(col, row) {
    return [col * 16 + 8, (row + 1) * 16]
  }
  start(col, row, name = 'start') {
    this.add('player_start', ...this.feet(col, row), 0, 0, {}, name)
  }
  enemy(kind, col, row) {
    this.add('enemy', ...this.feet(col, row), 0, 0, { kind }, kind)
  }
  boss(kind, col, row) {
    this.add('boss', ...this.feet(col, row), 0, 0, { kind }, kind)
  }
  star(col, row) {
    this.add('star', col * 16 + 8, row * 16 + 8)
  }
  /** 一排星星 */
  stars(col, row, n, dx = 1, dy = 0) {
    for (let i = 0; i < n; i++) this.star(col + i * dx, row + i * dy)
  }
  /** 拋物線星星（跳躍路徑）：從 col 起 n 顆，頂點在 peak 列、base 是起點列 */
  arc(col, base, n, peak) {
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1)
      this.star(col + i, Math.round(base - (base - peak) * 4 * t * (1 - t)))
    }
  }
  fish(col, row) {
    this.add('fish', col * 16 + 8, row * 16 + 8)
  }
  shard(index, col, row) {
    this.add('badge_shard', col * 16 + 8, row * 16 + 8, 0, 0, { index })
  }
  /** 檢查點：旗子 1 格寬 3 格高，底邊貼著 row 這一列的下緣 */
  checkpoint(col, row) {
    this.add('checkpoint', col * 16, (row - 2) * 16, 16, 48)
  }
  goal(col, row) {
    this.add('goal', col * 16, (row - 2) * 16, 16, 48)
  }
  /** 門：1.5 格寬 2 格高，底邊貼著 row 這一列的下緣 */
  door(col, row, target, spawn, name = 'door') {
    this.add('door', col * 16 - 4, (row - 1) * 16, 24, 32, { target, spawn }, name)
  }
  /** 教學提示：矩形 [col1, col2] × [row1, row2]；text 裡 {jump}{action}{down}{up}{drop}{left}{right} 會換成目前的按鍵 */
  hint(id, text, col1, col2, row1, row2) {
    this.add(
      'hint',
      col1 * 16,
      row1 * 16,
      (col2 - col1 + 1) * 16,
      (row2 - row1 + 1) * 16,
      { id, text },
      id,
    )
  }
  /** 冰牆：[col1,col2] × [row1,row2] */
  iceWall(col1, col2, row1, row2) {
    this.add('ice_wall', col1 * 16, row1 * 16, (col2 - col1 + 1) * 16, (row2 - row1 + 1) * 16)
  }

  // ───── 輸出 ─────
  layer(id, name, grid, pick) {
    const data = []
    for (let r = 0; r < this.h; r++)
      for (let c = 0; c < this.w; c++) {
        const t = pick(grid, r, c)
        data.push(t === null ? 0 : t + 1)
      }
    return {
      id,
      name,
      type: 'tilelayer',
      x: 0,
      y: 0,
      width: this.w,
      height: this.h,
      opacity: 1,
      visible: true,
      data,
    }
  }

  toTiled() {
    const g = this.ground
    const solidAt = (r, c) => r >= 0 && (g[r][c] === 1 || this.iceG[r][c] === 1)
    const at = (grid, r, c) => (r < 0 ? 0 : grid[r][c])
    return {
      compressionlevel: -1,
      height: this.h,
      width: this.w,
      infinite: false,
      orientation: 'orthogonal',
      renderorder: 'right-down',
      tilewidth: 16,
      tileheight: 16,
      type: 'map',
      version: '1.10',
      tiledversion: '1.10.2',
      nextlayerid: 7,
      nextobjectid: this.nextId,
      properties: [{ name: 'background', type: 'string', value: this.background }],
      tilesets: [
        {
          firstgid: 1,
          name: 'snow',
          tilewidth: 16,
          tileheight: 16,
          tilecount: 9,
          columns: 9,
          image: '../art/tilesets/snow.png',
          imagewidth: 144,
          imageheight: 16,
          margin: 0,
          spacing: 0,
        },
      ],
      layers: [
        this.layer(1, 'ground', g, (grid, r, c) => {
          const v = grid[r][c]
          if (v === 2) return T.slopeUp
          if (v === 3) return T.slopeDown
          if (v !== 1) return null
          return solidAt(r - 1, c) || g[r - 1]?.[c] === 2 || g[r - 1]?.[c] === 3
            ? T.snow
            : T.snowTop
        }),
        this.layer(2, 'ice', this.iceG, (grid, r, c) =>
          grid[r][c] ? (solidAt(r - 1, c) ? T.ice : T.iceTop) : null,
        ),
        this.layer(3, 'oneway', this.oneway, (grid, r, c) => (grid[r][c] ? T.wood : null)),
        this.layer(4, 'water', this.waterG, (grid, r, c) =>
          grid[r][c] ? (at(this.waterG, r - 1, c) ? T.water : T.waterTop) : null,
        ),
        {
          id: 5,
          name: 'entities',
          type: 'objectgroup',
          draworder: 'topdown',
          opacity: 1,
          visible: true,
          x: 0,
          y: 0,
          objects: this.objects,
        },
      ],
    }
  }

  /** 終端機預覽（除錯用）：# 雪 = 冰 - 單向 ~ 水 / \ 斜坡，其餘是物件 */
  ascii() {
    const rows = []
    for (let r = 0; r < this.h; r++) {
      let line = ''
      for (let c = 0; c < this.w; c++) {
        const gv = this.ground[r][c]
        line +=
          gv === 1
            ? '#'
            : gv === 2
              ? '/'
              : gv === 3
                ? '\\'
                : this.iceG[r][c]
                  ? '='
                  : this.oneway[r][c]
                    ? '-'
                    : this.waterG[r][c]
                      ? '~'
                      : '.'
      }
      rows.push(line)
    }
    const put = (x, y, ch) => {
      const c = Math.floor(x / 16)
      const r = Math.floor(y / 16)
      if (rows[r] && c >= 0 && c < this.w) rows[r] = rows[r].slice(0, c) + ch + rows[r].slice(c + 1)
    }
    const mark = {
      star: '*',
      fish: 'f',
      badge_shard: 'S',
      checkpoint: 'C',
      goal: 'G',
      door: 'D',
      hint: null,
      ice_wall: 'X',
    }
    for (const o of this.objects) {
      if (o.type === 'enemy') put(o.x, o.y - 1, o.properties[0].value[0].toUpperCase())
      else if (o.type === 'player_start') put(o.x, o.y - 1, 'P')
      else if (o.type === 'boss') put(o.x, o.y - 1, 'B')
      else if (o.type === 'ice_wall') {
        for (let c = o.x; c < o.x + o.width; c += 16)
          for (let r = o.y; r < o.y + o.height; r += 16) put(c, r, 'X')
      } else if (o.type === 'hint') {
        for (let c = o.x; c < o.x + o.width; c += 16) put(c, o.y, 'h')
      } else if (mark[o.type])
        put(
          o.x + (o.width ? o.width / 2 : 0),
          o.y +
            (o.height ? o.height - 1 : 0) -
            (o.type === 'checkpoint' || o.type === 'goal' ? 32 : 0),
          mark[o.type],
        )
    }
    return rows.join('\n')
  }

  save() {
    mkdirSync(OUT, { recursive: true })
    writeFileSync(join(OUT, `${this.name}.tmj`), JSON.stringify(this.toTiled()) + '\n')
  }
}

const H = 24
const G = 18 // 一般地面頂列（雪地從第 18 列起，到底）

// ═════════════════════════ W1-1：走、跳、拍翅、星星 ═════════════════════════
function w1_1() {
  const L = new Level('w1_1', 150, H)
  L.snow(0, 21, G)
  // 階梯：每階 1 格
  L.snow(22, 29, G - 1)
  L.snow(30, 37, G - 2)
  L.snow(38, 47, G)
  // 3 格的小坑（教跳躍）
  L.snow(51, 62, G)
  // 8 格的大坑（教拍翅）
  L.snow(71, 100, G)
  // 單向平台樓梯（探索：碎片 2）
  L.plat(76, 79, 15)
  L.plat(82, 85, 12)
  L.plat(88, 91, 9)
  // 踏石坑（碎片 3：拍翅連跳）
  L.snow(101, 104, G)
  L.plat(106, 108, G - 1)
  L.plat(112, 114, G - 1)
  L.plat(118, 120, G - 1)
  L.snow(122, 149, G)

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
  L.hint('flap', '拍翅最多連續 5 次，落地才會補滿。跳上高處找找看！', 68, 75, G - 5, G - 1)
  L.hint('seal', '前面有海豹寶寶！碰到會受傷，跳過去吧。', 124, 131, G - 5, G - 1)

  L.stars(7, G - 2, 4)
  L.arc(15, G - 1, 5, G - 5)
  L.stars(24, G - 3, 3)
  L.stars(32, G - 4, 3)
  L.shard(1, 42, G - 3)
  L.arc(48, G - 1, 5, G - 5)
  L.checkpoint(60, G - 1)
  L.arc(63, G - 1, 8, G - 7)
  L.arc(72, G - 2, 6, G - 7)
  L.stars(76, 13, 4)
  L.stars(82, 10, 4)
  L.shard(2, 89, 7)
  L.fish(97, G - 1)
  L.checkpoint(102, G - 1)
  L.arc(104, G - 2, 6, G - 6)
  L.shard(3, 110, 10)
  L.stars(107, G - 3, 2)
  L.stars(113, G - 3, 2)
  L.stars(119, G - 3, 2)
  L.fish(124, G - 1)
  L.enemy('seal', 128, G - 1)
  L.stars(124, G - 3, 8)
  L.enemy('seal', 138, G - 1)
  L.goal(146, G - 1)
  return L
}

// ═════════════════════════ W1-2：套索、星星子彈、火焰帽、冰牆 ═════════════════════════
function w1_2() {
  const L = new Level('w1_2', 180, H)
  L.snow(0, 45, G)
  // 水池（跳跳魚）：池底 2 格厚
  L.snow(46, 58, G + 4)
  L.pool(46, 58, G, G + 3)
  L.snow(59, 150, G)
  // 單向平台樓梯 → 隱藏房間的門
  L.plat(62, 67, 15)
  L.plat(70, 75, 12)
  L.plat(78, 85, 9)
  // 冰牆小屋：屋頂 row 15，左側入口是冰牆，裡面有碎片 3
  L.snow(123, 134, G - 3, G - 1)
  L.clear(123, 132, G - 2, G - 1)
  L.snow(135, 179, G)

  L.start(3, G - 1)
  L.start(84, 8, 'from_room')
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
  L.hint('door', '站在門前按 {up} 進門，裡面可能藏著寶物。', 78, 85, 5, 8)
  L.hint(
    'fire',
    '套住火苗雞，按 {down} 吸收，就會得到火焰帽！按住 {action} 噴火。',
    92,
    106,
    G - 5,
    G - 1,
  )
  L.hint(
    'wall',
    '冰牆擋住去路？用火焰把它燒掉！被打到會掉帽子，記得撿回來。',
    110,
    122,
    G - 5,
    G - 1,
  )

  L.enemy('seal', 14, G - 1)
  L.stars(8, G - 2, 4)
  L.shard(1, 30, G - 3)
  L.enemy('seal', 27, G - 1)
  L.enemy('seal', 38, G - 1)
  L.stars(36, G - 3, 4)
  L.fish(44, G - 2)
  L.enemy('jumpFish', 52, G + 3)
  L.arc(47, G - 1, 11, G - 6)
  L.checkpoint(60, G - 1)
  L.stars(63, 14, 4)
  L.stars(71, 11, 4)
  L.door(82, 8, 'w1_2_room', 'from_main')
  L.enemy('seal', 90, G - 1)
  L.checkpoint(86, G - 1)
  L.enemy('fireChick', 100, G - 1)
  L.stars(94, G - 3, 6)
  L.enemy('seal', 108, G - 1)
  L.iceWall(123, 123, G - 2, G - 1)
  L.shard(3, 128, G - 2)
  L.stars(125, G - 2, 6, 1, 0)
  L.stars(124, G - 4, 10)
  L.fish(138, G - 1)
  L.checkpoint(140, G - 1)
  L.enemy('seal', 150, G - 1)
  L.enemy('fireChick', 160, G - 1)
  L.stars(146, G - 3, 8)
  L.goal(174, G - 1)
  return L
}

function w1_2_room() {
  const L = new Level('w1_2_room', 24, 14)
  L.snow(0, 23, 11)
  L.snow(0, 0, 0, 10)
  L.snow(23, 23, 0, 10)
  L.start(4, 10, 'from_main')
  L.door(2, 10, 'w1_2', 'from_room')
  L.stars(7, 9, 8)
  L.stars(8, 7, 6)
  L.fish(12, 10)
  L.shard(2, 19, 9)
  return L
}

// ═════════════════════════ W1-3：綜合、冰面滑行、雪球精靈 / 冰晶帽 ═════════════════════════
function w1_3() {
  const L = new Level('w1_3', 200, H)
  L.snow(0, 15, G)
  // 冰面長廊
  L.ice(16, 44, G, G + 5)
  // 斜坡山丘
  L.snow(45, 48, G)
  let top = L.rampUp(49, G, 3)
  L.snow(52, 58, top)
  L.rampDown(59, top, 3)
  L.snow(62, 80, G)
  // 水池 + 跳跳魚
  L.snow(81, 92, G + 4)
  L.pool(81, 92, G, G + 3)
  L.snow(93, 130, G)
  // 通往隱藏房間的高塔：單向平台樓梯
  L.plat(94, 99, 15)
  L.plat(102, 107, 12)
  L.plat(110, 117, 9)
  // 冰牆小屋
  L.snow(150, 161, G - 3, G - 1)
  L.clear(150, 159, G - 2, G - 1)
  L.snow(131, 199, G)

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
  L.hint('tower', '高處好像有扇門……沿著平台跳上去看看。', 94, 108, G - 8, G - 1)
  L.hint('combo', '冰塊可以站上去，也能從側面撞過去踢飛敵人。', 112, 124, G - 5, G - 1)
  L.hint('wall3', '又是一面冰牆！前面的火苗雞可以給你火焰帽。', 136, 149, G - 5, G - 1)

  L.stars(6, G - 2, 6)
  L.enemy('seal', 12, G - 1)
  L.stars(18, G - 2, 8, 3)
  L.shard(1, 31, G - 2)
  L.enemy('seal', 28, G - 1)
  L.enemy('seal', 38, G - 1)
  L.checkpoint(46, G - 1)
  L.enemy('snowSprite', 55, top - 1)
  L.stars(52, top - 3, 6)
  L.enemy('seal', 70, G - 1)
  L.stars(64, G - 3, 10)
  L.fish(80, G - 1)
  L.enemy('jumpFish', 86, G + 3)
  L.enemy('jumpFish', 89, G + 3)
  L.arc(82, G - 1, 10, G - 6)
  L.checkpoint(93, G - 1)
  L.enemy('snowSprite', 114, G - 1)
  L.enemy('seal', 120, G - 1)
  L.stars(112, 7, 3)
  L.door(115, 8, 'w1_3_room', 'from_main')
  L.start(117, 8, 'from_room')
  L.fish(128, G - 1)
  L.checkpoint(131, G - 1)
  L.enemy('fireChick', 140, G - 1)
  L.enemy('seal', 146, G - 1)
  L.iceWall(150, 150, G - 2, G - 1)
  L.shard(3, 156, G - 2)
  L.stars(152, G - 2, 6)
  L.enemy('snowSprite', 168, G - 1)
  L.enemy('seal', 176, G - 1)
  L.stars(164, G - 3, 12)
  L.goal(194, G - 1)
  return L
}

function w1_3_room() {
  const L = new Level('w1_3_room', 24, 14)
  L.snow(0, 23, 11)
  L.snow(0, 0, 0, 10)
  L.snow(23, 23, 0, 10)
  L.start(4, 10, 'from_main')
  L.door(2, 10, 'w1_3', 'from_room')
  L.plat(9, 12, 8)
  L.stars(8, 9, 6)
  L.stars(9, 6, 4)
  L.fish(14, 10)
  L.shard(2, 18, 9)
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

for (const make of [w1_1, w1_2, w1_2_room, w1_3, w1_3_room, w1_boss, ability_test]) {
  const level = make()
  level.save()
  if (process.argv.includes('--ascii')) {
    console.log(`\n=== ${level.name} (${level.w}×${level.h}) ===`)
    console.log(level.ascii())
  }
}
console.log('已輸出：w1_1 w1_2 w1_2_room w1_3 w1_3_room w1_boss ability_test')
