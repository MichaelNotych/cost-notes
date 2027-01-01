const validator = require('validator');
const isCalendarDate = require('../utils/isCalendarDate');

const password = (value, helpers) => {
  if (!validator.isStrongPassword(value)) {
    return helpers.message(
      'Password should atleast be 8 charcters with one uppercase and lowercase letter, number and special charcter'
    );
  }
  return value;
};

const objectId = (value, helpers) => {
  if (!value.match(/^[0-9a-fA-F]{24}$/)) {
    return helpers.message('"{{#label}}" must be a valid mongo id');
  }
  return value;
};

const calendarDate = (value, helpers) => {
  if (!isCalendarDate(value)) {
    return helpers.message('{{#label}} must be a date such as 2026-12-28');
  }
  return value;
};

module.exports = {
  password,
  objectId,
  calendarDate,
};
