import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Business } from '../models/Business.js';
import {
  signToken,
  setSessionCookie,
  clearSessionCookie,
} from '../middleware/auth.js';
import { asString, asEmail } from '../utils/validators.js';
import { logActivity } from '../utils/notifications.js';
import { populateSampleWorkspace } from '../utils/seedDemo.js';

function formatUserResponse(user) {
  return {
    id: String(user._id),
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    status: user.status,
    businessId: user.businessId ? String(user.businessId) : null,
    avatarUrl: user.avatarUrl || '',
    createdAt: user.createdAt,
  };
}

function formatBusinessResponse(business) {
  if (!business) return null;
  return {
    id: String(business._id),
    name: business.name,
    category: business.category,
    email: business.email,
    phone: business.phone,
    address: business.address,
    logoUrl: business.logoUrl,
    plan: business.plan,
    currency: business.currency,
    status: business.status,
    createdAt: business.createdAt,
  };
}

export async function register(req, res) {
  const fullName = asString(req.body.fullName, 120);
  const email = asEmail(req.body.email);
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const businessName = asString(req.body.businessName, 140);
  const businessCategory = asString(req.body.businessCategory, 80);
  const allowedCurrencies = ['NGN', 'USD', 'GBP', 'EUR', 'CAD', 'GHS', 'KES', 'ZAR'];
  const currency = allowedCurrencies.includes(req.body.currency) ? req.body.currency : 'USD';

  if (!fullName || !email || !businessName || !businessCategory) {
    return res.status(400).json({
      message: 'Full name, valid email, business name, and business category are required.',
    });
  }

  if (password.length < 8) {
    return res.status(400).json({
      message: 'Password must be at least 8 characters long.',
    });
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(409).json({
      message: 'An account with this email already exists.',
    });
  }

  const [existingAdmin, existingRealUserCount] = await Promise.all([
    User.exists({ role: 'admin' }),
    User.countDocuments({ email: { $ne: 'alex@northwindgoods.co' } }),
  ]);

  const isFirstRegisteredAccount = !existingAdmin && existingRealUserCount === 0;
  const passwordHash = await bcrypt.hash(password, 12);

  const user = await User.create({
    fullName,
    email,
    passwordHash,
    role: isFirstRegisteredAccount ? 'admin' : 'owner',
    status: 'active',
    lastLoginAt: new Date(),
  });

  try {
    const business = await Business.create({
      name: businessName,
      category: businessCategory,
      email,
      currency,
      ownerId: user._id,
      plan: 'free',
      status: 'active',
    });

    user.businessId = business._id;
    await user.save();

    await logActivity({
      businessId: business._id,
      actorId: user._id,
      actorName: user.fullName,
      action: `Created workspace ${business.name}`,
      entityType: 'business',
      details: business.category,
    });

    const token = signToken(user);
    setSessionCookie(req, res, token);

    return res.status(201).json({
      token,
      user: formatUserResponse(user),
      business: formatBusinessResponse(business),
    });
  } catch (err) {
    await User.findByIdAndDelete(user._id);
    throw err;
  }
}

