import { test as base, expect } from '@playwright/test'
import ports from './support/ports.cjs'

const API_URL = `http://127.0.0.1:${ports.API_PORT}`

// Satisfies the backend's strong-password rule
export const PASSWORD = 'E2e-Passw0rd!'

export const uniqueEmail = () =>
	`e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`

export const test = base.extend({
	// Request context pointed straight at the backend, for seeding and checking data
	api: async ({ playwright }, use) => {
		const api = await playwright.request.newContext({ baseURL: API_URL })
		await use(api)
		await api.dispose()
	},

	// A freshly registered user (each test gets its own, so tests never share data)
	account: async ({ api }, use) => {
		const email = uniqueEmail()
		const res = await api.post('/auth/register', { data: { email, password: PASSWORD } })
		expect(res.status(), await res.text()).toBe(201)
		const { user, accessToken, refreshToken } = await res.json()
		const headers = { Authorization: `Bearer ${accessToken}` }

		const call = async (method, url, data) => {
			const response = await api.fetch(url, { method, headers, data })
			expect(response.ok(), `${method} ${url}: ${await response.text()}`).toBeTruthy()
			return response.json()
		}

		await use({
			email,
			password: PASSWORD,
			user,
			accessToken,
			refreshToken,
			createCategory: (name, emoji) => call('POST', '/category', { name, emoji }),
			getCategories: () => call('GET', '/categories'),
			createExpense: ({
				title,
				amount,
				currency = 'USD',
				category,
				createdAt = new Date(),
			}) => call('POST', '/expense', { title, amount, currency, category, createdAt }),
			getExpenses: async () => (await call('GET', '/expenses?limit=500')).expenses,
		})
	},

	// A page already signed in as `account` (session injected once per tab, so reloads and
	// logouts behave like in the real app)
	authedPage: async ({ page, account }, use) => {
		await page.addInitScript(
			({ user, accessToken, refreshToken }) => {
				if (sessionStorage.getItem('e2e-session-seeded')) return
				sessionStorage.setItem('e2e-session-seeded', '1')
				localStorage.setItem('cn_user', JSON.stringify(user))
				localStorage.setItem('cn_access_token', accessToken)
				localStorage.setItem('cn_refresh_token', refreshToken)
			},
			{
				user: account.user,
				accessToken: account.accessToken,
				refreshToken: account.refreshToken,
			},
		)
		await use(page)
	},
})

export { expect }
