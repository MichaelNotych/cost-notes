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

// ---------- Suggested expenses (ExpenseReview) ----------

/** The local day `n` days before TODAY as YYYY-MM-DD, the way drafts carry it */
const day = (n) => {
	const d = new Date(TODAY)
	d.setDate(d.getDate() - n)
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const draft = (id, name, title, amount, currency, date, source, extra) => ({
	clientId: `draft-${id}`,
	title,
	amount,
	currency,
	category: category(name)?._id ?? null,
	date,
	source,
	check: [],
	duplicateOf: null,
	...extra,
})

/** All clear, on Monday, yesterday and today */
export const drafts = [
	draft(1, 'Groceries', 'Weekly shop', 642.5, 'UAH', day(2), 'on Monday 642.50 for groceries'),
	draft(2, 'Transport', 'Taxi', 180, 'UAH', day(1), 'then a taxi for 180'),
	draft(3, 'Coffee', 'Flat white', 95, 'UAH', day(0), 'and a flat white this morning, 95'),
]

/** Nothing missing, but some fields are a guess. Together they cover all four */
export const draftsToCheck = [
	draft(4, 'Food', 'Ramen', 320, 'UAH', day(1), 'ramen for three twenty', {
		check: ['amount'],
	}),
	draft(5, 'Home', 'Phone case', 450, 'UAH', day(1), 'a phone case, 450', {
		check: ['category'],
	}),
	draft(6, 'Groceries', 'Supermarket', 48.9, 'PLN', day(0), 'SUMA 48,90', {
		check: ['currency', 'date'],
	}),
]

/** The amount couldn't be read */
export const draftWithoutAmount = draft(
	7,
	'Home',
	'Pharmacy',
	null,
	'UAH',
	day(1),
	'and something at the pharmacy',
	{ check: ['amount'] },
)

/** None of the categories fits */
export const draftWithoutCategory = draft(
	8,
	null,
	'Haircut',
	500,
	'UAH',
	day(0),
	'a haircut for 500',
	{ check: ['category'] },
)

/** A taxi was already saved the day before */
export const duplicateDraft = { ...drafts[1], duplicateOf: { title: 'Taxi', date: day(2) } }

/** 15 drafts: small and large amounts, long texts, and a receipt from last year */
export const manyDrafts = [
	...drafts,
	...draftsToCheck,
	draft(9, 'Transport', 'Metro card', 200, 'UAH', day(1), 'topped up the metro card, 200'),
	draft(10, 'Coffee', 'Espresso', 2.8, 'EUR', day(3), 'ESPRESSO 2,80'),
	draft(11, 'Fun', 'Museum tickets', 24, 'EUR', day(3), 'BIGLIETTI 2 x 12,00'),
	draft(12, 'Food', 'Pho for lunch', 85000, 'VND', day(8), 'pho bo 85.000'),
	draft(13, 'Transport', 'Flight home', 12500000, 'VND', day(9), 'VN AIRLINES 12.500.000'),
	draft(
		14,
		'Home',
		'Light bulbs, an extension cord and a shelf for the kitchen',
		1349.99,
		'UAH',
		day(4),
		'then I went to the hardware store for light bulbs, an extension cord and that shelf for the kitchen, 1,349.99 altogether',
	),
	draft(15, 'Food', 'Dinner with friends', 1480, 'UAH', day(4), 'dinner with friends, 1,480'),
	draft(16, 'Groceries', 'Farmers market', 710, 'UAH', day(5), 'the market on Friday, 710'),
	draft(17, 'Fun', 'Christmas presents', 86.4, 'USD', day(353), 'TOTAL $86.40 12/28/2025'),
]

/** Lines that aren't expenses, one for every reason */
export const skippedLines = [
	{ source: 'Salary +30,000', reason: 'income' },
	{ source: 'Shoes returned +1,200', reason: 'refund' },
	{ source: 'sushi for 3,000 yen', reason: 'currency' },
	{ source: 'M1LK 2,5% ... 4#,?0', reason: 'unreadable' },
	{ source: 'Transfer to my savings 5,000', reason: 'other' },
]
