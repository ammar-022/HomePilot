const express = require('express');
const controller = require('../controllers/notificationController');
const { idParam } = require('../middleware/validators');

const router = express.Router();
router.get('/', controller.list);
router.get('/unread-count', controller.unreadCount);
router.patch('/read-all', controller.markAllRead);
router.patch('/:id', idParam, controller.setRead);
router.delete('/:id', idParam, controller.remove);
router.delete('/', controller.clear);
module.exports = router;
