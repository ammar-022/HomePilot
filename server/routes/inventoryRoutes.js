const crudRouter = require('./crudRouter');
const controller = require('../controllers/inventoryController');
const { rules, idParam } = require('../middleware/validators');

const router = crudRouter(controller, rules.inventory);
router.patch('/:id/quantity', idParam, rules.inventoryQuantity, controller.updateQuantity);
module.exports = router;
