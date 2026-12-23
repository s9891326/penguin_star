import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

/** 開發模式下 LevelScene 把企鵝的位置寫在 <body data-penguin="x,腳底y"> */
async function penguin(page: Page) {
  const [x, y] = ((await page.locator('body').getAttribute('data-penguin')) ?? '0,0').split(',')
  return { x: Number(x), y: Number(y) }
}

/** 標題 → 新遊戲 → 跳過前傳與序章 → 進入 W1-1，等企鵝站好 */
async function enterFirstLevel(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: '開始遊戲' }).click()
  await page
    .getByRole('button', { name: /新遊戲/ })
    .first()
    .click()
  await page.getByRole('button', { name: /跳過/ }).click()
  await expect(page.getByText(/極光祭/)).toBeVisible() // 前傳跳過後接著播序章
  await page.getByRole('button', { name: /跳過/ }).click()
  await page.getByRole('button', { name: '進入關卡' }).click()
  await expect.poll(async () => (await penguin(page)).x).toBeGreaterThan(0)
  await page.waitForTimeout(500)
}

function watchErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  return errors
}

test('鍵盤：新遊戲 → 進入 W1-1 → 往右走', async ({ page }) => {
  const errors = watchErrors(page)
  await enterFirstLevel(page)
  const start = (await penguin(page)).x
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(3000)
  await page.keyboard.up('ArrowRight')
  expect((await penguin(page)).x).toBeGreaterThan(start + 100)
  expect(errors).toEqual([])
})

test('雙人合作：開關、兩組按鍵各自操作、兩條血條', async ({ page }) => {
  const errors = watchErrors(page)
  // 雙人要救出黑企鵝才開放：直接放一份解鎖過的存檔
  await page.addInitScript(() => {
    const slot = {
      levels: { 'w1-1': { shards: [], bestStars: 0, bestTime: { blue: 99 } } },
      unlockedCharacters: ['blue', 'black'],
      flags: { 'story:prequel': true, 'story:prologue': true },
    }
    localStorage.setItem(
      'penguin-star-progress',
      JSON.stringify({ state: { slots: [slot, null, null] }, version: 2 }),
    )
  })
  await page.goto('/')
  await page.getByRole('button', { name: '繼續' }).click()
  const skip = page.getByRole('button', { name: /跳過/ })
  if (await skip.isVisible()) await skip.click()
  await page.getByRole('button', { name: '雙人：關' }).click()
  await page.getByRole('button', { name: /^1-1/ }).click()
  await page.getByRole('button', { name: '進入關卡' }).click()

  const x = async (who: 'penguin' | 'penguin2') =>
    Number(((await page.locator('body').getAttribute(`data-${who}`)) ?? '0').split(',')[0])
  await expect.poll(() => x('penguin2')).toBeGreaterThan(0)
  await expect(page.getByLabel('1P 血量 3')).toBeVisible()
  await expect(page.getByLabel('2P 血量 3')).toBeVisible()
  await page.waitForTimeout(500)

  const [a, b] = [await x('penguin'), await x('penguin2')]
  await page.keyboard.down('d')
  await page.waitForTimeout(800)
  await page.keyboard.up('d')
  expect(await x('penguin')).toBe(a)
  expect(await x('penguin2')).toBeGreaterThan(b + 50)
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(800)
  await page.keyboard.up('ArrowRight')
  expect(await x('penguin')).toBeGreaterThan(a + 50)

  await finishLevel(page)
  await expect(page.locator('.result-achievements b')).toHaveText('★ 新手警長、最佳拍檔')
  expect(errors).toEqual([])
})

