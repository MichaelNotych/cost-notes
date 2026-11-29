// The browser runs in UTC (see playwright.config.js), so all date math here uses UTC too

const pad = (n) => String(n).padStart(2, '0')

export const DAY_MS = 24 * 60 * 60 * 1000

export const daysAgo = (n) => new Date(Date.now() - n * DAY_MS)

// Noon on the given day of a month relative to the current one (0 = this month, -1 = last month)
export const dayOfMonth = (monthOffset, day) => {
	const now = new Date()
	return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + monthOffset, day, 12))
}

// "DD/MM", as shown by AppDate
export const ddmm = (date) => `${pad(date.getUTCDate())}/${pad(date.getUTCMonth() + 1)}`

// "YYYY-MM-DD", as used by date inputs and calendar day keys
export const isoDay = (date) => date.toISOString().slice(0, 10)

// "November 2026", as shown in calendar month headers
export const monthName = (date) =>
	date.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })

export const sheet = (page) => page.getByRole('dialog')

export const toast = (page, text) => page.getByText(text, { exact: true })

// Types an amount on the expense form's numpad
export const typeAmount = async (dialog, amount) => {
	for (const key of String(amount)) {
		await dialog.getByRole('button', { name: key, exact: true }).click()
	}
}

// The day card on Home for a given date
export const dayCard = (page, date) =>
	page.getByTestId('day-card').filter({ has: page.locator('header', { hasText: ddmm(date) }) })

// One expense row on Home
export const expenseRow = (page, title) => page.locator('li', { hasText: title })

// The add form picks its default category when it opens, so wait until categories are loaded
export const waitForCategories = (page) =>
	page.waitForFunction(() => JSON.parse(localStorage.getItem('cn_categories') || '[]').length > 0)
