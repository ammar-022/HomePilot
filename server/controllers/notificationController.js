const Notification = require('../models/Notification');
const alertEngine = require('../services/alertEngine');
const { AppError, asyncHandler, sendSuccess } = require('../utils/helpers');

// GET /api/notifications?unread=true&type=low_stock
const list = asyncHandler(async (req, res) => {
  await alertEngine.syncAlerts(req.household); // make sure condition alerts are current
  const filter = { household: req.household._id };
  if (req.query.unread === 'true') filter.read = false;
  if (req.query.type) filter.type = String(req.query.type);
  const [data, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(200),
    Notification.countDocuments({ household: req.household._id, read: false }),
  ]);
  sendSuccess(res, data, 200, { unreadCount });
});

// GET /api/notifications/unread-count (cheap call used by the header badge)
const unreadCount = asyncHandler(async (req, res) => {
  sendSuccess(res, { unreadCount: await Notification.countDocuments({ household: req.household._id, read: false }) });
});

// PATCH /api/notifications/:id  body: { read: true|false }
const setRead = asyncHandler(async (req, res) => {
  const note = await Notification.findOneAndUpdate(
    { _id: req.params.id, household: req.household._id },
    { read: req.body.read !== false },
    { new: true }
  );
  if (!note) throw new AppError('Notification not found.', 404, 'NOT_FOUND');
  sendSuccess(res, note);
});

// PATCH /api/notifications/read-all
const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ household: req.household._id, read: false }, { read: true });
  sendSuccess(res, null, 200, { message: 'All notifications marked as read.' });
});

// DELETE /api/notifications/:id
const remove = asyncHandler(async (req, res) => {
  const note = await Notification.findOneAndDelete({ _id: req.params.id, household: req.household._id });
  if (!note) throw new AppError('Notification not found.', 404, 'NOT_FOUND');
  sendSuccess(res, { id: note._id }, 200, { message: 'Notification deleted.' });
});

// DELETE /api/notifications  (clear all, or only read ones with ?readOnly=true)
const clear = asyncHandler(async (req, res) => {
  const filter = { household: req.household._id };
  if (req.query.readOnly === 'true') filter.read = true;
  const result = await Notification.deleteMany(filter);
  sendSuccess(res, { deleted: result.deletedCount }, 200, { message: 'Notifications cleared.' });
});

module.exports = { list, unreadCount, setRead, markAllRead, remove, clear };
