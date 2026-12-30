// Starts the real Express backend against a throwaway e2e database.
// The database is wiped on every start and seeded with fixed exchange rates,
// so the backend never calls the external exchange-rate API.
const path = require('node:path')
const { MONGO_PORT, API_PORT, WEB_PORT } = require('./ports.cjs')
const { RATES } = require('./rates.cjs')

const backendDir = path.resolve(__dirname, '../../../backend')

// Set before the backend loads its config; dotenv never overrides existing variables
Object.assign(process.env, {
	DB_CONNECTION: `mongodb://127.0.0.1:${MONGO_PORT}/costnotes-e2e`,
	PORT: String(API_PORT),
	NODE_ENV: 'test',
	JWT_SECRET: 'e2e-jwt-secret',
	EXCHANGE_RATE_API_KEY: 'e2e-unused',
	CLIENT_URL: `http://localhost:${WEB_PORT}`,
	// Fixed answers from backend/services/ai.fake.js, so tests never call the paid AI
	AI_PROVIDER: 'fake',
	AI_DAILY_LIMIT: '10',
})
process.chdir(backendDir)

// Same module instance as the backend's, so the models share the connection setup
const mongoose = require(path.join(backendDir, 'node_modules/mongoose'))
const { Rate } = require(path.join(backendDir, 'models'))

const seed = async () => {
	await mongoose.connect(process.env.DB_CONNECTION)
	await mongoose.connection.dropDatabase()
	await Rate.create({ rates: RATES })
	await mongoose.disconnect()
}

seed()
	.then(() => require(path.join(backendDir, 'index.js')))
	.catch((err) => {
		console.error('Failed to seed the e2e database:', err)
		process.exit(1)
	})
