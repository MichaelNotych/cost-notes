const Joi = require('joi');
const { CURRENCIES } = require('../config/currencies');
const { calendarDate, objectId } = require('./custom.validation');

const clientId = Joi.string().min(8).max(64);

const addExpenseSchema = {
  body: Joi.object().keys({
    title: Joi.string().required(),
    amount: Joi.number().required(),
    currency: Joi.string().required(),
    category: Joi.string().required(),
    createdAt: Joi.date().optional(),
    clientId: clientId.optional(),
  }),
};

const bulkAddExpensesSchema = {
  body: Joi.object().keys({
    expenses: Joi.array()
      .items(
        Joi.object().keys({
          clientId: clientId.required(),
          title: Joi.string().required(),
          amount: Joi.number().required(),
          currency: Joi.string().required(),
          category: Joi.string().custom(objectId).required(),
          createdAt: Joi.date().optional(),
        })
      )
      .min(1)
      .max(50)
      .unique('clientId')
      .required(),
  }),
};

const parseExpensesSchema = {
  body: Joi.object().keys({
    text: Joi.string().trim().max(4000),
    localDate: Joi.string().custom(calendarDate).required(),
    lastCurrency: Joi.string()
      .valid(...CURRENCIES)
      .required(),
  }),
  // The photos. The upload middleware has checked their number, size and type
  files: Joi.array().when('body.text', {
    is: Joi.exist(),
    then: Joi.array()
      .max(0)
      .messages({ 'array.max': 'Send either a text or photos, not both' }),
    otherwise: Joi.array().min(1).required().messages({
      'any.required': 'Send a text or photos',
      'array.min': 'Send a text or photos',
    }),
  }),
};

const editExpenseSchema = {
  body: Joi.object().keys({
    title: Joi.string().optional(),
    amount: Joi.number().optional(),
    currency: Joi.string().optional(),
    category: Joi.string().optional(),
    createdAt: Joi.date().optional(),
  }),
};

module.exports = {
  addExpenseSchema,
  bulkAddExpensesSchema,
  parseExpensesSchema,
  editExpenseSchema,
};
