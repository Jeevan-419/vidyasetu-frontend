const express = require('express');
const { getAdmins, createAdmin, updateAdmin, deleteAdmin } = require('../controllers/adminController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);
router.get('/', getAdmins);
router.post('/', createAdmin);
router.put('/:username', updateAdmin);
router.delete('/:username', deleteAdmin);

module.exports = router;
