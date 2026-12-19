const express = require('express');
const {
  getParentContact,
  getPtms,
  schedulePtm,
  approvePtm,
  reschedulePtm,
  cancelPtm
} = require('../controllers/ptmController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);
router.get('/parent-contact/:studentId', getParentContact);
router.get('/', getPtms);
router.post('/', schedulePtm);
router.patch('/:id/approve', approvePtm);
router.patch('/:id/reschedule', reschedulePtm);
router.patch('/:id/cancel', cancelPtm);

module.exports = router;
