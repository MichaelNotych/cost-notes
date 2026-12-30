// Demo data for stories. Storybook's "today" is TODAY (set in .storybook/preview.js),
// so every date here is relative to it.

/** Wednesday 16 Dec 2026, local noon: mid-week, so a week has past and future days */
export const TODAY = new Date(2026, 11, 16, 12)

/** ISO timestamp `n` days before TODAY, at the given local hour */
export const daysAgo = (n, hour = 12) => {
	const d = new Date(TODAY)
	d.setDate(d.getDate() - n)
	d.setHours(hour, 0, 0, 0)
	return d.toISOString()
}

// Same categories as the landing screenshots (e2e/landing-screenshots.spec.js)
export const categories = [
	{ _id: 'cat-food', name: 'Food', emoji: '🍔', sort: 0 },
	{ _id: 'cat-coffee', name: 'Coffee', emoji: '☕', sort: 1 },
	{ _id: 'cat-transport', name: 'Transport', emoji: '🚕', sort: 2 },
	{ _id: 'cat-groceries', name: 'Groceries', emoji: '🛒', sort: 3 },
	{ _id: 'cat-fun', name: 'Fun', emoji: '🎉', sort: 4 },
	{ _id: 'cat-home', name: 'Home', emoji: '🏠', sort: 5 },
]

const category = (name) => categories.find((c) => c.name === name)

const expense = (id, name, title, amount, currency, defaultCurrencyAmount, createdAt) => ({
	_id: `exp-${id}`,
	title,
	userDescription: title.toLowerCase(),
	amount,
	currency,
	defaultCurrency: 'USD',
	defaultCurrencyAmount,
	category: category(name),
	createdAt,
})

/** Monday to today (Wednesday), default currency USD */
export const expenses = [
	expense(1, 'Coffee', 'Flat white', 4.5, 'USD', 4.5, daysAgo(2, 8)),
	expense(2, 'Groceries', 'Weekly shop', 62.3, 'USD', 62.3, daysAgo(2, 18)),
	expense(3, 'Transport', 'Taxi to the airport', 28, 'EUR', 30.24, daysAgo(1, 7)),
	expense(4, 'Food', 'Pho for lunch', 85000, 'VND', 3.35, daysAgo(1, 13)),
	expense(5, 'Fun', 'Cinema tickets', 24, 'USD', 24, daysAgo(1, 20)),
	expense(6, 'Coffee', 'Cappuccino', 3.8, 'USD', 3.8, daysAgo(0, 9)),
	expense(7, 'Home', 'Light bulbs', 12.99, 'USD', 12.99, daysAgo(0, 11)),
]

export const todaysExpenses = expenses.filter(
	(e) => new Date(e.createdAt).toDateString() === TODAY.toDateString(),
)

/** Created offline, waiting to sync */
export const pendingExpense = {
	...expense('pending', 'Food', 'Bánh mì', 2.5, 'USD', 2.5, daysAgo(0, 12)),
	pending: true,
}
