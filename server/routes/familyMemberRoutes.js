const crudRouter = require('./crudRouter');
const { rules } = require('../middleware/validators');
module.exports = crudRouter(require('../controllers/familyMemberController'), rules.familyMember);
