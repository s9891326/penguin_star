// 關卡產生腳本共用的 Level 類別：用「格」（16px）描述地形與物件，輸出標準 .tmj。
// gen_w1～w4_levels.mjs 共用；圖塊編號與圖層規範見 docs/LEVEL_GUIDE.md。
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'levels')
export const T = {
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

export class Level {
  constructor(name, w, h, background = 'snow', tileset = 'snow') {
    this.name = name
    this.tileset = tileset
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
    this.indoor = false // 洞穴 / 室內：背景換成洞壁、不下雪
    this.dark = 0 // 黑暗程度（百分比）；0 = 不黑
    this.time = 0 // W7 限時房間：幾秒內要離開；0 = 不限時
  }

  /** 變成洞穴房間：整張填滿岩石，之後用 clear() 挖走道；dark = 黑暗程度（百分比）。 */
  cave(dark = 0) {
    this.indoor = true
    this.dark = dark
    this.snow(0, this.w - 1, 0)
    return this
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
  /** 精英版敵人（W6）：血量兩倍、走比較快、泛紫色 */
  elite(kind, col, row) {
    this.add('enemy', ...this.feet(col, row), 0, 0, { kind, elite: 1 }, kind)
  }
  /** 暗影版敵人（W7）：精英的數值、深紫色，倒下時放出一顆慢速霧球 */
  shadow(kind, col, row) {
    this.add('enemy', ...this.feet(col, row), 0, 0, { kind, shadow: 1 }, kind)
  }
  /** W7 反轉區：[col1,col2] × [row1,row2]，在裡面 ←→ 對調 */
  mirror(col1, col2, row1, row2) {
    this.add('mirror_zone', col1 * 16, row1 * 16, (col2 - col1 + 1) * 16, (row2 - row1 + 1) * 16)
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
  door(col, row, target, spawn, name = 'door', label = '') {
    const props = { target, spawn, ...(label ? { label } : {}) }
    this.add('door', col * 16 - 4, (row - 1) * 16, 24, 32, props, name)
  }
  /**
   * 雙向門：這扇門通往 target，同一格也是「從 target 回來」的落點。
   * 兩張地圖各放一次就會互相接上；同一對地圖之間有兩組門時用 tag 區分（兩邊填一樣的）。
   */
  link(col, row, target, { label = '', tag = '' } = {}) {
    this.door(col, row, target, `from_${this.name}${tag}`, `to_${target}${tag}`, label)
    this.start(col, row, `from_${target}${tag}`)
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

  /** 擋路的機關：[col1,col2] × [row1,row2]；type = 'stake' | 'cracked_wall' | 'gate'（gate 要 props.id） */
  block(type, col1, col2, row1, row2, props = {}) {
    this.add(type, col1 * 16, row1 * 16, (col2 - col1 + 1) * 16, (row2 - row1 + 1) * 16, props)
  }
  /** 開關（1 格寬 2 格高，底邊貼著 row 這一列的下緣）：needs = 'zap' | 'cork'，打開同 id 的 gate */
  power(id, needs, col, row) {
    this.add('switch', col * 16, (row - 1) * 16, 16, 32, { id, needs })
  }

  /** 套索盪勾環：中心在 (col, row) 這格的中心 */
  ring(col, row) {
    this.add('grapple_ring', col * 16 + 8, row * 16 + 8)
  }
  /** 礦車軌道：從 col1 到 col2（含）、軌道面在 row 這一列的上緣；礦車從左端出發 */
  cart(col1, col2, row) {
    this.add('minecart', col1 * 16, row * 16, (col2 - col1 + 1) * 16, 8)
  }

  /** W3 風區：[col1,col2] × [row1,row2]，dir = 1 往右吹、-1 往左吹 */
  wind(col1, col2, row1, row2, dir) {
    this.add('wind', col1 * 16, row1 * 16, (col2 - col1 + 1) * 16, (row2 - row1 + 1) * 16, { dir })
  }
  /** W3 藤蔓：第 col 欄、從 row1 到 row2（含）；寬 16px */
  vine(col, row1, row2) {
    this.add('vine', col * 16, row1 * 16, 16, (row2 - row1 + 1) * 16)
  }
  /** W3 燈籠：中心在 (col, row) 這格的中心 */
  lantern(col, row) {
    this.add('lantern', col * 16 + 8, row * 16 + 8)
  }

  /** W4 潮汐區：[col1,col2] × [row1,row2] 是高潮時的水體（頂 = 高潮水面、底 = 水底）；drop = 低潮時水面降低幾格；phase = 錯開秒數 */
  tide(col1, col2, row1, row2, drop, phase = 0) {
    this.add('tide', col1 * 16, row1 * 16, (col2 - col1 + 1) * 16, (row2 - row1 + 1) * 16, {
      drop,
      phase,
    })
  }
  /** W4 水流：[col1,col2] × [row1,row2]，dir = 'left' | 'right' | 'up' | 'down'（只推水中的玩家） */
  current(col1, col2, row1, row2, dir) {
    this.add('current', col1 * 16, row1 * 16, (col2 - col1 + 1) * 16, (row2 - row1 + 1) * 16, {
      dir,
    })
  }

  /** W5 齒輪平台：起點平台 [col1,col2] 寬、頂面貼著 row 這一列的上緣（8px 厚的單向板）；dx / dy = 走到另一端幾格（可為負）；phase = 錯開秒數 */
  gear(col1, col2, row, dx, dy, phase = 0) {
    this.add('gear_platform', col1 * 16, row * 16, (col2 - col1 + 1) * 16, 8, { dx, dy, phase })
  }
  /** W5 時間開關：1×1 格的按鈕，站在 (col, row) 這格（row 下面一列是地面）；踩到就讓同 id 的時間閘門開 secs 秒 */
  timeSwitch(id, col, row, secs = 8) {
    this.add('time_switch', col * 16, row * 16, 16, 16, { id, secs })
  }
  /** W5 時間閘門：[col1,col2] × [row1,row2]，要把通道完全塞滿（上有天花板、下有地面），不然飛得過去 */
  timeGate(id, col1, col2, row1, row2) {
    this.add('time_gate', col1 * 16, row1 * 16, (col2 - col1 + 1) * 16, (row2 - row1 + 1) * 16, {
      id,
    })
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
      properties: [
        { name: 'background', type: 'string', value: this.background },
        ...(this.indoor ? [{ name: 'indoor', type: 'bool', value: true }] : []),
        ...(this.dark > 0 ? [{ name: 'dark', type: 'int', value: this.dark }] : []),
        ...(this.time > 0 ? [{ name: 'time', type: 'int', value: this.time }] : []),
        ...(this.tileset === 'snow'
          ? []
          : [{ name: 'tileset', type: 'string', value: this.tileset }]),
      ],
      tilesets: [
        {
          firstgid: 1,
          name: this.tileset,
          tilewidth: 16,
          tileheight: 16,
          tilecount: 9,
          columns: 9,
          image: `../art/tilesets/${this.tileset}.png`,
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
      grapple_ring: 'O',
      minecart: 'M',
      lantern: 'L',
      switch: 'K',
      time_switch: 'T',
      vine: null,
      wind: null,
      tide: null,
      current: null,
    }
    for (const o of this.objects) {
      if (o.type === 'enemy') put(o.x, o.y - 1, o.properties[0].value[0].toUpperCase())
      else if (o.type === 'player_start') put(o.x, o.y - 1, 'P')
      else if (o.type === 'boss') put(o.x, o.y - 1, 'B')
      else if (o.type === 'gear_platform') {
        const [c1, r1] = [Math.floor(o.x / 16), Math.floor(o.y / 16)]
        const [dx, dy] = [o.properties[0].value, o.properties[1].value]
        for (let c = c1; c < c1 + o.width / 16; c++) {
          put(c * 16, r1 * 16, '-')
          put((c + dx) * 16, (r1 + dy) * 16, 'g')
        }
      } else if (['ice_wall', 'stake', 'cracked_wall', 'gate', 'time_gate'].includes(o.type)) {
        for (let c = o.x; c < o.x + o.width; c += 16)
          for (let r = o.y; r < o.y + o.height; r += 16) put(c, r, 'X')
      } else if (o.type === 'vine') {
        for (let r = o.y; r < o.y + o.height; r += 16) put(o.x, r, 'v')
      } else if (o.type === 'wind') {
        for (let c = o.x; c < o.x + o.width; c += 16)
          for (let r = o.y; r < o.y + o.height; r += 16)
            put(c, r, o.properties[0].value > 0 ? '>' : '<')
      } else if (o.type === 'mirror_zone') {
        for (let c = o.x; c < o.x + o.width; c += 16) put(c, o.y, 'm')
      } else if (o.type === 'tide' || o.type === 'current') {
        const ch =
          o.type === 'tide'
            ? 't'
            : { left: '<', right: '>', up: '^', down: 'v' }[o.properties[0].value]
        for (let c = o.x; c < o.x + o.width; c += 16)
          for (let r = o.y; r < o.y + o.height; r += 16) put(c, r, ch)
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

/** 小頭目房：在 40×24 的空地圖上放場地（一個畫面大）；打倒前兩扇門都鎖著。 */
export function captainRoom(L, kind, back, onward) {
  L.snow(0, 39, 20)
  L.snow(0, 0, 0, 19)
  L.snow(39, 39, 0, 19)
  L.plat(7, 11, 17)
  L.plat(28, 32, 17)
  L.link(4, 19, back)
  L.link(35, 19, onward)
  L.boss(kind, 27, 19)
  L.fish(20, 19)
  return L
}

/** 依序產生並存檔；加上 --ascii 會在終端機印出每張圖。 */
export function saveAll(makes) {
  const levels = makes.map((make) => make())
  for (const level of levels) {
    level.save()
    if (process.argv.includes('--ascii')) {
      console.log(`\n=== ${level.name} (${level.w}×${level.h}) ===`)
      console.log(level.ascii())
    }
  }
  console.log(`已輸出：${levels.map((l) => l.name).join(' ')}`)
}
