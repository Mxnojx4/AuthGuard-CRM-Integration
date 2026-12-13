const router = require('express').Router();
const { lockedAccounts, unlock, blockedIps, logs, overview } = require('../controllers/adminController');
const { protect, restrictTo } = require('../middleware/auth');

router.use(protect, restrictTo('admin'));
router.get('/overview', overview);
router.get('/locked', lockedAccounts);
router.post('/unlock/:userId', unlock);
router.get('/blocked-ips', blockedIps);
router.get('/logs', logs);

module.exports = router;
