import { test, expect } from './fixtures'
import {
	daysAgo,
	dayCard,
	expenseRow,
	isoDay,
	sheet,
	toast,
	typeAmount,
	waitForCategories,
} from './helpers'

test.describe('Add expense', () => {
	test('adds an expense from the + tab', async ({ authedPage: page, account }) => {
		await account.createCategory('Food', '🍔')
		await account.createCategory('Transport', '🚕')
		await page.goto('/')
		await waitForCategories(page)

		await page.getByRole('button', { name: 'Add expense', exact: true }).click()
		const dialog = sheet(page)
		await expect(dialog.getByText('New expense')).toBeVisible()
		// Today is pre-selected
		await expect(dialog.locator('input[type="date"]')).toHaveValue(isoDay(new Date()))
		await expect(dialog.getByRole('button', { name: 'Today' })).toHaveAttribute(
			'aria-pressed',
			'true',
		)

		await typeAmount(dialog, '12.5')
		await dialog.getByPlaceholder('Add note').fill('Taxi home')
		await dialog.getByRole('button', { name: /Transport/ }).click()
		await dialog.getByRole('button', { name: 'Save' }).click()

		await expect(toast(page, 'Expense added successfully')).toBeVisible()
		await expect(dialog).toBeHidden()

		const row = expenseRow(page, 'Taxi home')
		await expect(row).toContainText('🚕')
		await expect(row).toContainText('12.50')
		await expect(dayCard(page, new Date())).toContainText('12.50')
		await expect(page.getByTestId('week-total')).toHaveText('12.5')

		const [saved] = await account.getExpenses()
		expect(saved).toMatchObject({ title: 'Taxi home', amount: '12.5', currency: 'USD' })
		expect(saved.category.name).toBe('Transport')
	})

	test('numpad allows at most two decimals and supports backspace', async ({
		authedPage: page,
		account,
	}) => {
		await account.createCategory('Food', '🍔')
		await page.goto('/')
		await waitForCategories(page)
		await page.getByRole('button', { name: 'Add expense', exact: true }).click()
		const dialog = sheet(page)
		const amount = dialog.getByTestId('amount')
		const save = dialog.getByRole('button', { name: 'Save' })

		await expect(amount).toHaveText('0')
		await expect(save).toBeDisabled()

		await typeAmount(dialog, '012.345')
		await expect(amount).toHaveText('12.34')
		await typeAmount(dialog, '.')
		await expect(amount).toHaveText('12.34')
		await expect(save).toBeEnabled()

		const backspace = dialog.getByRole('button', { name: 'Backspace' })
		await backspace.click()
		await expect(amount).toHaveText('12.3')
		for (let i = 0; i < 5; i++) await backspace.click()
		await expect(amount).toHaveText('0')
		await expect(save).toBeDisabled()
	})

	test('cannot save without a category', async ({ authedPage: page }) => {
		await page.goto('/')
		await page.getByRole('button', { name: 'Add expense', exact: true }).click()
		const dialog = sheet(page)
		await typeAmount(dialog, '5')
		await expect(dialog.getByRole('button', { name: 'Save' })).toBeDisabled()
	})

	test('uses the amount as the title when no title is entered', async ({
		authedPage: page,
		account,
	}) => {
		await account.createCategory('Food', '🍔')
		await page.goto('/')
		await waitForCategories(page)
		await page.getByRole('button', { name: 'Add expense', exact: true }).click()
		await typeAmount(sheet(page), '7')
		await sheet(page).getByRole('button', { name: 'Save' }).click()

		await expect(expenseRow(page, '$7')).toBeVisible()
	})

	test('the day + button pre-selects that day', async ({ authedPage: page, account }) => {
		const category = await account.createCategory('Food', '🍔')
		const lastWeek = daysAgo(7)
		await account.createExpense({
			title: 'Old lunch',
			amount: 10,
			category: category._id,
			createdAt: lastWeek,
		})
		await page.goto('/')
		await page.getByRole('button', { name: 'Previous week' }).click()

		await dayCard(page, lastWeek)
			.getByRole('button', { name: 'Add expense on this day' })
			.click()
		await expect(sheet(page).locator('input[type="date"]')).toHaveValue(isoDay(lastWeek))
		await expect(sheet(page).getByTestId('date-picker')).toHaveAttribute(
			'data-selected',
			'true',
		)
		await expect(sheet(page).getByRole('button', { name: 'Today' })).toHaveAttribute(
			'aria-pressed',
			'false',
		)
	})

	test('the Yesterday chip saves the expense on the previous day', async ({
		authedPage: page,
		account,
	}) => {
		await account.createCategory('Food', '🍔')
		await page.goto('/')
		await waitForCategories(page)
		await page.getByRole('button', { name: 'Add expense', exact: true }).click()
		const dialog = sheet(page)

		await dialog.getByRole('button', { name: 'Yesterday' }).click()
		await expect(dialog.getByRole('button', { name: 'Yesterday' })).toHaveAttribute(
			'aria-pressed',
			'true',
		)
		await expect(dialog.locator('input[type="date"]')).toHaveValue(isoDay(daysAgo(1)))
		await typeAmount(dialog, '3')
		await dialog.getByRole('button', { name: 'Save' }).click()
		await expect(dialog).toBeHidden()

		const [saved] = await account.getExpenses()
		expect(isoDay(new Date(saved.createdAt))).toBe(isoDay(daysAgo(1)))
	})

	test('the date picker does not allow future days', async ({ authedPage: page }) => {
		await page.goto('/')
		await page.getByRole('button', { name: 'Add expense', exact: true }).click()
		await expect(sheet(page).locator('input[type="date"]')).toHaveAttribute(
			'max',
			isoDay(new Date()),
		)
	})
})

