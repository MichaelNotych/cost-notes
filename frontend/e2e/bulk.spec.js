import { test, expect, uniqueEmail, PASSWORD } from './fixtures'

// API tests, no page needed. Amounts convert at the rates in support/rates.cjs

const row = (category, changes = {}) => ({
	clientId: crypto.randomUUID(),
	title: 'Taxi',
	amount: 180,
	currency: 'UAH',
	category: category._id,
	createdAt: '2026-12-28T10:15:00.000Z',
	...changes,
})

const rows = (count, category) =>
	Array.from({ length: count }, (_, i) => row(category, { title: `Expense ${i + 1}` }))

const send = (api, { accessToken }, method, url, data) =>
	api.fetch(url, { method, data, headers: { Authorization: `Bearer ${accessToken}` } })

const saveAll = (api, user, expenses) => send(api, user, 'POST', '/expenses/bulk', { expenses })

const savedBy = async (response) => {
	expect(response.status(), await response.text()).toBe(201)
	return (await response.json()).expenses
}

const registerUser = async (api) => {
	const response = await api.post('/auth/register', {
		data: { email: uniqueEmail(), password: PASSWORD },
	})
	expect(response.status()).toBe(201)
	return response.json()
}

test.describe('Bulk save', () => {
	test('saves 10 expenses in one call, in the order sent', async ({ api, account }) => {
		const food = await account.createCategory('Food', '🍔')
		const taxi = await account.createCategory('Taxi', '🚕')
		const sent = rows(10, food)
		sent[3] = row(taxi, { title: 'Airport', amount: 10.5, currency: 'EUR' })

		const saved = await savedBy(await saveAll(api, account, sent))

		expect(saved.map((e) => e.clientId)).toEqual(sent.map((e) => e.clientId))
		expect(saved.map((e) => e.title)).toEqual(sent.map((e) => e.title))
		expect(saved[0]).toMatchObject({
			amount: '180',
			currency: 'UAH',
			defaultCurrency: 'USD',
			defaultCurrencyAmount: 4.5,
			createdAt: '2026-12-28T10:15:00.000Z',
			category: { _id: food._id, name: 'Food', emoji: '🍔' },
		})
		expect(saved[3]).toMatchObject({
			amount: '10.5',
			defaultCurrencyAmount: 21,
			category: { _id: taxi._id, name: 'Taxi' },
		})
		expect(await account.getExpenses()).toHaveLength(10)
	})

	test('repeating a call returns the same expenses and adds nothing', async ({
		api,
		account,
	}) => {
		const sent = rows(10, await account.createCategory('Food', '🍔'))
		const first = await savedBy(await saveAll(api, account, sent))
		const second = await savedBy(await saveAll(api, account, sent))

		expect(second).toEqual(first)
		expect(await account.getExpenses()).toHaveLength(10)
	})

	test('two identical calls at the same moment save every expense once', async ({
		api,
		account,
	}) => {
		const food = await account.createCategory('Food', '🍔')
		// Several rounds, so that some of the calls really overlap
		for (let round = 1; round <= 15; round++) {
			const sent = rows(10, food)
			const [first, second] = await Promise.all([
				saveAll(api, account, sent),
				saveAll(api, account, sent),
			])
			expect(await savedBy(second)).toEqual(await savedBy(first))
			expect(await account.getExpenses()).toHaveLength(round * 10)
		}
	})

	test('adds only the new rows of a partly saved call', async ({ api, account }) => {
		const sent = rows(3, await account.createCategory('Food', '🍔'))
		const [middle] = await savedBy(await saveAll(api, account, [sent[1]]))
		const saved = await savedBy(await saveAll(api, account, sent))

		expect(saved.map((e) => e.clientId)).toEqual(sent.map((e) => e.clientId))
		expect(saved[1]._id).toBe(middle._id)
		expect(await account.getExpenses()).toHaveLength(3)
	})

	const badRows = {
		'no title': { title: undefined },
		'a wrong amount': { amount: 'a lot' },
		'an unknown field': { note: 'hi' },
		'no clientId': { clientId: undefined },
		'a short clientId': { clientId: '1234567' },
		'a long clientId': { clientId: 'x'.repeat(65) },
		'a currency without a rate': { currency: 'XXX' },
		'a malformed category': { category: 'food' },
		'an unknown category': { category: 'f'.repeat(24) },
		'an unreadable date': { createdAt: 'someday' },
		// Joi reads it as 13 milliseconds, Mongoose as a date and fails
		'a date only the model rejects': { createdAt: '13' },
	}
	for (const [name, changes] of Object.entries(badRows)) {
		test(`one row with ${name} saves nothing`, async ({ api, account }) => {
			const food = await account.createCategory('Food', '🍔')
			const response = await saveAll(api, account, [...rows(9, food), row(food, changes)])

			expect(response.status()).toBe(400)
			expect(await response.json()).toMatchObject({
				error: true,
				code: 400,
				message: expect.any(String),
			})
			expect(await account.getExpenses()).toHaveLength(0)
		})
	}

	test("another user's category saves nothing", async ({ api, account }) => {
		const food = await account.createCategory('Food', '🍔')
		const other = await registerUser(api)
		const foreign = await (
			await send(api, other, 'POST', '/category', { name: 'Theirs', emoji: '🔒' })
		).json()

		const response = await saveAll(api, account, [row(food), row(foreign)])
		expect(response.status()).toBe(400)
		expect(await account.getExpenses()).toHaveLength(0)
	})

	test('rejects a clientId repeated within one call', async ({ api, account }) => {
		const expense = row(await account.createCategory('Food', '🍔'))
		expect((await saveAll(api, account, [expense, expense])).status()).toBe(400)
		expect(await account.getExpenses()).toHaveLength(0)
	})

	test('takes 1 to 50 rows', async ({ api, account }) => {
		const food = await account.createCategory('Food', '🍔')
		expect((await saveAll(api, account, [])).status()).toBe(400)
		expect((await saveAll(api, account, rows(51, food))).status()).toBe(400)
		expect(await account.getExpenses()).toHaveLength(0)
		expect(await savedBy(await saveAll(api, account, rows(50, food)))).toHaveLength(50)
	})

	test('two users can use the same clientId', async ({ api, account }) => {
		const mine = row(await account.createCategory('Food', '🍔'))
		const other = await registerUser(api)
		const category = await (
			await send(api, other, 'POST', '/category', { name: 'Theirs', emoji: '🔒' })
		).json()

		const [first] = await savedBy(await saveAll(api, account, [mine]))
		const [second] = await savedBy(
			await saveAll(api, other, [{ ...mine, category: category._id }]),
		)
		expect(second._id).not.toBe(first._id)
	})

	test('needs a signed-in user', async ({ api }) => {
		expect((await api.post('/expenses/bulk', { data: { expenses: [] } })).status()).toBe(401)
	})
})

