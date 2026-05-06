const express = require('express');
const { submitVolunteer, submitNGO } = require('../controllers/joinController');
const upload = require('../middleware/upload');

const router = express.Router();

// Volunteer application (public)
router.post('/volunteer', submitVolunteer);

// NGO application (public, with optional document upload)
router.post('/ngo', upload.single('document'), submitNGO);

module.exports = router;