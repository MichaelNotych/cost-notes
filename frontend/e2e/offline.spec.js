import { test, expect } from './fixtures'
import { expenseRow, sheet, toast, typeAmount, waitForCategories } from './helpers'

const addExpense = async (page, title, amount) => {
	await waitForCategories(page)
	await page.getByRole('button', { name: 'Add expense', exact: true }).click()
	await typeAmount(sheet(page), amount)
	await sheet(page).getByPlaceholder('Add note').fill(title)
	await sheet(page).getByRole('button', { name: 'Save' }).click()
}

test.describe('Offline queue & auto-sync', () => {
	test('queues expenses offline and syncs them when back online', async ({
		authedPage: page,
		account,
		context,
	}) => {
		await account.createCategory('Food', '🍔')
		await page.goto('/')
		await expect(page.getByText('No expenses recorded yet.')).toBeVisible()

		await context.setOffline(true)
		await addExpense(page, 'Street food', '8')

		await expect(
			toast(page, "You're offline — expense saved and will sync automatically"),
		).toBeVisible()
		const row = expenseRow(page, 'Street food')
		await expect(row).toContainText('pending')
		await expect(page.getByTestId('week-total')).toHaveText('8')

		// Pending expenses can't be edited yet
		await row.click()
		await expect(toast(page, 'This expense will be editable once it syncs')).toBeVisible()
		await expect(sheet(page)).toBeHidden()
		expect(await account.getExpenses()).toHaveLength(0)

		await context.setOffline(false)
		await expect(toast(page, 'Synced 1 offline expense')).toBeVisible()
		await expect(row).not.toContainText('pending')

		const [saved] = await account.getExpenses()
		expect(saved).toMatchObject({ title: 'Street food', amount: '8' })
	})

	test('the queue survives an app restart and syncs on start', async ({
		authedPage: page,
		account,
	}) => {
		await account.createCategory('Food', '🍔')
		// The connection drops for expense uploads only, so the app itself still loads
		await page.route('**/api/expense', (route) => route.abort('internetdisconnected'))
		await page.goto('/')

		await addExpense(page, 'Night bus', '3')
		await addExpense(page, 'Water', '1')
		await expect(expenseRow(page, 'Night bus')).toContainText('pending')
		await expect(expenseRow(page, 'Water')).toContainText('pending')
		await expect(sheet(page)).toBeHidden()

		await page.reload()
		await expect(expenseRow(page, 'Night bus')).toContainText('pending')
		await expect(expenseRow(page, 'Water')).toContainText('pending')

		await page.unroute('**/api/expense')
		await page.reload()
		await expect(toast(page, 'Synced 2 offline expenses')).toBeVisible()
		await expect(expenseRow(page, 'Night bus')).not.toContainText('pending')
		expect(await account.getExpenses()).toHaveLength(2)
	})
})

test.describe('Instant start from cache', () => {
	test('renders cached expenses and categories before the network answers', async ({
		authedPage: page,
		account,
	}) => {
		const category = await account.createCategory('Food', '🍔')
		await account.createExpense({ title: 'Cached lunch', amount: 9, category: category._id })
		await page.goto('/')
		await expect(page.getByText('Cached lunch')).toBeVisible()

		// From now on the API never answers
		await page.route('**/api/**', () => {})
		await page.reload()
		await expect(page.getByText('Cached lunch')).toBeVisible()
		await expect(page.getByTestId('week-total')).toHaveText('9')

		await page.getByRole('link', { name: 'Settings' }).click()
		await expect(page.getByText('Food')).toBeVisible()
	})

	test('renders cached calendar totals before the network answers', async ({
		authedPage: page,
		account,
	}) => {
		const category = await account.createCategory('Food', '🍔')
		await account.createExpense({ title: 'Dinner', amount: 21, category: category._id })
		await page.goto('/calendar')
		await expect(page.getByText('21.00 USD')).toBeVisible()

		await page.route('**/api/**', () => {})
		await page.reload()
		await expect(page.getByText('21.00 USD')).toBeVisible()
	})
})
