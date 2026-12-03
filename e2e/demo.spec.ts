import { expect, test, type Page } from '@playwright/test'

// デモ（/demo、#64）。帯の「次に…」に従って押すだけで、それぞれの流れを最後まで通せることを確かめる。
// ほかの人の操作は、デモが間をおいて進める（src/demo/director.ts）。全部で 10 秒ほどかかる
const band = (page: Page) => page.getByRole('region', { name: 'デモの案内' })

async function start(page: Page, flow: string) {
  await page.goto('/')
  await page.getByRole('button', { name: 'デモで試す' }).click()
  await page.getByRole('button', { name: new RegExp(flow) }).click()
  await page.getByRole('button', { name: 'デモを始める' }).click()
}

test('ホストの流れを、帯に従って最後まで通せる。データは残らない', async ({ page }) => {
  test.setTimeout(60_000)
  await start(page, 'ルームを作り、ペアを発表する')

  await expect(band(page)).toContainText('次に押す：「ルームを作る」')
  await page.getByRole('button', { name: 'ルームを作る' }).click()
  await page.getByRole('button', { name: /^お題 01/ }).click()
  await page.getByRole('button', { name: 'このお題でルームを作る' }).click()
  await expect(page).toHaveURL(/\/host\/DEMO$/)

  // 自分のスマホで参加する 3 人は、デモが QR から参加させる。その間、帯にはデモが進めていることが出る
  await expect(band(page)).toContainText('が QR を読み、入力しています')

  // スマホを持たない人（リク）は、ホストが手動で登録し、ホストの端末で選ぶ
  await expect(band(page)).toContainText('リクの「参加者を手動で追加」', { timeout: 30_000 })
  await page.getByRole('button', { name: '参加者を手動で追加' }).click()
  await page.getByRole('textbox', { name: 'ニックネーム' }).fill('リク')
  await page.getByRole('radio', { name: '男性' }).check()
  await page.getByRole('button', { name: '登録する' }).click()
  await expect(band(page)).toContainText('リクの「この端末で選ぶ」')
  await page.getByRole('button', { name: 'この端末で選ぶ' }).click()
  await page.getByRole('button', { name: '私はリクです' }).click()
  await page.getByRole('button', { name: /^企業理念 / }).first().click()
  await page.getByRole('button', { name: 'これにする' }).click()

  await expect(band(page)).toContainText('次に押す：「登録完了を宣言」')
  await page.getByRole('button', { name: '登録完了を宣言' }).click()
  await expect(page.getByRole('heading', { name: '結果を発表しました' })).toBeVisible()
  await expect(band(page)).toContainText('デモはここまで')

  await page.getByRole('button', { name: 'デモを終える' }).click()
  await expect(page).toHaveURL(/\/demo$/)
  const leftovers = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes('DEMO') || localStorage.getItem(k)?.includes('DEMO')))
  expect(leftovers).toEqual([])
})

test('参加者の流れを、帯に従って最後まで通せる', async ({ page }) => {
  test.setTimeout(60_000)
  await start(page, 'QR から参加し、結果を受け取る')

  await expect(band(page)).toContainText('次に入れる：ニックネーム「ソラ」')
  await page.getByRole('textbox', { name: 'ニックネーム' }).fill('ソラ')
  await page.getByRole('radio', { name: '男性' }).check()
  await page.getByRole('button', { name: '参加する' }).click()
  await page.getByRole('button', { name: /^企業理念 / }).first().click()
  await page.getByRole('button', { name: 'これにする' }).click()
  // 待つ間、帯にはデモが進めていること（ほかの人の参加）が出る
  await expect(band(page)).toContainText(/を手動で登録しています|が QR を読み、入力しています/)

  // ほかの 3 人の参加と選択、ホストの宣言はデモが進め、自分の端末に結果が届く
  await expect(band(page)).toContainText('自分の端末に結果が届きました', { timeout: 30_000 })
})

test('参加者の流れで、デモの人と同じ名前で参加しても、デモはその人の分を選ばず、ほかの人を先に参加させる', async ({ page }) => {
  test.setTimeout(60_000)
  await start(page, '参加者で試す')
  await page.getByRole('textbox', { name: 'ニックネーム' }).fill('メイ')
  await page.getByRole('radio', { name: '女性' }).check()
  await page.getByRole('button', { name: '参加する' }).click()

  // 自分が理念を選ぶ前から、ほかの人が入ってくる。デモの「メイ」は、自分とは別に参加する
  const room = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('cp-pair:room:DEMO') ?? 'null') as { participants: { name: string; selectedCompanyId: number | null }[] })
  await expect.poll(async () => (await room()).participants.filter((p) => p.name === 'メイ').length, { timeout: 30_000 }).toBe(2)
  // デモの 3 人が選び終えても、自分（最初に参加したメイ）の分は選ばれていない
  await expect.poll(async () => (await room()).participants.filter((p) => p.selectedCompanyId !== null).length, { timeout: 30_000 }).toBe(3)
  expect((await room()).participants[0].selectedCompanyId).toBeNull()
})

test('流れの外の画面へ移ると、デモは終わり、データは残らない', async ({ page }) => {
  await start(page, '参加者で試す')
  await expect(band(page)).toBeVisible()
  await page.getByRole('link', { name: /CP PAIR/ }).first().click()

  await expect(page).toHaveURL(/\/$/)
  await expect(band(page)).toHaveCount(0)
  const leftovers = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes('DEMO') || localStorage.getItem(k)?.includes('DEMO')))
  expect(leftovers).toEqual([])
})
