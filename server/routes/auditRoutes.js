const router = require('express').Router();
const { list, stats, exportCsv } = require('../controllers/auditController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', list);
router.get('/stats', stats);
router.get('/export', exportCsv);

module.exports = router;
