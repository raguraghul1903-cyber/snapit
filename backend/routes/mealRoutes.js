const express = require('express');
const {
  listMeals,
  getMeal,
  addMeal,
  editMeal,
  removeMeal,
  getSummary,
} = require('../controllers/mealController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/summary', getSummary);
router.route('/').get(listMeals).post(addMeal);
router.route('/:id').get(getMeal).put(editMeal).delete(removeMeal);

module.exports = router;
