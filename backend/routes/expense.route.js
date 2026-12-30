const express = require("express");
const router = express.Router();
const validate = require("../middlewares/validate");
const { expenseValidation } = require("../validations");
const { expenseController } = require("../controllers");
const { auth } = require("../middlewares/auth");

router.post(
  "/expense",
  auth,
  validate(expenseValidation.addExpenseSchema),
  expenseController.addExpense
);

// Body: { expenses: [{ clientId, title, amount, currency, category, createdAt }, ...] }, 1 to 50
router.post(
  "/expenses/bulk",
  auth,
  validate(expenseValidation.bulkAddExpensesSchema),
  expenseController.bulkAddExpenses
);

router.put(
  "/expense/:id",
  auth,
  validate(expenseValidation.editExpenseSchema),
  expenseController.editExpense
);

router.delete(
  "/expense/:id",
  auth,
  expenseController.deleteExpense
);

router.get(
  "/expenses",
  auth,
  expenseController.getExpenses
);

router.get(
  "/expenses/totals",
  auth,
  expenseController.getDailyTotals
);

module.exports = router;
