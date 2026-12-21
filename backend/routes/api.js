const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const rateLimiter = require('../middleware/rateLimiter');

const globalApiLimiter = rateLimiter(300, 60 * 1000);
router.use(globalApiLimiter);

const authRoutes = require('./auth');
const productRoutes = require('./product');
const sprintVersion = Number(process.env.SPRINT_VERSION || 1);
const orderRoutes = sprintVersion >= 2 ? require('./orders') : null;
const employeeRoutes = sprintVersion >= 3 ? require('./employees') : null;

// Root API v1 route
router.get('/', (req, res) => {
    res.json({ message: 'Welcome to QL Kho API v1', version: '1.0.0' });
});

router.use('/auth', authRoutes);

router.use('/products', authenticate, productRoutes);
if (sprintVersion >= 2) router.use('/orders', authenticate, orderRoutes);
if (sprintVersion >= 3) router.use('/employees', authenticate, employeeRoutes);

module.exports = router;
