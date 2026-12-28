// Option lists for dropdowns. They mirror the enum values defined in the Mongoose models.
export const INCOME_CATEGORIES = ['Salary', 'Business', 'Freelance', 'Rental Income', 'Gift', 'Other'];
export const EXPENSE_CATEGORIES = [
  'Groceries', 'Electricity', 'Gas', 'Water', 'Rent', 'Internet',
  'Transportation', 'Education', 'Healthcare', 'Household Maintenance', 'Other',
];
export const PAYMENT_METHODS = ['Cash', 'Card', 'Bank Transfer', 'Mobile Wallet', 'Other'];
export const PURCHASE_CATEGORIES = ['Food & Grocery', 'Cleaning Supplies', 'Kitchenware', 'Furniture', 'Electronics', 'Clothing', 'Personal Care', 'Other'];
export const ITEM_CATEGORIES = ['Food & Pantry', 'Cleaning', 'Toiletries', 'Kitchen', 'Medicine', 'Electronics', 'Tools', 'Other'];
export const UNITS = ['pcs', 'kg', 'g', 'litre', 'ml', 'pack', 'box', 'bottle'];
export const MEMBER_ROLES = ['Head of Household', 'Adult', 'Teenager', 'Child', 'Guardian', 'Other'];
export const GOAL_STATUSES = ['Active', 'Paused', 'Completed'];
export const ALL_TRANSACTION_CATEGORIES = [...new Set([...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES, ...PURCHASE_CATEGORIES])];
