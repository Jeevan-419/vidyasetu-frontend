const express = require('express');
const { getFeesHistory, payFees } = require('../controllers/feeController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);
router.get('/history', getFeesHistory);
router.post('/pay', payFees);

module.exports = router;
