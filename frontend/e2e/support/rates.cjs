// Fixed USD-based rates seeded into the e2e database (1 USD = <rate> units)
// Round numbers keep the expected conversions easy to read in tests: 10 EUR -> 20 USD
module.exports.RATES = {
	USD: 1,
	EUR: 0.5,
	GBP: 0.25,
	PLN: 4,
	UAH: 40,
	TRY: 30,
	THB: 35,
	VND: 25000,
	LAK: 20000,
}
