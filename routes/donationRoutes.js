const express = require('express');
const router = express.Router();
const {
  createDonation,
  getDonations,
  getDonation,
  getMyDonations,
  updateDonation,
  deleteDonation,
  acceptDonation,
  assignVolunteer,
  markDelivered,
  verifyDelivery
} = require('../controllers/donationController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const validate = require('../middleware/validation');
const { createDonationSchema, updateDonationSchema } = require('../validations/donationValidation');

router.route('/')
  .get(protect, getDonations)
  .post(protect, authorize('donor', 'admin'), upload.array('images', 5), validate(createDonationSchema), createDonation);

router.get('/my-donations', protect, authorize('donor'), getMyDonations);

router.route('/:id')
  .get(protect, getDonation)
  .put(protect, authorize('donor', 'admin'), validate(updateDonationSchema), updateDonation)
  .delete(protect, authorize('donor', 'admin'), deleteDonation);

router.put('/:id/accept', protect, authorize('receiver'), acceptDonation);
router.put('/:id/assign-volunteer', protect, authorize('volunteer'), assignVolunteer);
router.put('/:id/pickup', protect, authorize('volunteer'), require('../controllers/donationController').markPickedUp);
router.put('/:id/mark-delivered', protect, authorize('volunteer'), markDelivered);
router.put('/:id/verify', protect, authorize('receiver'), verifyDelivery);

module.exports = router;
