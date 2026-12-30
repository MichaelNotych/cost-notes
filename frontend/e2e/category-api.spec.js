import { test, expect, uniqueEmail, PASSWORD } from './fixtures'

// API tests, no page needed

// A valid id that no category has
const MISSING_ID = '000000000000000000000000'

const send = (api, { accessToken }, method, id, data) =>
	api.fetch(`/category/${id}`, {
		method,
		data,
		headers: { Authorization: `Bearer ${accessToken}` },
	})

const registerUser = async (api) => {
	const response = await api.post('/auth/register', {
		data: { email: uniqueEmail(), password: PASSWORD },
	})
	expect(response.status(), await response.text()).toBe(201)
	return response.json()
}

const expectNotFound = async (response) => {
	expect(response.status(), await response.text()).toBe(404)
	expect(await response.json()).toMatchObject({ code: 404, message: 'Category not found' })
}

const REQUESTS = [
	{ method: 'GET' },
	{ method: 'PATCH', data: { name: 'Changed' } },
	{ method: 'DELETE' },
]

test.describe('Single category API', () => {
	test("GET returns the user's own category", async ({ api, account }) => {
		const food = await account.createCategory('Food', '🍔')

		const response = await send(api, account, 'GET', food._id)

		expect(response.status(), await response.text()).toBe(200)
		expect(await response.json()).toMatchObject({ _id: food._id, name: 'Food', emoji: '🍔' })
	})

	for (const { method, data } of REQUESTS) {
		test(`${method} gives 404 for a missing category`, async ({ api, account }) => {
			await expectNotFound(await send(api, account, method, MISSING_ID, data))
		})

		test(`${method} gives 404 for another user's category`, async ({ api, account }) => {
			const food = await account.createCategory('Food', '🍔')
			const stranger = await registerUser(api)

			await expectNotFound(await send(api, stranger, method, food._id, data))

			// The owner's category is untouched
			expect(await account.getCategories()).toEqual([food])
		})
	}
})
