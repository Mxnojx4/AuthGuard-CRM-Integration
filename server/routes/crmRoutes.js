const router = require('express').Router();
const c = require('../controllers/crmController');
const { protect, restrictTo } = require('../middleware/auth');

router.use(protect, restrictTo('admin'));
router.get('/summary', c.summary);
router.get('/customers', c.listCustomers);
router.get('/customers/:id', c.getCustomer);
router.patch('/customers/:id', c.updateCustomer);
router.patch('/customers/:id/subscription', c.updateSubscription);
router.post('/customers/:id/tickets', c.createCustomerTicket);
router.get('/tickets', c.listTickets);
router.patch('/tickets/:id', c.updateTicket);
router.post('/tickets/:id/replies', c.replyToTicket);

module.exports = router;
