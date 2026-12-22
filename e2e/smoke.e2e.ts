import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

/** 開發模式下 LevelScene 把企鵝的位置寫在 <body data-penguin="x,腳底y"> */
async function penguin(page: Page) {
  const [x, y] = ((await page.locator('body').getAttribute('data-penguin')) ?? '0,0').split(',')
  return { x: Number(x), y: Number(y) }
}

/** 標題 → 新遊戲 → 跳過序章 → 進入 W1-1，等企鵝站好 */
async function enterFirstLevel(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: '開始遊戲' }).click()
  await page
    .getByRole('button', { name: /新遊戲/ })
    .first()
    .click()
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
