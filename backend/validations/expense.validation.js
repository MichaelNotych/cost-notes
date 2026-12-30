const Joi = require('joi');
const { objectId } = require('./custom.validation');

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
  editExpenseSchema,
};
