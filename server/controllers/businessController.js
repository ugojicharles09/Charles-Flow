import { Business } from '../models/Business.js';
import { asString, asEmail } from '../utils/validators.js';
import { populateSampleWorkspace } from '../utils/seedDemo.js';
import { logActivity } from '../utils/notifications.js';
import { SUPPORTED_CURRENCIES } from '../utils/currencies.js';

export async function getBusiness(req, res) {
  return res.json({ business: req.business });
}

export async function updateBusiness(req, res) {
  const name = asString(req.body.name, 140);
  const category = asString(req.body.category, 80);
  const email = req.body.email ? asEmail(req.body.email) : '';
  const phone = asString(req.body.phone, 40);
  const address = asString(req.body.address, 300);
  const rawLogo = typeof req.body.logoUrl === 'string' ? req.body.logoUrl.trim() : '';
  const logoUrl =
    rawLogo.startsWith('data:image/') && rawLogo.length <= 4500000
      ? rawLogo
      : asString(rawLogo, 500);
  const rawCurrency = asString(req.body.currency, 10).toUpperCase();
  const currency = SUPPORTED_CURRENCIES.includes(rawCurrency) ? rawCurrency : 'USD';
  const plan = req.body.plan === 'pro' || req.body.plan === 'free' ? req.body.plan : undefined;

  if (!name || !category) {
    return res.status(400).json({ message: 'Business name and category are required.' });
  }

  if (req.body.email && !email) {
    return res.status(400).json({ message: 'Please enter a valid business email address.' });
  }

  const updateFields = {
    name,
    category,
    email,
    phone,
    address,
    currency,
  };
  if (req.body.logoUrl !== undefined) updateFields.logoUrl = logoUrl;
  if (plan) updateFields.plan = plan;

  const updated = await Business.findByIdAndUpdate(req.business._id, updateFields, {
    new: true,
    runValidators: true,
  });

  await logActivity({
    businessId: updated._id,
    actorId: req.user._id,
    actorName: req.user.fullName,
    action: 'Updated business workspace settings',
    entityType: 'business',
    details: `${updated.name} · ${updated.currency}`,
  });

  return res.json({ business: updated, message: 'Business settings saved.' });
}

export async function updateBusinessCurrency(req, res) {
  const rawCurrency = asString(req.body.currency, 10).toUpperCase();
  if (!SUPPORTED_CURRENCIES.includes(rawCurrency)) {
    return res.status(400).json({ message: 'Unsupported currency selected.' });
  }

  const updated = await Business.findByIdAndUpdate(
    req.business._id,
    { currency: rawCurrency },
    { new: true, runValidators: true }
  );

  return res.json({
    business: updated,
    message: `Workspace default currency set to ${rawCurrency}.`,
  });
}

export async function seedWorkspaceSample(req, res) {
  await populateSampleWorkspace(req.business._id, req.user._id, req.user.fullName);
  return res.json({ message: 'Sample business records loaded into your workspace.' });
}
