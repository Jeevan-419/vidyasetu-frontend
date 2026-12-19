const express = require('express');
const { getTeachers, getTeacherCount, createTeacher, updateTeacher, deleteTeacher } = require('../controllers/teacherController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);
router.get('/count', getTeacherCount);
router.get('/', getTeachers);
router.post('/', createTeacher);
router.put('/:id', updateTeacher);
router.delete('/:id', deleteTeacher);

module.exports = router;
