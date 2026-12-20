const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');

const services = require('../services/render');
const controller = require('../controllers/controller');

// pages
router.get('/', auth, services.homeRoutes);
router.get('/add-entry', auth, services.add_entry);
router.get('/update-entry', auth, services.update_entry);
router.get('/add-password', auth, services.add_entry);
router.get('/dashboard', auth, services.homeRoutes);
router.get('/login', (req, res) => {
  res.render('login');
});

// API (all protected)
router.post('/api/passwords', auth, controller.create);
router.get('/api/passwords', auth, controller.find);
router.get('/api/passwords/:id/show', auth, controller.showPassword);
router.put('/api/passwords/:id', auth, controller.update);
router.delete('/api/passwords/:id', auth, controller.delete);

module.exports = router;