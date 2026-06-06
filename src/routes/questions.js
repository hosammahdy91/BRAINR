const express = require('express');
const { query } = require('../db/index');
const router = express.Router();

router.get('/random', async (req, res) => {
  try {
    const result = await query(
      `SELECT id, question_en, question_ar, option_a, option_b, option_c, option_d, category
       FROM questions ORDER BY RANDOM() LIMIT 5`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
