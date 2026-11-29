import { test, expect } from './fixtures'
import { dayCard, daysAgo, dayOfMonth, isoDay, monthName, sheet } from './helpers'

const fmt = (n) => n.toFixed(2)

test.describe('Week heatmap & daily list', () => {
	test('shows the current week and navigates between weeks', async ({
		authedPage: page,
		account,
	}) => {
		const category = await account.createCategory('Food', '🍔')
		const lastWeek = daysAgo(7)
		await account.createExpense({ title: 'Today lunch', amount: 15, category: category._id })
		await account.createExpense({
			title: 'Last week dinner',
			amount: 40,
			category: category._id,
			createdAt: lastWeek,
		})
		await page.goto('/')

		const next = page.getByRole('button', { name: 'Next week' })
		const weekTotal = page.getByTestId('week-total')

		await expect(weekTotal).toHaveText('15')
		await expect(page.getByText('Today lunch')).toBeVisible()
		await expect(page.getByText('Last week dinner')).toBeHidden()
		await expect(next).toBeDisabled()

		await page.getByRole('button', { name: 'Previous week' }).click()
		await expect(weekTotal).toHaveText('40')
		await expect(page.getByText('Last week dinner')).toBeVisible()
		await expect(page.getByText('Today lunch')).toBeHidden()
		await expect(dayCard(page, lastWeek)).toContainText('40.00')
		await expect(next).toBeEnabled()

		await next.click()
		await expect(weekTotal).toHaveText('15')
		await expect(next).toBeDisabled()
	})

	test('groups expenses per day with daily totals', async ({ authedPage: page, account }) => {
		const category = await account.createCategory('Food', '🍔')
		await account.createExpense({ title: 'Coffee', amount: 3.5, category: category._id })
		await account.createExpense({ title: 'Bagel', amount: 4, category: category._id })
		await page.goto('/')

		const today = dayCard(page, new Date())
		await expect(today.getByRole('listitem')).toHaveCount(2)
		await expect(today.locator('header')).toContainText('7.50')
	})
})

test.describe('Calendar heatmap', () => {
	test('shows month totals, average per day and the period total', async ({
		authedPage: page,
		account,
	}) => {
		const category = await account.createCategory('Food', '🍔')
		const now = new Date()
		const lastMonthDay = dayOfMonth(-1, 15)
		await account.createExpense({ title: 'Now', amount: 30, category: category._id })
		await account.createExpense({
			title: 'Before',
			amount: 62,
			category: category._id,
			createdAt: lastMonthDay,
		})
		await page.goto('/calendar')

		await expect(page.getByRole('heading', { name: 'Calendar' })).toBeVisible()
		await expect(page.getByText(`${fmt(92)} USD`)).toBeVisible()

		const monthBlock = (date) =>
			page.getByRole('heading', { level: 3, name: monthName(date) }).locator('xpath=../..')

		// Current month averages over the days elapsed so far
		const current = monthBlock(now)
		await expect(current).toContainText(fmt(30))
		await expect(current).toContainText(`${fmt(30 / now.getUTCDate())}/day`)

		// Past months average over the whole month
		const daysInLastMonth = new Date(
			Date.UTC(lastMonthDay.getUTCFullYear(), lastMonthDay.getUTCMonth() + 1, 0),
		).getUTCDate()
		const previous = monthBlock(lastMonthDay)
		await expect(previous).toContainText(fmt(62))
		await expect(previous).toContainText(`${fmt(62 / daysInLastMonth)}/day`)
	})

	test('tapping a day opens its expenses', async ({ authedPage: page, account }) => {
		const category = await account.createCategory('Food', '🍔')
		const day = dayOfMonth(-1, 15)
		await account.createExpense({
			title: 'Groceries',
			amount: 25,
			category: category._id,
			createdAt: day,
		})
		await account.createExpense({
			title: 'Snacks',
			amount: 5,
			category: category._id,
			createdAt: day,
		})
		await page.goto('/calendar')

		await page.locator(`[data-date="${isoDay(day)}"]`).click()
		const dialog = sheet(page)
		const label = day.toLocaleDateString('en-US', {
			weekday: 'long',
			month: 'long',
			day: 'numeric',
			timeZone: 'UTC',
		})
		await expect(dialog.getByText(label)).toBeVisible()
		await expect(dialog.getByText(`${fmt(30)} USD`)).toBeVisible()
		await expect(dialog.getByText('Groceries')).toBeVisible()
		await expect(dialog.getByText('Snacks')).toBeVisible()

		await dialog.getByRole('button', { name: 'Close' }).click()
		await expect(dialog).toBeHidden()

		await page.locator(`[data-date="${isoDay(dayOfMonth(-1, 10))}"]`).click()
		await expect(sheet(page).getByText('No expenses')).toBeVisible()
	})

	test('loads older months when scrolling up', async ({ authedPage: page, account }) => {
		const category = await account.createCategory('Food', '🍔')
		const old = dayOfMonth(-8, 15)
		await account.createExpense({
			title: 'Ancient',
			amount: 11,
			category: category._id,
			createdAt: old,
		})
		await page.goto('/calendar')

		const oldHeading = page.getByRole('heading', { level: 3, name: monthName(old) })
		await expect(
			page.getByRole('heading', { level: 3, name: monthName(new Date()) }),
		).toBeVisible()
		await expect(oldHeading).toBeHidden()

		await page.mouse.wheel(0, -100000)
		await expect(oldHeading).toBeAttached()
		await expect(oldHeading.locator('xpath=../..')).toContainText(fmt(11))

		// Nothing older than that: the next batch reports the end
		await page.mouse.wheel(0, -100000)
		await expect(page.getByText('No more expenses')).toBeVisible()
	})
})

test.describe('Weekly summaries', () => {
	test('breaks a week down by category', async ({ authedPage: page, account }) => {
		const food = await account.createCategory('Food', '🍔')
		const fun = await account.createCategory('Fun', '🎉')
		await account.createExpense({ title: 'Burger', amount: 10, category: food._id })
		await account.createExpense({ title: 'Fries', amount: 2.5, category: food._id })
		await account.createExpense({ title: 'Cinema', amount: 9, category: fun._id })
		await page.goto('/week')

		const week = page.getByRole('button', { name: new RegExp(`${fmt(21.5)}`) })
		await expect(week).toBeVisible()
		await expect(week).toHaveAttribute('aria-expanded', 'false')
		await week.click()
		await expect(week).toHaveAttribute('aria-expanded', 'true')

		const card = page.getByTestId('week-card').filter({ has: week })
		await expect(card.getByText('Food')).toBeVisible()
		await expect(card.getByText('Fun')).toBeVisible()
		await expect(card).toContainText(fmt(12.5))
		await expect(card).toContainText(fmt(9))

		await week.click()
		await expect(card.getByText('Food')).toBeHidden()
	})
})
