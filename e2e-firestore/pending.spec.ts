import { expect, test, type Page } from '@playwright/test'

// 応答を待つ間の表示と、二重に送れないことを確かめる（#37）。
// エミュレーター（127.0.0.1:8080）への通信を 1 回ごとに遅らせ、遅い回線を再現する

const DELAY_MS = 2000

/** この画面から Firestore への通信を、slow.on の間だけ遅らせる */
async function slowFirestore(page: Page) {
  const slow = { on: false }
  await page.route('http://127.0.0.1:8080/**', async (route) => {
    if (slow.on) await new Promise((resolve) => setTimeout(resolve, DELAY_MS))
    await route.continue().catch(() => {})
  })
  return slow
}

function roomIdOf(page: Page): string {
  const match = new URL(page.url()).pathname.match(/^\/host\/([^/]+)/)
  if (!match) throw new Error(`ルームの ID が URL にありません: ${page.url()}`)
  return match[1]
}

async function createRoom(page: Page) {
  await page.goto('/new')
  await page.getByRole('button', { name: /^お題 01/ }).click()
  await page.getByRole('button', { name: 'このお題でルームを作る' }).click()
  await expect(page.getByRole('heading', { name: '参加者を集める' })).toBeVisible()
  await expect(page.getByText('QR コードか URL を共有')).toBeVisible()
}

test('ルームを作る間は、作っていることを示し、押せない', async ({ page }) => {
  const slow = await slowFirestore(page)
  await page.goto('/new')
  await page.getByRole('button', { name: /^お題 01/ }).click()
  slow.on = true
  await page.getByRole('button', { name: 'このお題でルームを作る' }).click()

  const pending = page.getByRole('button', { name: 'ルームを作っています' })
  await expect(pending).toBeVisible({ timeout: 1000 })
  await expect(pending).toBeDisabled()
  await expect(page.getByRole('heading', { name: '参加者を集める' })).toBeVisible({ timeout: 30_000 })
})

test('「登録する」は、応答を待つ間に何度押しても 1 人だけ登録する', async ({ page }) => {
  const slow = await slowFirestore(page)
  await createRoom(page)
  await page.getByRole('button', { name: '参加者を手動で追加' }).click()
  const nickname = page.getByRole('textbox', { name: 'ニックネーム' })
  await nickname.fill('ハルト')
  await page.getByRole('radio', { name: '男性' }).check()
  slow.on = true
  await page.getByRole('button', { name: '登録する' }).click()

  const pending = page.getByRole('button', { name: '登録しています' })
  await expect(pending).toBeVisible({ timeout: 1000 })
  await expect(pending).toBeDisabled()
  await expect(page.getByRole('button', { name: 'やめる' })).toBeDisabled()
  // キーボードの送信でも送り直さない
  await nickname.press('Enter')

  await expect(page.getByRole('button', { name: '参加者を手動で追加' })).toBeVisible({ timeout: 30_000 })
  slow.on = false
  await page.reload()
  await expect(page.getByText('QR コードか URL を共有')).toBeVisible()
  await expect(page.getByRole('button', { name: 'ハルトさんを削除' })).toHaveCount(1)
})

test('参加する間は、参加していることを示し、押せない', async ({ page, browser }) => {
  await createRoom(page)
  const roomId = roomIdOf(page)
  const context = await browser.newContext({ baseURL: test.info().project.use.baseURL })
  const mei = await context.newPage()
  const slow = await slowFirestore(mei)
  await mei.goto(`/r/${roomId}`)
  await expect(mei.getByRole('heading', { name: 'ゲームに参加する' })).toBeVisible()
  await mei.getByRole('textbox', { name: 'ニックネーム' }).fill('メイ')
  await mei.getByRole('radio', { name: '女性' }).check()
  slow.on = true
  await mei.getByRole('button', { name: '参加する' }).click()

  const pending = mei.getByRole('button', { name: '参加しています' })
  await expect(pending).toBeVisible({ timeout: 1000 })
  await expect(pending).toBeDisabled()
  await expect(mei.getByRole('button', { name: /^企業理念 / }).first()).toBeVisible({ timeout: 30_000 })
  await context.close()
})

test('ルームの URL を開いたら、届く前から開いていることを示す', async ({ page, browser }) => {
  await createRoom(page)
  const roomId = roomIdOf(page)
  const context = await browser.newContext({ baseURL: test.info().project.use.baseURL })
  const mei = await context.newPage()
  const slow = await slowFirestore(mei)
  slow.on = true
  await mei.goto(`/r/${roomId}`)

  await expect(mei.getByRole('status')).toHaveText(`ルーム ${roomId} を開いています`, { timeout: 1000 })
  await expect(mei.getByRole('heading', { name: 'ゲームに参加する' })).toBeVisible({ timeout: 30_000 })
  await context.close()
})
