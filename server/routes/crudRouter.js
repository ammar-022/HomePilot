const express = require('express');
const { idParam, rules } = require('../middleware/validators');

/** Builds the standard 5 REST routes for a module: list, get one, create, update, delete. */
function crudRouter(controller, createRules) {
  const router = express.Router();
  router.get('/', rules.listQuery, controller.list);
  router.get('/:id', idParam, controller.getOne);
  router.post('/', createRules, controller.create);
  router.put('/:id', idParam, createRules, controller.update);
  router.delete('/:id', idParam, controller.remove);
  return router;
}

module.exports = crudRouter;