test('計時挑戰：只能挑通關過的關卡、碼錶、名次寫進排行榜', async ({ page }) => {
  const errors = watchErrors(page)
  await page.addInitScript(() => {
    if (localStorage.getItem('penguin-star-progress')) return
    const slot = {
      levels: { 'w1-1': { shards: [], bestStars: 0, bestTime: { blue: 99 } } },
      flags: { 'story:prequel': true, 'story:prologue': true },
    }
    localStorage.setItem(
      'penguin-star-progress',
      JSON.stringify({ state: { slots: [slot, null, null] }, version: 2 }),
    )
  })
  await page.goto('/')
  await page.getByRole('button', { name: '繼續' }).click()
  await page.getByRole('button', { name: '計時挑戰：關' }).click()
  // 企鵝站在還沒通關的 1-2
  await expect(page.getByText('先通關才能計時挑戰')).toBeVisible()
  await expect(page.getByRole('button', { name: '進入關卡' })).toBeDisabled()
  await page.getByRole('button', { name: /^1-1/ }).click()
  await expect(page.getByText('還沒有紀錄')).toBeVisible()
  await page.getByRole('button', { name: '進入關卡' }).click()

  const clock = page.locator('.hud-trial span')
  await expect(clock).toHaveText(/^0:0[1-9]/)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { name: '暫停' })).toBeVisible()
  const stopped = await clock.textContent()
  await page.waitForTimeout(500)
  expect(await clock.textContent()).toBe(stopped)
  await page.getByRole('button', { name: '繼續' }).click()

  // 不真的跑完整關：直接送出場景過關時會送的事件
  await page.evaluate(async () => {
    const path = '/src/bridge/EventBus.ts'
    const { EventBus, Events } = await import(/* @vite-ignore */ path)
    EventBus.emit(Events.LevelComplete, { stars: 1, shards: [1], time: 61.5, timeTrial: true })
  })
  await expect(page.getByText('第 1 名')).toBeVisible()
  await expect(page.locator('.trial-board li.new')).toContainText('1:01.50')
  await page.getByRole('button', { name: '回地圖' }).click()
  await expect(page.locator('.map-trial')).toContainText('1:01.50')
  await page.reload()
  await page.getByRole('button', { name: '繼續' }).click()
  await page.getByRole('button', { name: '計時挑戰：關' }).click()
  await page.getByRole('button', { name: /^1-1/ }).click()
  await expect(page.locator('.map-trial')).toContainText('1:01.50')
  expect(errors).toEqual([])
})

/** 開發模式下 LevelScene 掛在 window 上的東西（只列測試用到的） */
type DevWindow = {
  __scene: {
    boss?: { damage(n: number): void }
    startFinish(): void
    game: { scene: { getScene(key: string): { win(): void } } }
  }
  __session: {
    getState(): { boss: { name: string; hp: number } | null }
    setState(state: object): void
  }
}

/** 直接觸發踩到終點的流程（結算資料由場景自己算） */
const finishLevel = (page: Page) =>
  page.evaluate(() => (globalThis as unknown as DevWindow).__scene.startFinish())

test('成就：受過傷不算無傷、結算只報一次新的、清單會存檔', async ({ page }) => {
  const errors = watchErrors(page)
  await enterFirstLevel(page)
  const fresh = page.locator('.result-achievements b')
  await page.keyboard.press('h', { delay: 150 }) // H = 受傷
  await expect(page.getByLabel('血量 2', { exact: true })).toBeVisible()
  await finishLevel(page)
  await expect(fresh).toHaveText('★ 新手警長')

  await page.getByRole('button', { name: '再玩一次' }).click()
  await expect(page.getByLabel('血量 3', { exact: true })).toBeVisible()
  await page.waitForTimeout(1000)
  await finishLevel(page)
  await expect(fresh).toHaveText('★ 毫髮無傷')
  await page.screenshot({ path: 'test-results/achievement-result.png' })

  await page.getByRole('button', { name: '再玩一次' }).click()
  await expect(page.getByLabel('血量 3', { exact: true })).toBeVisible()
  await page.waitForTimeout(1000)
  await finishLevel(page)
  await expect(page.getByRole('heading', { name: '過關！' })).toBeVisible()
  await expect(fresh).toHaveCount(0)

  await page.getByRole('button', { name: '回地圖' }).click()
  await page.reload()
  await page.getByRole('button', { name: '繼續' }).click()
  await page.getByRole('button', { name: '成就' }).click()
  await expect(page.getByText('已達成 2 / 14')).toBeVisible()
  await expect(page.locator('.achievement-card li:not(.locked)')).toHaveText([
    /新手警長/,
    /毫髮無傷/,
  ])
  await expect(page.getByText('（0 / 54）')).toBeVisible()
  await page.screenshot({ path: 'test-results/achievement-list.png' })
  await page.getByRole('button', { name: '返回', exact: true }).click()
  await expect(page.locator('.achievement-card')).toHaveCount(0)
  expect(errors).toEqual([])
})

