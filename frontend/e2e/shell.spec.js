import { test, expect } from './fixtures'
import { sheet, toast } from './helpers'

test.describe('Bottom tab navigation', () => {
	test('switches between tabs', async ({ authedPage: page }) => {
		await page.goto('/')
		await expect(page.getByText('No expenses recorded yet.')).toBeVisible()

		await page.getByRole('link', { name: 'Calendar' }).click()
		await expect(page).toHaveURL(/\/calendar$/)
		await expect(page.getByRole('heading', { name: 'Calendar' })).toBeVisible()

		await page.getByRole('link', { name: 'Settings' }).click()
		await expect(page).toHaveURL(/\/settings$/)
		await expect(page.getByRole('heading', { name: 'Categories' })).toBeVisible()

		await page.getByRole('link', { name: 'Home' }).click()
		await expect(page).toHaveURL(/\/$/)
		await expect(page.getByText('No expenses recorded yet.')).toBeVisible()
	})

	test('keeps tab state between switches', async ({ authedPage: page, account }) => {
		const category = await account.createCategory('Food', '🍔')
		await account.createExpense({
			title: 'Last week',
			amount: 5,
			category: category._id,
			createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
		})
		await page.goto('/')
		await page.getByRole('button', { name: 'Previous week' }).click()
		await expect(page.getByText('Last week')).toBeVisible()

		await page.getByRole('link', { name: 'Settings' }).click()
		await page.getByRole('link', { name: 'Home' }).click()
		await expect(page.getByText('Last week')).toBeVisible()
	})
})

test.describe('Bottom sheet', () => {
	test.beforeEach(async ({ authedPage: page }) => {
		await page.goto('/')
		await page.getByRole('button', { name: 'Add expense', exact: true }).click()
		await expect(sheet(page)).toBeVisible()
	})

	test('closes with the close button', async ({ page }) => {
		await sheet(page).getByRole('button', { name: 'Close' }).click()
		await expect(sheet(page)).toBeHidden()
	})

	test('closes with Escape', async ({ page }) => {
		await page.keyboard.press('Escape')
		await expect(sheet(page)).toBeHidden()
	})

	test('back navigation closes the sheet instead of leaving the page', async ({ page }) => {
		await page.goBack()
		await expect(sheet(page)).toBeHidden()
		await expect(page).toHaveURL(/\/$/)
		await expect(page.getByRole('navigation')).toBeVisible()
	})
})

test.describe('Toast notifications', () => {
	test('auto-dismisses after a few seconds and can be dismissed by tapping', async ({
		authedPage: page,
	}) => {
		await page.goto('/settings')
		const create = async (name) => {
			await page.getByRole('button', { name: 'Create category' }).click()
			await page.getByPlaceholder('🏷️').fill('🏷️')
			await page.getByPlaceholder('Category name').fill(name)
			await page.getByRole('button', { name: 'Create', exact: true }).click()
		}

		await create('One')
		const message = toast(page, 'Category added successfully')
		await expect(message).toBeVisible()
		await expect(message).toBeHidden({ timeout: 5000 })

		await create('Two')
		await expect(message).toBeVisible()
		await message.click()
		await expect(message).toBeHidden({ timeout: 1000 })
	})
})
