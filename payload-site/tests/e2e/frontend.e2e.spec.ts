import { test, expect } from '@playwright/test'

test.describe('Frontend', () => {
  test('can go on homepage', async ({ page }) => {
    await page.goto('/')

    await expect(page).toHaveTitle(/Charousse/)

    const heading = page.locator('h1').first()

    await expect(heading).toContainText(/Charousse/)
  })

  test('can go on calendar page', async ({ page }) => {
    await page.goto('/calendrier')

    await expect(page.locator('h1')).toHaveText('Calendrier')
  })

  test('can go on the seasonal issues index', async ({ page }) => {
    await page.goto('/rubrique')
    await expect(page.locator('h1')).toContainText(/rubrique|saison/i)
  })

  test('does not expose a GraphQL API', async ({ request }) => {
    const post = await request.post('/api/graphql', { data: { query: '{ __typename }' } })
    expect(post.status()).toBe(404)

    const get = await request.get('/api/graphql?query={__typename}')
    expect(get.status()).toBe(404)
  })
})