/** 放一份破關存檔，從世界地圖進入 BOSS 連戰 */
async function enterBossRush(page: Page) {
  await page.addInitScript(() => {
    const slot = {
      levels: { 'w6-boss': { shards: [], bestStars: 0, bestTime: { blue: 99 } } },
      flags: { 'story:prequel': true, 'story:prologue': true, 'story:ending': true },
    }
    localStorage.setItem(
      'penguin-star-progress',
      JSON.stringify({ state: { slots: [slot, null, null] }, version: 2 }),
    )
  })
  await page.goto('/')
  await page.getByRole('button', { name: '繼續' }).click()
  const rush = page.getByRole('button', { name: 'BOSS 連戰' })
  await expect(rush).toBeVisible()
  // 還沒看過的通關劇情會先播，略過
  const skip = page.getByRole('button', { name: /跳過/ })
  while (await skip.isVisible()) await skip.click()
  await rush.click()
  await expect(page.locator('.hud-trial span')).toHaveText(/^第 1 \/ 8 場 0:0/)
}

/** 等入場演出結束，一擊打倒 BOSS（流程是真的，只省掉打的過程） */
const beatBoss = (page: Page, name: string) =>
  page.waitForFunction(
    (bossName) => {
      const { __scene, __session } = globalThis as unknown as DevWindow
      if (__session?.getState().boss?.name !== bossName) return false
      __scene.boss?.damage(999)
      return __session.getState().boss?.hp === 0
    },
    name,
    { timeout: 20_000 },
  )

const setSession = (page: Page, state: object) =>
  page.evaluate((s) => (globalThis as unknown as DevWindow).__session.setState(s), state)

const savedLevels = (page: Page) =>
  page.evaluate(
    () => JSON.parse(localStorage.getItem('penguin-star-progress')!).state.slots[0].levels,
  )

test('BOSS 連戰：8 場接著打、每場補血、全勝上榜', async ({ page }) => {
  const errors = watchErrors(page)
  await enterBossRush(page)
  const before = await savedLevels(page)
  const clock = page.locator('.hud-trial span')
  await setSession(page, { hp: 1 })
  await beatBoss(page, '滾雪球大熊')
  await expect(clock).toHaveText(/^第 2 \/ 8 場/)
  await expect(page.getByLabel('血量 2', { exact: true })).toBeVisible()
  await setSession(page, { lives: 99 }) // 企鵝站著不動，不要讓 BOSS 的攻擊中斷流程
  const rest = ['響尾蛇鏢客', '貓頭鷹魔術師', '鮟鱇燈籠王', '機械布穀鳥', '海象男爵', '暗霧星靈']
  for (const [i, name] of rest.entries()) {
    await beatBoss(page, name)
    await expect(clock).toHaveText(new RegExp(`^第 ${i + 3} / 8 場`))
  }
  await expect(page.locator('.boss-name')).toHaveText('黑霧水晶')
  await page.evaluate(() =>
    (globalThis as unknown as DevWindow).__scene.game.scene.getScene('FinalShooterScene').win(),
  )
  await expect(page.getByRole('heading', { name: '連戰成功！' })).toBeVisible()
  await expect(page.getByText('8 / 8', { exact: true })).toBeVisible()
  await expect(page.getByText('第 1 名')).toBeVisible()
  await expect(page.locator('.trial-board li')).toHaveCount(1)
  await expect(page.locator('.result-achievements b')).toHaveText('★ 守護星空、連戰連勝')
  await page.getByRole('button', { name: '再挑戰一次' }).click()
  await expect(clock).toHaveText(/^第 1 \/ 8 場 0:0/)
  await expect(page.getByLabel('殘機 3')).toBeVisible()
  expect(await savedLevels(page)).toEqual(before)
  expect(errors).toEqual([])
})

