import { test, expect, uniqueEmail, PASSWORD } from './fixtures'

// API tests, no page needed. The drafts come from the fake AI: backend/services/ai.fake.js

const DAILY_LIMIT = 10 // AI_DAILY_LIMIT in support/start-backend.cjs
const MB = 1024 * 1024
const FIELDS = { localDate: '2026-12-28', lastCurrency: 'UAH' }

const headersOf = ({ accessToken }) => ({ Authorization: `Bearer ${accessToken}` })

const sendStory = (api, user, text, changes) =>
	api.post('/expenses/parse', {
		data: { ...FIELDS, text, ...changes },
		headers: headersOf(user),
	})

const photosForm = (photos, changes) => {
	const form = new FormData()
	for (const [name, value] of Object.entries({ ...FIELDS, ...changes })) form.append(name, value)
	for (const photo of photos) form.append('photos', photo)
	return form
}

const sendPhotos = (api, user, photos, changes) =>
	api.post('/expenses/parse', {
		multipart: photosForm(photos, changes),
		headers: headersOf(user),
	})

const photo = ({ type = 'image/jpeg', size = 1000 } = {}) =>
	new File([new Uint8Array(size)], 'photo', { type })

const photos = (count) => Array.from({ length: count }, () => photo())

const resultOf = async (response) => {
	expect(response.status(), await response.text()).toBe(200)
	return response.json()
}

const expectError = async (response, code) => {
	expect(response.status(), await response.text()).toBe(code)
	expect(await response.json()).toMatchObject({
		error: true,
		code,
		message: expect.any(String),
	})
}

test.describe('Suggesting drafts', () => {
	test('turns a story into drafts', async ({ api, account }) => {
		await account.createCategory('Food', '🍔')
		const taxi = await account.createCategory('Taxi', '🚕')
		const text = 'Coffee for 2 people 75, yesterday a TAXI for 180.50 in the rain\nmet a friend'

		const draft = { currency: 'UAH', date: '2026-12-28', check: [], duplicateOf: null }
		expect(await resultOf(await sendStory(api, account, text))).toEqual({
			drafts: [
				{
					...draft,
					title: 'Coffee for 2 people',
					amount: 75,
					category: null,
					source: 'Coffee for 2 people 75',
					check: ['category'],
				},
				{
					...draft,
					title: 'yesterday a TAXI for',
					amount: 180.5,
					category: taxi._id,
					date: '2026-12-27',
					source: 'yesterday a TAXI for 180.50 in the rain',
				},
			],
			skipped: [{ source: 'met a friend', reason: 'other' }],
		})
	})

	test('turns photos into drafts', async ({ api, account }) => {
		const food = await account.createCategory('Food', '🍔')
		await account.createCategory('Taxi', '🚕')
		const files = [
			photo(),
			photo({ type: 'image/png' }),
			photo({ type: 'image/webp' }),
			...photos(2),
		]

		const draft = { currency: 'UAH', date: '2026-12-28', duplicateOf: null }
		expect(await resultOf(await sendPhotos(api, account, files))).toEqual({
			drafts: [
				{
					...draft,
					title: 'Groceries',
					amount: 450.5,
					category: food._id,
					source: 'Groceries 450.50',
					check: [],
				},
				{
					...draft,
					title: 'Taxi',
					amount: 180,
					category: food._id,
					source: 'Taxi 180',
					check: ['amount'],
				},
				{
					...draft,
					title: 'Pharmacy',
					amount: 75,
					category: null,
					source: 'Pharmacy 75',
					check: ['category'],
				},
			],
			skipped: [{ source: 'Salary', reason: 'income' }],
		})
	})

	test("never suggests another user's category", async ({ api, account }) => {
		const response = await api.post('/auth/register', {
			data: { email: uniqueEmail(), password: PASSWORD },
		})
		const other = await response.json()
		const added = await api.post('/category', {
			data: { name: 'Taxi', emoji: '🚕' },
			headers: headersOf(other),
		})
		expect(added.status()).toBe(201)

		const { drafts } = await resultOf(await sendStory(api, account, 'taxi 180'))
		expect(drafts).toMatchObject([{ category: null, check: ['category'] }])
	})

	test('finding nothing is not an error', async ({ api, account }) => {
		expect(await resultOf(await sendStory(api, account, ','))).toEqual({
			drafts: [],
			skipped: [],
		})
	})

	test('saves nothing', async ({ api, account }) => {
		await account.createCategory('Food', '🍔')
		const categories = await account.getCategories()

		await resultOf(await sendStory(api, account, 'food 75, a new hobby 180'))
		await resultOf(await sendPhotos(api, account, photos(1)))

		expect(await account.getExpenses()).toEqual([])
		expect(await account.getCategories()).toEqual(categories)
	})
})

