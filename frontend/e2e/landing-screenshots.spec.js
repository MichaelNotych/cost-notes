// Regenerates every screenshot on the landing page (public/landing/*.png).
// Skipped in the normal test run; to update the images:
//   SCREENSHOTS=1 npx playwright test e2e/landing-screenshots.spec.js
import { fileURLToPath } from 'node:url'
import { test, expect } from './fixtures'
import { DAY_MS, sheet, typeAmount, waitForCategories } from './helpers'

const OUT = fileURLToPath(new URL('../public/landing/', import.meta.url))

test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to regenerate landing screenshots')

// Same size as app-home.png: 390x844 CSS px at 2x = 780x1688
test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })

const CATEGORIES = [
	['Food', '🍔'],
	['Coffee', '☕'],
	['Transport', '🚕'],
	['Groceries', '🛒'],
	['Fun', '🎉'],
	['Home', '🏠'],
]

// Deterministic pseudo-random numbers, so every run produces the same pictures
const rng = (seed) => () => {
	seed = (seed * 16807) % 2147483647
	return seed / 2147483647
}

const seedAccount = async (account) => {
	const categories = {}
	for (const [name, emoji] of CATEGORIES) {
		categories[name] = (await account.createCategory(name, emoji))._id
	}

	const now = Date.now()
	// i-th expense of the day d days ago; spaced by minutes so it never crosses into another day
	const at = (d, i) => new Date(now - d * DAY_MS - i * 60 * 1000)

	// The last 7 days: a fixed, varied set, so every day of the week on Home has spending
	const recent = [
		[
			['Transport', 'Taxi home', 12.3],
			['Food', 'Ramen lunch', 14.9],
			['Coffee', 'Flat white', 4.5],
		],
		[
			['Fun', 'Cinema tickets', 24],
			['Groceries', 'Weekly groceries', 62.4],
			['Coffee', 'Cappuccino', 3.8],
		],
		[
			['Transport', 'Metro card', 30],
			['Food', 'Burrito', 11.5],
		],
		[
			['Food', 'Croissant & latte', 7.2],
			['Home', 'Light bulbs', 9.9],
			['Coffee', 'Espresso', 2.8],
		],
		[
			['Food', 'Sushi with friends', 38.6],
			['Transport', 'Bus ticket', 2.5],
		],
		[
			['Groceries', 'Farmers market', 21.4],
			['Coffee', 'Flat white', 4.5],
		],
		[
			['Home', 'Plant pot', 16],
			['Food', 'Pho', 12.8],
			['Coffee', 'Cold brew', 4.9],
		],
	]
	for (const [d, day] of recent.entries()) {
		for (const [i, [category, title, amount]] of day.entries()) {
			await account.createExpense({
				title,
				amount,
				category: categories[category],
				createdAt: at(d, i),
			})
		}
	}

	// Older days: about three months of random everyday spending, busier on weekends,
	// so the calendar has patterns to show
	const random = rng(42)
	const items = [
		['Coffee', 'Flat white', 3, 6],
		['Food', 'Lunch', 9, 18],
		['Groceries', 'Groceries', 15, 70],
		['Transport', 'Taxi', 7, 25],
		['Fun', 'Cinema', 12, 30],
		['Home', 'Kitchen stuff', 10, 60],
	]
	for (let d = recent.length; d < 90; d++) {
		const weekend = [0, 6].includes(at(d, 0).getUTCDay())
		const count = Math.floor(random() * (weekend ? 4 : 3))
		for (let i = 0; i < count; i++) {
			const [category, title, min, max] = items[Math.floor(random() * items.length)]
			const amount = Math.round((min + random() * (max - min)) * 100) / 100
			await account.createExpense({
				title,
				amount,
				category: categories[category],
				createdAt: at(d, i),
			})
		}
	}
}

test('landing page screenshots', async ({ authedPage: page, account }) => {
	test.setTimeout(120_000)
	await seedAccount(account)

	// Hero: the home screen with the week heatmap and the daily feed
	await page.goto('/')
	await waitForCategories(page)
	await expect(page.getByTestId('day-card').first()).toBeVisible()
	await page.waitForTimeout(500)
	await page.screenshot({ path: `${OUT}app-home.png` })

	// Add in seconds: the new-expense sheet, filled in
	await page.getByRole('button', { name: 'Add expense', exact: true }).click()
	let dialog = sheet(page)
	await expect(dialog.getByText('New expense')).toBeVisible()
	await typeAmount(dialog, '4.5')
	await dialog.getByPlaceholder('Add note').fill('Flat white')
	await dialog.getByRole('button', { name: /Coffee/ }).click()
	await page.waitForTimeout(500)
	await page.screenshot({ path: `${OUT}app-add.png` })

	// Any currency: the same sheet in euros
	await page.keyboard.press('Escape')
	await page.goto('/')
	await waitForCategories(page)
	await page.getByRole('button', { name: 'Add expense', exact: true }).click()
	dialog = sheet(page)
	await dialog.locator('select').selectOption('EUR')
	await expect(dialog.getByText('€').first()).toBeVisible()
	await typeAmount(dialog, '28')
	await dialog.getByPlaceholder('Add note').fill('Dinner in Lisbon')
	await dialog.getByRole('button', { name: /Food/ }).click()
	await page.waitForTimeout(500)
	await page.screenshot({ path: `${OUT}app-currency.png` })

	// Calendar view
	await page.goto('/calendar')
	await expect(page.getByRole('heading', { name: 'Calendar' })).toBeVisible()
	await page.waitForTimeout(500)
	await page.screenshot({ path: `${OUT}app-calendar.png` })
})