test('BOSS 連戰：倒下重打同一隻，命用完就結算、不上榜', async ({ page }) => {
  const errors = watchErrors(page)
  await enterBossRush(page)
  const before = await savedLevels(page)
  const clock = page.locator('.hud-trial span')
  await beatBoss(page, '滾雪球大熊')
  await expect(page.locator('.boss-name')).toHaveText('響尾蛇鏢客')
  await setSession(page, { lives: 2, hp: 1 })
  await page.keyboard.press('h', { delay: 150 }) // H = 受傷
  await expect(page.getByLabel('殘機 1')).toBeVisible()
  await expect(page.getByLabel('血量 3', { exact: true })).toBeVisible()
  await expect(clock).toHaveText(/^第 2 \/ 8 場/)
  await page.waitForTimeout(2500) // 等死亡演出播完、重生
  await expect(page.locator('.boss-name')).toHaveText('響尾蛇鏢客')
  await setSession(page, { hp: 1 })
  await page.keyboard.press('h', { delay: 150 })
  await expect(page.getByRole('heading', { name: '挑戰結束' })).toBeVisible()
  await expect(page.getByText('1 / 8', { exact: true })).toBeVisible()
  await expect(page.getByText('還沒有紀錄')).toBeVisible()
  await page.getByRole('button', { name: '回地圖' }).click()
  await expect(page.getByRole('button', { name: 'BOSS 連戰' })).toBeVisible()
  expect(await savedLevels(page)).toEqual(before)
  expect(errors).toEqual([])
})

test.describe('手機', () => {
  test.use({ viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true })

  test('搖桿 + 跳躍同時按、暫停、直式提示', async ({ page }) => {
    const errors = watchErrors(page)
    await enterFirstLevel(page)

    const center = async (selector: string) => {
      const box = (await page.locator(selector).boundingBox())!
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    }
    const stick = await center('.touch-stick')
    const jump = await center('.touch-pad.jump')
    const right = { x: stick.x + 45, y: stick.y, id: 1 }
    const cdp = await page.context().newCDPSession(page)
    const send = (
      type: 'touchStart' | 'touchMove' | 'touchEnd',
      touchPoints: { x: number; y: number; id: number }[],
    ) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })

    const start = await penguin(page)
    await send('touchStart', [{ ...stick, id: 1 }])
    await send('touchMove', [right])
    await page.waitForTimeout(800)
    await send('touchStart', [right, { ...jump, id: 2 }])
    await expect.poll(async () => (await penguin(page)).y).toBeLessThan(start.y - 20)
    await send('touchEnd', [])
    expect((await penguin(page)).x).toBeGreaterThan(start.x + 50)

    // 放開後會停下來
    await page.waitForTimeout(1500)
    const stopped = (await penguin(page)).x
    await page.waitForTimeout(500)
    expect((await penguin(page)).x).toBe(stopped)

    await page.locator('.touch-pad.pause').tap()
    await expect(page.getByRole('heading', { name: '暫停' })).toBeVisible()
    await page.getByRole('button', { name: '全螢幕切換' }).tap()
    await page.waitForFunction('!!document.fullscreenElement')
    await page.getByRole('button', { name: '全螢幕切換' }).tap()
    await page.waitForFunction('!document.fullscreenElement')
    await page.getByRole('button', { name: '繼續' }).tap()
    await expect(page.locator('.touch-stick')).toBeVisible()

    await page.setViewportSize({ width: 360, height: 740 })
    await expect(page.getByText('請把手機轉成橫的')).toBeVisible()
    await expect(page.getByRole('heading', { name: '暫停' })).toBeAttached()
    expect(errors).toEqual([])
  })
})
