const router = require('express').Router();
const { mine, create } = require('../controllers/supportController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', mine);
router.post('/', create);

module.exports = router;
