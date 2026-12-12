import { test, expect } from './fixtures'
import { sheet, toast } from './helpers'

test.describe('Category management', () => {
	test('creates a category', async ({ authedPage: page, account }) => {
		await page.goto('/settings')
		await expect(page.getByRole('heading', { name: 'Categories' })).toBeVisible()

		await page.getByRole('button', { name: 'Create category' }).click()
		await expect(sheet(page).getByText('New category')).toBeVisible()
		await page.getByPlaceholder('🏷️').fill('🛒')
		await page.getByPlaceholder('Category name').fill('Groceries')
		await page.getByRole('button', { name: 'Create', exact: true }).click()

		await expect(toast(page, 'Category added successfully')).toBeVisible()
		await expect(sheet(page)).toBeHidden()
		await expect(page.getByText('Groceries')).toBeVisible()

		const [saved] = await account.getCategories()
		expect(saved).toMatchObject({ name: 'Groceries', emoji: '🛒' })
	})

	test('validates the create form and starts fresh when reopened', async ({
		authedPage: page,
		account,
	}) => {
		await page.goto('/settings')
		await page.getByRole('button', { name: 'Create category' }).click()
		const create = page.getByRole('button', { name: 'Create', exact: true })

		// Untouched fields are undefined, so zod reports its generic message
		await create.click()
		await expect(page.getByText('Required', { exact: true })).toHaveCount(2)

		// Cleared fields are empty strings and get the form's own messages
		for (const placeholder of ['🏷️', 'Category name']) {
			await page.getByPlaceholder(placeholder).fill('x')
			await page.getByPlaceholder(placeholder).fill('')
		}
		await create.click()
		await expect(page.getByText('Emoji is required')).toBeVisible()
		await expect(page.getByText('Name is required')).toBeVisible()
		expect(await account.getCategories()).toHaveLength(0)

		await page.getByPlaceholder('Category name').fill('Draft')
		await sheet(page).getByRole('button', { name: 'Close' }).click()
		await expect(sheet(page)).toBeHidden()

		await page.getByRole('button', { name: 'Create category' }).click()
		await expect(page.getByPlaceholder('Category name')).toHaveValue('')
		await expect(page.getByText('Name is required')).toBeHidden()
	})

	test('renames and re-emojis a category', async ({ authedPage: page, account }) => {
		await account.createCategory('Food', '🍔')
		await page.goto('/settings')

		await page.getByRole('button', { name: 'Edit category' }).click()
		await expect(sheet(page).getByText('Edit category')).toBeVisible()
		await expect(page.getByPlaceholder('Category name')).toHaveValue('Food')
		await expect(page.getByPlaceholder('🏷️')).toHaveValue('🍔')

		await page.getByPlaceholder('🏷️').fill('🍕')
		await page.getByPlaceholder('Category name').fill('Eating out')
		await page.getByRole('button', { name: 'Save' }).click()

		await expect(toast(page, 'Category updated successfully')).toBeVisible()
		await expect(sheet(page)).toBeHidden()
		await expect(page.getByText('Eating out')).toBeVisible()
		await expect(page.getByText('🍕')).toBeVisible()

		const [saved] = await account.getCategories()
		expect(saved).toMatchObject({ name: 'Eating out', emoji: '🍕' })
	})

	test('deletes a category after confirmation', async ({ authedPage: page, account }) => {
		await account.createCategory('Food', '🍔')
		await page.goto('/settings')

		// Dismissing the confirm keeps it
		page.once('dialog', (dialog) => dialog.dismiss())
		await page.getByRole('button', { name: 'Edit category' }).click()
		await page.getByRole('button', { name: 'Delete category' }).click()
		await expect(page.getByPlaceholder('Category name')).toHaveValue('Food')

		page.once('dialog', (dialog) => dialog.accept())
		await page.getByRole('button', { name: 'Delete category' }).click()

		await expect(toast(page, 'Category deleted successfully')).toBeVisible()
		await expect(page.getByPlaceholder('Category name')).toBeHidden()
		expect(await account.getCategories()).toHaveLength(0)
	})

	test('keeps the sheet open with the typed values when saving fails', async ({
		authedPage: page,
		account,
	}) => {
		await account.createCategory('Food', '🍔')
		await page.route('**/api/category/*', (route) =>
			route.request().method() === 'PATCH'
				? route.fulfill({ status: 500, json: { message: 'Server exploded' } })
				: route.continue(),
		)
		await page.goto('/settings')

		await page.getByRole('button', { name: 'Edit category' }).click()
		await page.getByPlaceholder('Category name').fill('Eating out')
		await page.getByRole('button', { name: 'Save' }).click()

		await expect(toast(page, 'Server exploded')).toBeVisible()
		await expect(page.getByPlaceholder('Category name')).toHaveValue('Eating out')
	})

	test('new categories show up in the expense form', async ({ authedPage: page }) => {
		await page.goto('/settings')
		await page.getByRole('button', { name: 'Create category' }).click()
		await page.getByPlaceholder('🏷️').fill('✈️')
		await page.getByPlaceholder('Category name').fill('Travel')
		await page.getByRole('button', { name: 'Create', exact: true }).click()
		await expect(toast(page, 'Category added successfully')).toBeVisible()

		await page.getByRole('button', { name: 'Add expense', exact: true }).click()
		await expect(page.getByRole('dialog').getByRole('button', { name: /Travel/ })).toBeVisible()
	})

	test('new categories get the next sort value', async ({ account }) => {
		await account.createCategory('Food', '🍔')
		await account.createCategory('Taxi', '🚕')
		const saved = await account.getCategories()
		expect(saved.map((c) => [c.name, c.sort])).toEqual([
			['Food', 0],
			['Taxi', 1],
		])
	})

	test('reorders categories with the keyboard', async ({ authedPage: page, account }) => {
		await account.createCategory('Food', '🍔')
		await account.createCategory('Taxi', '🚕')
		await account.createCategory('Rent', '🏠')
		await page.goto('/settings')

		await page.getByRole('button', { name: 'Reorder Rent' }).focus()
		await page.keyboard.press('ArrowUp')
		await page.getByRole('button', { name: 'Reorder Rent' }).focus()
		await page.keyboard.press('ArrowUp')

		await expect
			.poll(async () => (await account.getCategories()).map((c) => c.name))
			.toEqual(['Rent', 'Food', 'Taxi'])
		await page.reload()
		await expect(page.getByRole('button', { name: 'Reorder Rent' })).toBeVisible()
		const names = await page.getByRole('button', { name: /^Reorder / }).evaluateAll((els) =>
			els.map((el) => el.getAttribute('aria-label')),
		)
		expect(names).toEqual(['Reorder Rent', 'Reorder Food', 'Reorder Taxi'])
	})

	test('reorders categories by dragging the handle', async ({ authedPage: page, account }) => {
		await account.createCategory('Food', '🍔')
		await account.createCategory('Taxi', '🚕')
		await page.goto('/settings')

		const handle = page.getByRole('button', { name: 'Reorder Food' })
		const target = page.getByRole('button', { name: 'Reorder Taxi' })
		const from = await handle.boundingBox()
		const to = await target.boundingBox()
		await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
		await page.mouse.down()
		await page.mouse.move(to.x + to.width / 2, to.y + to.height, { steps: 8 })
		await page.mouse.up()

		await expect
			.poll(async () => (await account.getCategories()).map((c) => c.name))
			.toEqual(['Taxi', 'Food'])
	})
})