test.describe('Rejected requests', () => {
	test('takes either a text or photos', async ({ api, account }) => {
		await expectError(await sendPhotos(api, account, photos(1), { text: 'taxi 180' }), 400)
		await expectError(await sendPhotos(api, account, []), 400)
		await expectError(await sendStory(api, account, undefined), 400)
	})

	test('takes up to 5 photos', async ({ api, account }) => {
		await expectError(await sendPhotos(api, account, photos(6)), 400)
	})

	test('takes only JPEG, PNG and WebP', async ({ api, account }) => {
		for (const type of ['image/gif', 'image/heic', 'application/pdf', 'text/plain']) {
			await expectError(await sendPhotos(api, account, [photo(), photo({ type })]), 400)
		}
	})

	test('takes photos of up to 5 MB', async ({ api, account }) => {
		await resultOf(await sendPhotos(api, account, [photo({ size: 5 * MB })]))
		const tooBig = photo({ size: 5 * MB + 1 })
		await expectError(await sendPhotos(api, account, [photo(), tooBig]), 413)
	})

	const badFields = {
		'an empty text': { text: ' ' },
		'a text over 4,000 characters': { text: 'x'.repeat(4001) },
		'no date': { localDate: undefined },
		'an impossible date': { localDate: '2026-02-30' },
		'a date with a time': { localDate: '2026-12-28T10:15:00.000Z' },
		'no currency': { lastCurrency: undefined },
		'a currency the app lacks': { lastCurrency: 'JPY' },
		'an unknown field': { note: 'hi' },
	}
	for (const [name, changes] of Object.entries(badFields)) {
		test(`rejects ${name}`, async ({ api, account }) => {
			await expectError(await sendStory(api, account, 'taxi 180', changes), 400)
		})
	}

	test('takes a text of 4,000 characters', async ({ api, account }) => {
		await resultOf(await sendStory(api, account, 'x'.repeat(4000)))
	})

	test('needs a signed-in user', async ({ api }) => {
		const data = { ...FIELDS, text: 'taxi 180' }
		await expectError(await api.post('/expenses/parse', { data }), 401)
		const multipart = photosForm(photos(1))
		await expectError(await api.post('/expenses/parse', { multipart }), 401)
	})
})

test.describe('Daily limit', () => {
	test('answers 429 once the limit is reached', async ({ api, account }) => {
		// Rejected requests never reach the AI, so they don't count
		await expectError(await sendStory(api, account, ''), 400)

		// All at once, so that the calls really overlap
		const responses = await Promise.all(
			Array.from({ length: DAILY_LIMIT + 3 }, () => sendStory(api, account, 'taxi 180')),
		)
		const codes = responses.map((response) => response.status())
		expect(codes.filter((code) => code === 200)).toHaveLength(DAILY_LIMIT)
		expect(codes.filter((code) => code === 429)).toHaveLength(3)

		await expectError(await sendStory(api, account, 'taxi 180'), 429)
		await expectError(await sendPhotos(api, account, photos(1)), 429)
	})

	test('counts every user separately', async ({ api, account }) => {
		for (let call = 1; call <= DAILY_LIMIT; call++) {
			await resultOf(await sendStory(api, account, 'taxi 180'))
		}
		await expectError(await sendStory(api, account, 'taxi 180'), 429)

		const response = await api.post('/auth/register', {
			data: { email: uniqueEmail(), password: PASSWORD },
		})
		await resultOf(await sendStory(api, await response.json(), 'taxi 180'))
	})
})
