import { test, expect, PASSWORD, uniqueEmail } from './fixtures'

const nav = (page) => page.getByRole('navigation')

test.describe('Sign in / Sign up', () => {
	test('redirects guests to the auth screen', async ({ page }) => {
		await page.goto('/calendar')
		await expect(page).toHaveURL(/\/auth$/)
		await expect(page.getByText('Welcome Back')).toBeVisible()
		await expect(nav(page)).toBeHidden()
	})

	test('shows the landing page to guests on the home page', async ({ page }) => {
		await page.goto('/')
		await expect(page).toHaveURL(/\/welcome$/)
		await expect(page.getByRole('heading', { name: 'Know where your money goes.' })).toBeVisible()
		await expect(nav(page)).toBeHidden()

		await page.getByRole('link', { name: "Get started — it's free" }).click()
		await expect(page).toHaveURL(/\/auth$/)
	})

	test('validates the form before submitting', async ({ page }) => {
		await page.goto('/auth')
		await page.getByPlaceholder('email@example.com').fill('not-an-email')
		await page.getByPlaceholder('••••••••').fill('123')
		await page.getByRole('button', { name: 'Sign in' }).click()

		await expect(page.getByText('Invalid email address')).toBeVisible()
		await expect(page.getByText('Password must be at least 6 characters')).toBeVisible()
		await expect(page).toHaveURL(/\/auth$/)
	})

	test('registers a new account and signs in right away', async ({ page, api }) => {
		const email = uniqueEmail()
		await page.goto('/auth')
		await page.getByRole('button', { name: 'Sign up' }).click()
		await expect(page.getByText('Create Account')).toBeVisible()

		await page.getByPlaceholder('email@example.com').fill(email)
		await page.getByPlaceholder('••••••••').fill(PASSWORD)
		await page.getByRole('button', { name: 'Sign up' }).click()

		await expect(page).toHaveURL(/\/$/)
		await expect(nav(page)).toBeVisible()
		await expect(page.getByText('No expenses recorded yet.')).toBeVisible()

		// The account really exists on the backend
		const login = await api.post('/auth/login', { data: { email, password: PASSWORD } })
		expect(login.status()).toBe(200)
	})

	test('rejects a weak password on sign up', async ({ page }) => {
		await page.goto('/auth')
		await page.getByRole('button', { name: 'Sign up' }).click()
		await page.getByPlaceholder('email@example.com').fill(uniqueEmail())
		await page.getByPlaceholder('••••••••').fill('weakpass')
		await page.getByRole('button', { name: 'Sign up' }).click()

		await expect(page).toHaveURL(/\/auth$/)
		await expect(nav(page)).toBeHidden()
	})

	test('rejects an email that is already taken', async ({ page, account }) => {
		await page.goto('/auth')
		await page.getByRole('button', { name: 'Sign up' }).click()
		await page.getByPlaceholder('email@example.com').fill(account.email)
		await page.getByPlaceholder('••••••••').fill(PASSWORD)
		await page.getByRole('button', { name: 'Sign up' }).click()

		await expect(page).toHaveURL(/\/auth$/)
		await expect(nav(page)).toBeHidden()
	})

	test('signs in an existing user and keeps them signed in after reload', async ({
		page,
		account,
	}) => {
		await page.goto('/auth')
		await page.getByPlaceholder('email@example.com').fill(account.email)
		await page.getByPlaceholder('••••••••').fill(account.password)
		await page.getByRole('button', { name: 'Sign in' }).click()

		await expect(page).toHaveURL(/\/$/)
		await expect(nav(page)).toBeVisible()

		await page.reload()
		await expect(page).toHaveURL(/\/$/)
		await expect(nav(page)).toBeVisible()
	})

	test('rejects a wrong password', async ({ page, account }) => {
		await page.goto('/auth')
		await page.getByPlaceholder('email@example.com').fill(account.email)
		await page.getByPlaceholder('••••••••').fill('Wrong-Passw0rd!')
		await page.getByRole('button', { name: 'Sign in' }).click()

		await expect(page.getByRole('button', { name: 'Sign in' })).toBeEnabled()
		await expect(page).toHaveURL(/\/auth$/)
		await expect(nav(page)).toBeHidden()
		expect(await page.evaluate(() => localStorage.getItem('cn_user'))).toBeNull()
	})
})

test.describe('Session & token refresh', () => {
	test('refreshes an invalid access token and stores the new token pair', async ({
		authedPage: page,
		account,
		api,
	}) => {
		const category = await account.createCategory('Food', '🍔')
		await account.createExpense({ title: 'Lunch', amount: 12, category: category._id })

		await page.goto('/')
		await page.evaluate(() => localStorage.setItem('cn_access_token', 'expired-or-garbage'))

		const refresh = page.waitForResponse('**/api/auth/refresh')
		await page.reload()
		expect((await refresh).status()).toBe(200)

		await expect(page.getByText('Lunch')).toBeVisible()
		const tokens = await page.evaluate(() => ({
			access: localStorage.getItem('cn_access_token'),
			refresh: localStorage.getItem('cn_refresh_token'),
		}))
		expect(tokens.access).not.toBe('expired-or-garbage')
		// Tokens minted within the same second are identical, so check the stored one is live
		// rather than that it differs from the original
		const again = await api.post('/auth/refresh', { data: { refreshToken: tokens.refresh } })
		expect(again.status()).toBe(200)
	})

	test('signs the user out when the refresh token is rejected', async ({ authedPage: page }) => {
		await page.goto('/')
		await expect(page.getByRole('navigation')).toBeVisible()

		await page.evaluate(() => {
			localStorage.setItem('cn_access_token', 'garbage')
			localStorage.setItem('cn_refresh_token', 'garbage')
		})
		await page.reload()

		await expect(page).toHaveURL(/\/auth$/)
		await expect(page.getByRole('navigation')).toBeHidden()
		expect(await page.evaluate(() => localStorage.getItem('cn_user'))).toBeNull()
	})
})

test.describe('Log out', () => {
	test('shows the account and logs out from Settings', async ({ authedPage: page, account }) => {
		await account.createCategory('Food', '🍔')
		await page.goto('/settings')
		await expect(page.getByRole('heading', { name: 'Account' })).toBeVisible()
		await expect(page.getByText(account.email)).toBeVisible()

		// Cancelling the confirmation keeps the session
		page.once('dialog', (dialog) => dialog.dismiss())
		await page.getByRole('button', { name: 'Log out' }).click()
		await expect(page).toHaveURL(/\/settings$/)

		page.once('dialog', (dialog) => dialog.accept())
		await page.getByRole('button', { name: 'Log out' }).click()
		await expect(page).toHaveURL(/\/auth$/)
		await expect(page.getByText('Welcome Back')).toBeVisible()
		expect(
			await page.evaluate(() => [
				localStorage.getItem('cn_user'),
				localStorage.getItem('cn_access_token'),
				localStorage.getItem('cn_refresh_token'),
			]),
		).toEqual([null, null, null])

		await page.goto('/settings')
		await expect(page).toHaveURL(/\/auth$/)
	})
})
