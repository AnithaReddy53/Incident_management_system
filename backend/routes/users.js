import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import User from '../models/User.js';
import { authenticate, allowRoles } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

function validate(req, res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) return res.status(400).json({ message: result.array()[0].msg });
  next();
}

router.use(authenticate, allowRoles('admin'));

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const users = await User.find()
      .select('name email role active createdAt')
      .sort({ createdAt: -1 });
    res.json({ users });
  }),
);

router.post(
  '/it-employee',
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 characters.'),
    body('email').trim().isEmail().normalizeEmail().withMessage('Enter a valid email address.'),
    body('password').isLength({ min: 8, max: 72 }).withMessage('Password must be at least 8 characters.'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const employee = await User.create({
      name: req.body.name,
      email: req.body.email,
      password: req.body.password,
      role: 'it_employee',
    });
    res.status(201).json({
      user: {
        id: employee.id,
        name: employee.name,
        email: employee.email,
        role: employee.role,
        active: employee.active,
      },
    });
  }),
);

router.patch(
  '/:id/active',
  [body('active').isBoolean().withMessage('Active must be true or false.')],
  validate,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'Account not found.' });
    if (user.id === req.user.id && req.body.active === false) {
      return res.status(400).json({ message: 'You cannot deactivate your own account.' });
    }
    user.active = req.body.active;
    await user.save();
    res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role, active: user.active } });
  }),
);

export default router;
