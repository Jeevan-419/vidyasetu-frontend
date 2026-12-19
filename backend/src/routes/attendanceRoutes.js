const express = require('express');
const { getAttendance, saveAttendance } = require('../controllers/attendanceController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);
router.get('/', getAttendance);
router.post('/', saveAttendance);

module.exports = router;
