const Joi = require('joi');
const { objectId } = require('./custom.validation');

const createCategory = {
  body: Joi.object().keys({
    name: Joi.string().required(),
    emoji: Joi.string(),
    sort: Joi.number().integer().min(0),
  }),
};

const getCategory = {
  params: Joi.object().keys({
    categoryId: Joi.string().custom(objectId),
  }),
};

const updateCategory = {
  params: Joi.object().keys({
    categoryId: Joi.required().custom(objectId),
  }),
  body: Joi.object()
    .keys({
      name: Joi.string(),
      emoji: Joi.string(),
      sort: Joi.number().integer().min(0),
    })
    .min(1),
};

const deleteCategory = {
  params: Joi.object().keys({
    categoryId: Joi.string().custom(objectId),
  }),
};

const reorderCategories = {
  body: Joi.object().keys({
    ids: Joi.array().items(Joi.string().custom(objectId)).unique().required(),
  }),
};

module.exports = {
  createCategory,
  reorderCategories,
  getCategory,
  updateCategory,
  deleteCategory,
};
