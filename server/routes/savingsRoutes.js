const crudRouter = require('./crudRouter');
const controller = require('../controllers/savingsController');
const { rules, idParam } = require('../middleware/validators');

const router = crudRouter(controller, rules.savings);
router.post('/:id/contribute', idParam, rules.savingsContribution, controller.contribute);
module.exports = router;
