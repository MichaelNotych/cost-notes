require("dotenv").config();
const { envValidation } = require("./../validations");
// Checks every setting, also those after a wrong one
const { value: envVars, error } = envValidation.validate(process.env, { abortEarly: false });

if (error) {
	// Only the message: the whole error holds the value of every setting, passwords included
	console.log(error.message);
}

const wrongSettings = new Set(error?.details.map(({ path }) => path[0]));

// A setting the backend can do without: when it is missing or wrong, its default counts
const optional = (name, byDefault) =>
	wrongSettings.has(name) ? byDefault : envVars[name] ?? byDefault;

module.exports = {
	port: envVars.PORT,
	dbConnection: envVars.DB_CONNECTION,
	env: envVars.NODE_ENV,
	jwtSecret: envVars.JWT_SECRET,
	exchangeRateApiKey: envVars.EXCHANGE_RATE_API_KEY,
	// Origins allowed by CORS: one URL or a comma-separated list
	// (e.g. the Vue app and the Expo web app: "http://127.0.0.1:3000,http://localhost:8081")
	clientUrls: (envVars.CLIENT_URL || "")
		.split(",")
		.map((url) => url.trim())
		.filter(Boolean),
	// Without a key, only POST /expenses/parse fails
	anthropicApiKey: envVars.ANTHROPIC_API_KEY,
	aiModel: optional("AI_MODEL", "claude-opus-5-6"),
	// AI calls per user and day
	aiDailyLimit: optional("AI_DAILY_LIMIT", 30),
	// "claude", or "fake" for tests: made-up answers without the paid AI, never in production
	aiProvider: optional("AI_PROVIDER", "claude"),
};