test.describe('Multi-currency', () => {
	test('keeps the original amount and totals the converted one', async ({
		authedPage: page,
		account,
	}) => {
		await account.createCategory('Food', '🍔')
		await page.goto('/')
		await waitForCategories(page)
		await page.getByRole('button', { name: 'Add expense', exact: true }).click()
		const dialog = sheet(page)

		await dialog.locator('select').selectOption('EUR')
		await expect(dialog.getByText('€').first()).toBeVisible()
		await typeAmount(dialog, '10')
		await dialog.getByPlaceholder('Add note').fill('Croissant')
		await dialog.getByRole('button', { name: 'Save' }).click()

		// Row shows 10 €, totals use USD at the seeded rate (1 USD = 0.5 EUR)
		const row = expenseRow(page, 'Croissant')
		await expect(row).toContainText('10.00')
		await expect(row).toContainText('€')
		await expect(dayCard(page, new Date()).locator('header')).toContainText('20.00')
		await expect(page.getByTestId('week-total')).toHaveText('20')

		const [saved] = await account.getExpenses()
		expect(saved).toMatchObject({ currency: 'EUR', defaultCurrency: 'USD' })
		expect(saved.defaultCurrencyAmount).toBeCloseTo(20)
	})

	test('remembers the last used currency', async ({ authedPage: page, account }) => {
		await account.createCategory('Food', '🍔')
		await page.goto('/')
		await waitForCategories(page)
		await page.getByRole('button', { name: 'Add expense', exact: true }).click()
		await sheet(page).locator('select').selectOption('PLN')
		await typeAmount(sheet(page), '4')
		await sheet(page).getByRole('button', { name: 'Save' }).click()
		await expect(sheet(page)).toBeHidden()

		await page.getByRole('button', { name: 'Add expense', exact: true }).click()
		await expect(sheet(page).locator('select')).toHaveValue('PLN')
	})
})

