const express = require("express");
const router = express.Router();
const validate = require("../middlewares/validate");
const upload = require("../middlewares/upload");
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

// Suggests drafts and saves nothing. Body: { text, localDate, lastCurrency } as JSON, or the same
// as form data with 1 to 5 files in `photos` instead of `text`
router.post(
  "/expenses/parse",
  auth,
  upload,
  validate(expenseValidation.parseExpensesSchema),
  expenseController.parseExpenses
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
