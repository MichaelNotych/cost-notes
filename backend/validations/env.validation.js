const joi = require('joi');

const envVarsSchema = joi.object({
	DB_CONNECTION: joi.string().required(),
	PORT: joi.number().required(),
	NODE_ENV: joi.string().required(),
	JWT_SECRET: joi.string().required(),
	EXCHANGE_RATE_API_KEY: joi.string().required(),
	CLIENT_URL: joi.string().required(),
	// Optional, config.js has the defaults
	ANTHROPIC_API_KEY: joi.string().trim().empty(''),
	AI_MODEL: joi.string().trim().empty(''),
	AI_DAILY_LIMIT: joi.number().integer().min(0).empty(''),
	AI_PROVIDER: joi.string().trim().empty('').when('NODE_ENV', {
		is: 'production',
		then: joi.valid('claude'),
		otherwise: joi.valid('claude', 'fake'),
	}),
}).unknown();

module.exports = envVarsSchema;