test.describe('Edit expense', () => {
	test('opens pre-filled and saves changes', async ({ authedPage: page, account }) => {
		const food = await account.createCategory('Food', '🍔')
		await account.createCategory('Fun', '🎉')
		await account.createExpense({ title: 'Pizza', amount: 15, category: food._id })
		await page.goto('/')

		await page.getByText('Pizza').click()
		const dialog = sheet(page)
		await expect(dialog.getByText('Edit expense')).toBeVisible()
		await expect(dialog.getByPlaceholder('Add note')).toHaveValue('Pizza')
		await expect(dialog.getByTestId('amount')).toHaveText('15')
		await expect(dialog.getByRole('button', { name: /Food/ })).toHaveAttribute(
			'aria-pressed',
			'true',
		)
		await expect(dialog.getByRole('button', { name: /Fun/ })).toHaveAttribute(
			'aria-pressed',
			'false',
		)

		await dialog.getByRole('button', { name: 'Backspace' }).click()
		await dialog.getByRole('button', { name: 'Backspace' }).click()
		await typeAmount(dialog, '18')
		await dialog.getByPlaceholder('Add note').fill('Pizza night')
		await dialog.getByRole('button', { name: /Fun/ }).click()
		await dialog.getByRole('button', { name: 'Save' }).click()

		await expect(toast(page, 'Expense updated successfully')).toBeVisible()
		const row = expenseRow(page, 'Pizza night')
		await expect(row).toContainText('🎉')
		await expect(row).toContainText('18.00')
		await expect(page.getByTestId('week-total')).toHaveText('18')

		const [saved] = await account.getExpenses()
		expect(saved).toMatchObject({ title: 'Pizza night', amount: '18' })
		expect(saved.category.name).toBe('Fun')
	})

	test('moving to another day keeps the original time of day', async ({
		authedPage: page,
		account,
	}) => {
		const category = await account.createCategory('Food', '🍔')
		const original = await account.createExpense({
			title: 'Breakfast',
			amount: 6,
			category: category._id,
		})
		const lastWeek = daysAgo(7)
		await page.goto('/')

		await page.getByText('Breakfast').click()
		await sheet(page).locator('input[type="date"]').fill(isoDay(lastWeek))
		await sheet(page).getByRole('button', { name: 'Save' }).click()

		await expect(toast(page, 'Expense updated successfully')).toBeVisible()
		await expect(page.getByText('Breakfast')).toBeHidden()
		await page.getByRole('button', { name: 'Previous week' }).click()
		await expect(page.getByText('Breakfast')).toBeVisible()

		const [saved] = await account.getExpenses()
		expect(isoDay(new Date(saved.createdAt))).toBe(isoDay(lastWeek))
		expect(saved.createdAt.slice(11)).toBe(original.createdAt.slice(11))
	})
})

test.describe('Delete expense', () => {
	test('deletes an expense', async ({ authedPage: page, account }) => {
		const category = await account.createCategory('Food', '🍔')
		await account.createExpense({ title: 'Soda', amount: 2, category: category._id })
		await page.goto('/')

		await page.getByText('Soda').click()
		await sheet(page).getByRole('button', { name: 'Delete expense' }).click()

		await expect(toast(page, 'Expense deleted successfully')).toBeVisible()
		await expect(page.getByText('Soda')).toBeHidden()
		await expect(page.getByText('No expenses recorded yet.')).toBeVisible()
		expect(await account.getExpenses()).toHaveLength(0)
	})

	test('restores the expense when the delete request fails', async ({
		authedPage: page,
		account,
	}) => {
		const category = await account.createCategory('Food', '🍔')
		await account.createExpense({ title: 'Soda', amount: 2, category: category._id })
		await page.route('**/api/expense/*', (route) =>
			route.request().method() === 'DELETE'
				? route.fulfill({ status: 500, json: { message: 'Server exploded' } })
				: route.continue(),
		)
		await page.goto('/')

		await page.getByText('Soda').click()
		await sheet(page).getByRole('button', { name: 'Delete expense' }).click()

		await expect(toast(page, 'Server exploded')).toBeVisible()
		await expect(page.getByText('Soda')).toBeVisible()
		expect(await account.getExpenses()).toHaveLength(1)
	})
})
