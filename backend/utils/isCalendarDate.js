const validator = require("validator");

/**
 * Whether a value is a real day written as YYYY-MM-DD. "2026-02-30" isn't.
 */
const isCalendarDate = (value) =>
	validator.isDate(value, { format: "YYYY-MM-DD", strictMode: true, delimiters: ["-"] });

module.exports = isCalendarDate;
