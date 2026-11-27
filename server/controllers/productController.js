import { Product } from '../models/Product.js';
import {
  asString,
  asPositiveNumber,
  asPositiveInt,
  isValidObjectId,
  escapeRegex,
} from '../utils/validators.js';
import { createNotification, logActivity } from '../utils/notifications.js';

export async function listProducts(req, res) {
  const businessId = req.business._id;
  const search = asString(req.query.search, 100);
  const type = asString(req.query.type, 20);
  const category = asString(req.query.category, 80);
  const stockFilter = asString(req.query.stockStatus, 30);

  const query = { businessId };
  if (type && ['product', 'service'].includes(type)) {
    query.type = type;
  }
  if (category && category !== 'all') {
    query.category = category;
  }
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    query.$or = [{ name: rx }, { description: rx }, { category: rx }];
  }

  let items = await Product.find(query).sort({ createdAt: -1 });
  if (stockFilter && ['in_stock', 'low_stock', 'out_of_stock'].includes(stockFilter)) {
    items = items.filter((item) => item.stockStatus === stockFilter);
  }

  const categories = await Product.distinct('category', { businessId });

  return res.json({
    products: items.map((i) => i.toJSON()),
    categories,
  });
}

export async function createProduct(req, res) {
  const type = req.body.type === 'service' ? 'service' : 'product';
  const name = asString(req.body.name, 140);
  const description = asString(req.body.description, 1000);
  const category = asString(req.body.category, 80);
  const price = asPositiveNumber(req.body.price, -1);
  const stockQuantity = type === 'service' ? 0 : asPositiveInt(req.body.stockQuantity, 0);
  const lowStockThreshold = asPositiveInt(req.body.lowStockThreshold, 5);
  const durationMinutes = Math.max(5, asPositiveInt(req.body.durationMinutes, 60));
  const rawImage = typeof req.body.imageUrl === 'string' ? req.body.imageUrl.trim() : '';
  const imageUrl =
    rawImage.startsWith('data:image/') && rawImage.length <= 4500000
      ? rawImage
      : asString(rawImage, 500);

  if (!name || !category || price < 0) {
    return res.status(400).json({
      message: 'Name, category, and a valid non-negative price are required.',
    });
  }

  const product = await Product.create({
    businessId: req.business._id,
    type,
    name,
    description,
    category,
    price,
    stockQuantity,
    lowStockThreshold,
    durationMinutes,
    imageUrl,
  });

  if (type === 'product' && stockQuantity <= lowStockThreshold) {
    await createNotification({
      businessId: req.business._id,
      type: 'low_stock',
      title: `Low stock alert: ${product.name}`,
      message: `${product.stockQuantity} units remaining in inventory.`,
      link: '/products',
      relatedId: product._id,
    });
  }

  await logActivity({
    businessId: req.business._id,
    actorId: req.user._id,
    actorName: req.user.fullName,
    action: `Added ${type} ${product.name}`,
    entityType: 'product',
    details: `$${product.price.toFixed(2)}`,
  });

  return res.status(201).json({ product: product.toJSON() });
}

export async function updateProduct(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid product ID.' });
  }

  const type = req.body.type === 'service' ? 'service' : 'product';
  const name = asString(req.body.name, 140);
  const description = asString(req.body.description, 1000);
  const category = asString(req.body.category, 80);
  const price = asPositiveNumber(req.body.price, -1);
  const stockQuantity = type === 'service' ? 0 : asPositiveInt(req.body.stockQuantity, 0);
  const lowStockThreshold = asPositiveInt(req.body.lowStockThreshold, 5);
  const durationMinutes = Math.max(5, asPositiveInt(req.body.durationMinutes, 60));

  if (!name || !category || price < 0) {
    return res.status(400).json({
      message: 'Name, category, and a valid non-negative price are required.',
    });
  }

  const updateFields = {
    type,
    name,
    description,
    category,
    price,
    stockQuantity,
    lowStockThreshold,
    durationMinutes,
  };
  if (req.body.imageUrl !== undefined) {
    const rawImage = typeof req.body.imageUrl === 'string' ? req.body.imageUrl.trim() : '';
    updateFields.imageUrl =
      rawImage.startsWith('data:image/') && rawImage.length <= 4500000
        ? rawImage
        : asString(rawImage, 500);
  }

  const product = await Product.findOneAndUpdate(
    { _id: id, businessId: req.business._id },
    updateFields,
    { new: true, runValidators: true }
  );

  if (!product) {
    return res.status(404).json({ message: 'Product or service not found.' });
  }

  if (product.type === 'product' && product.stockQuantity <= product.lowStockThreshold) {
    await createNotification({
      businessId: req.business._id,
      type: 'low_stock',
      title: `Low stock alert: ${product.name}`,
      message: `${product.stockQuantity} units remaining in inventory.`,
      link: '/products',
      relatedId: product._id,
    });
  }

  return res.json({ product: product.toJSON() });
}

export async function deleteProduct(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid product ID.' });
  }

  const deleted = await Product.findOneAndDelete({
    _id: id,
    businessId: req.business._id,
  });

  if (!deleted) {
    return res.status(404).json({ message: 'Product or service not found.' });
  }

  return res.json({ message: 'Catalog item deleted successfully.' });
}
