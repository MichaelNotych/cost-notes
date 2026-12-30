require("dotenv").config();
const { envValidation } = require("./../validations");
const { value: envVars, error } = envValidation.validate(process.env);

if (error) {
	// Only the message: the whole error holds the value of every setting, passwords included
	console.log(error.message);
}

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
};