export async function login(req, res) {
  const email = asEmail(req.body.email);
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  if (user.status === 'suspended') {
    return res.status(403).json({
      message: 'Your account has been suspended. Please contact platform support.',
    });
  }

  let business = null;
  if (user.businessId) {
    business = await Business.findById(user.businessId);
    if (business && business.status === 'suspended' && user.role !== 'admin') {
      return res.status(403).json({
        message: 'Your business workspace has been suspended by an administrator.',
      });
    }
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signToken(user);
  setSessionCookie(req, res, token);

  return res.json({
    token,
    user: formatUserResponse(user),
    business: formatBusinessResponse(business),
  });
}

export async function demoLogin(req, res) {
  const demoEmail = 'alex@northwindgoods.co';
  let user = await User.findOne({ email: demoEmail });
  let business = null;

  if (!user) {
    const randomPass = crypto.randomBytes(24).toString('hex');
    const passwordHash = await bcrypt.hash(randomPass, 12);

    user = await User.create({
      fullName: 'Alex Mercer',
      email: demoEmail,
      passwordHash,
      role: 'owner',
      status: 'active',
      avatarUrl: '/src/assets/images/avatar_founder_portrait_1795788807247.jpg',
      lastLoginAt: new Date(),
    });

    business = await Business.create({
      name: 'Northwind Studio & Goods',
      category: 'Retail & E-Commerce',
      email: 'hello@northwindgoods.co',
      phone: '+1 (415) 555-0190',
      address: '548 Market St, Suite 420, San Francisco, CA',
      plan: 'pro',
      ownerId: user._id,
      status: 'active',
    });

    user.businessId = business._id;
    await user.save();
    await populateSampleWorkspace(business._id, user._id, user.fullName);
  } else {
    if (user.status === 'suspended') {
      return res.status(403).json({ message: 'Demo account is currently suspended.' });
    }
    business = await Business.findById(user.businessId);
    user.lastLoginAt = new Date();
    await user.save();
    if (business) {
      await populateSampleWorkspace(business._id, user._id, user.fullName);
    }
  }

  const token = signToken(user);
  setSessionCookie(req, res, token);

  return res.json({
    token,
    user: formatUserResponse(user),
    business: formatBusinessResponse(business),
  });
}

export async function logout(req, res) {
  clearSessionCookie(req, res);
  return res.json({ message: 'Logged out successfully.' });
}

export async function me(req, res) {
  const token = signToken(req.user);
  return res.json({
    token,
    user: formatUserResponse(req.user),
    business: formatBusinessResponse(req.business),
  });
}

export async function getAdminSetupStatus(req, res) {
  const adminCount = await User.countDocuments({ role: 'admin' });
  return res.json({
    adminExists: adminCount > 0,
  });
}

export async function claimInitialAdmin(req, res) {
  const existingAdmin = await User.findOne({ role: 'admin' });
  if (existingAdmin) {
    return res.status(409).json({
      message: 'A platform administrator already exists.',
    });
  }

  const fullName = asString(req.body.fullName, 120);
  const email = asEmail(req.body.email);
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!fullName || !email || password.length < 8) {
    return res.status(400).json({
      message: 'Full name, valid email, and a password of at least 8 characters are required.',
    });
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(409).json({ message: 'This email is already registered.' });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const adminUser = await User.create({
    fullName,
    email,
    passwordHash,
    role: 'admin',
    status: 'active',
    lastLoginAt: new Date(),
  });

  await logActivity({
    actorId: adminUser._id,
    actorName: adminUser.fullName,
    action: 'Initialized platform administrator account',
    entityType: 'user',
    details: adminUser.email,
  });

  const token = signToken(adminUser);
  setSessionCookie(req, res, token);

  return res.status(201).json({
    token,
    user: formatUserResponse(adminUser),
    business: null,
  });
}

export async function forgotPassword(req, res) {
  const email = asEmail(req.body.email);
  if (!email) {
    return res.status(400).json({ message: 'Please enter a valid email address.' });
  }

  const user = await User.findOne({ email });
  if (user) {
    const rawToken = crypto.randomBytes(24).toString('hex');
    user.resetTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    user.resetTokenExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();
  }

  return res.json({
    message:
      'If an account matching that email exists, password reset instructions have been prepared.',
  });
}

export async function updateProfile(req, res) {
  const fullName = asString(req.body.fullName, 120);
  const email = asEmail(req.body.email);
  const avatarUrl = asString(req.body.avatarUrl, 500);

  if (!fullName || !email) {
    return res.status(400).json({ message: 'Full name and valid email are required.' });
  }

  if (email !== req.user.email) {
    const duplicate = await User.findOne({ email, _id: { $ne: req.user._id } });
    if (duplicate) {
      return res.status(409).json({ message: 'That email address is already in use.' });
    }
  }

  req.user.fullName = fullName;
  req.user.email = email;
  if (avatarUrl !== undefined) {
    req.user.avatarUrl = avatarUrl;
  }
  await req.user.save();

  return res.json({
    user: formatUserResponse(req.user),
    message: 'Profile updated successfully.',
  });
}

export async function changePassword(req, res) {
  const currentPassword = typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

  if (!currentPassword || newPassword.length < 8) {
    return res.status(400).json({
      message: 'Current password and a new password of at least 8 characters are required.',
    });
  }

  const userWithHash = await User.findById(req.user._id).select('+passwordHash');
  const isMatch = await bcrypt.compare(currentPassword, userWithHash.passwordHash);
  if (!isMatch) {
    return res.status(400).json({ message: 'Current password is incorrect.' });
  }

  userWithHash.passwordHash = await bcrypt.hash(newPassword, 12);
  await userWithHash.save();

  return res.json({ message: 'Password updated successfully.' });
}