test.describe('Single save with a clientId', () => {
	test('saves the expense once, also when sent twice at the same moment', async ({
		api,
		account,
	}) => {
		const food = await account.createCategory('Food', '🍔')
		for (let round = 1; round <= 15; round++) {
			const expense = row(food)
			const post = async () => {
				const response = await send(api, account, 'POST', '/expense', expense)
				expect(response.status(), await response.text()).toBe(201)
				return response.json()
			}
			const [first, second] = await Promise.all([post(), post()])
			expect(first).toMatchObject({ clientId: expense.clientId, category: { name: 'Food' } })
			expect(second).toEqual(first)
			expect(await post()).toEqual(first)
			expect(await account.getExpenses()).toHaveLength(round)
		}
	})

	test('stays optional', async ({ account }) => {
		const { _id: category } = await account.createCategory('Food', '🍔')
		await account.createExpense({ title: 'Coffee', amount: 3, category })
		await account.createExpense({ title: 'Coffee', amount: 3, category })
		expect(await account.getExpenses()).toHaveLength(2)
	})

	test('rejects a wrong clientId and a currency without a rate', async ({ api, account }) => {
		const food = await account.createCategory('Food', '🍔')
		for (const changes of [{ clientId: '1234567' }, { currency: 'XXX' }]) {
			const response = await send(api, account, 'POST', '/expense', row(food, changes))
			expect(response.status()).toBe(400)
		}
		expect(await account.getExpenses()).toHaveLength(0)
	})

	test('keeps an expense whose category was deleted', async ({ api, account }) => {
		const food = await account.createCategory('Food', '🍔')
		await send(api, account, 'DELETE', `/category/${food._id}`)
		const response = await send(api, account, 'POST', '/expense', row(food))
		expect(response.status()).toBe(201)
		expect(await account.getExpenses()).toHaveLength(1)
	})
})

test.describe('Expense ownership', () => {
	test("another user can't edit or delete an expense", async ({ api, account }) => {
		const { _id: category } = await account.createCategory('Food', '🍔')
		const expense = await account.createExpense({ title: 'Lunch', amount: 12, category })
		const other = await registerUser(api)
		const url = `/expense/${expense._id}`

		const edit = await send(api, other, 'PUT', url, {
			title: 'Stolen',
			amount: 1,
			currency: 'USD',
		})
		expect(edit.status()).toBe(404)
		const removal = await send(api, other, 'DELETE', url)
		expect(removal.status()).toBe(200)
		expect(await removal.json()).toBeNull()

		expect(await account.getExpenses()).toEqual([expense])
	})

	test('deleting an expense twice still answers 200', async ({ api, account }) => {
		const { _id: category } = await account.createCategory('Food', '🍔')
		const expense = await account.createExpense({ title: 'Lunch', amount: 12, category })
		const url = `/expense/${expense._id}`

		expect(await (await send(api, account, 'DELETE', url)).json()).toMatchObject({
			_id: expense._id,
		})
		const again = await send(api, account, 'DELETE', url)
		expect(again.status()).toBe(200)
		expect(await again.json()).toBeNull()
	})
})
