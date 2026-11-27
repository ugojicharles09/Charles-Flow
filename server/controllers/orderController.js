import { Order } from '../models/Order.js';
import { Customer } from '../models/Customer.js';
import { Product } from '../models/Product.js';
import {
  asString,
  asPositiveNumber,
  asPositiveInt,
  isValidObjectId,
  escapeRegex,
} from '../utils/validators.js';
import { createNotification, logActivity } from '../utils/notifications.js';

async function deductStockForOrder(order, businessId) {
  const decremented = [];
  const lowStockProducts = [];

  try {
    for (const item of order.items) {
      if (item.type !== 'product') continue;
      const updated = await Product.findOneAndUpdate(
        {
          _id: item.productId,
          businessId,
          stockQuantity: { $gte: item.quantity },
        },
        { $inc: { stockQuantity: -item.quantity } },
        { new: true }
      );

      if (!updated) {
        const existing = await Product.findOne({ _id: item.productId, businessId });
        const label = existing ? `${existing.name} (available: ${existing.stockQuantity})` : item.name;
        throw Object.assign(
          new Error(`Insufficient stock to complete order for ${label}.`),
          { statusCode: 400 }
        );
      }

      decremented.push({ productId: item.productId, quantity: item.quantity });
      if (updated.stockQuantity <= (updated.lowStockThreshold ?? 5)) {
        lowStockProducts.push(updated);
      }
    }
  } catch (err) {
    for (const d of decremented) {
      await Product.findOneAndUpdate(
        { _id: d.productId, businessId },
        { $inc: { stockQuantity: d.quantity } }
      );
    }
    throw err;
  }

  for (const prod of lowStockProducts) {
    await createNotification({
      businessId,
      type: 'low_stock',
      title: `Low stock alert: ${prod.name}`,
      message: `Only ${prod.stockQuantity} units remaining after order ${order.orderNumber}.`,
      link: '/products',
      relatedId: prod._id,
    });
  }
}

async function restoreStockForOrder(order, businessId) {
  for (const item of order.items) {
    if (item.type !== 'product') continue;
    await Product.findOneAndUpdate(
      { _id: item.productId, businessId },
      { $inc: { stockQuantity: item.quantity } }
    );
  }
}

export async function listOrders(req, res) {
  const businessId = req.business._id;
  const search = asString(req.query.search, 100);
  const status = asString(req.query.status, 20);

  const query = { businessId };
  if (status && ['pending', 'processing', 'completed', 'cancelled'].includes(status)) {
    query.status = status;
  }
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    query.$or = [{ orderNumber: rx }, { customerName: rx }];
  }

  const orders = await Order.find(query).sort({ createdAt: -1 }).lean();
  return res.json({ orders });
}

export async function getOrder(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid order ID.' });
  }

  const order = await Order.findOne({ _id: id, businessId: req.business._id }).lean();
  if (!order) {
    return res.status(404).json({ message: 'Order not found.' });
  }

  return res.json({ order });
}

export async function createOrder(req, res) {
  const businessId = req.business._id;
  const customerId = req.body.customerId;
  const rawItems = Array.isArray(req.body.items) ? req.body.items : [];
  const discountInput = asPositiveNumber(req.body.discount, 0);
  const notes = asString(req.body.notes, 1000);
  const requestedStatus = ['pending', 'processing', 'completed'].includes(req.body.status)
    ? req.body.status
    : 'pending';

  if (!isValidObjectId(customerId)) {
    return res.status(400).json({ message: 'Please select a valid customer.' });
  }
  if (rawItems.length === 0) {
    return res.status(400).json({ message: 'Order must contain at least one item.' });
  }

  const customer = await Customer.findOne({ _id: customerId, businessId });
  if (!customer) {
    return res.status(404).json({ message: 'Selected customer was not found in your workspace.' });
  }

  // Merge duplicate productIds and validate against business catalog
  const mergedQty = new Map();
  for (const row of rawItems) {
    if (!row || !isValidObjectId(row.productId)) {
      return res.status(400).json({ message: 'Invalid product selected in order items.' });
    }
    const qty = Math.max(1, asPositiveInt(row.quantity, 1));
    mergedQty.set(row.productId, (mergedQty.get(row.productId) || 0) + qty);
  }

  const productIds = Array.from(mergedQty.keys());
  const catalogItems = await Product.find({ _id: { $in: productIds }, businessId });
  const catalogMap = new Map(catalogItems.map((p) => [String(p._id), p]));

  if (catalogItems.length !== productIds.length) {
    return res.status(404).json({ message: 'One or more selected products were not found.' });
  }

  const lineItems = [];
  let subtotal = 0;

  for (const [productId, quantity] of mergedQty.entries()) {
    const product = catalogMap.get(productId);
    const unitPrice = product.price;
    const lineTotal = Math.round(unitPrice * quantity * 100) / 100;
    subtotal += lineTotal;
    lineItems.push({
      productId: product._id,
      name: product.name,
      type: product.type,
      quantity,
      unitPrice,
      lineTotal,
    });
  }

  subtotal = Math.round(subtotal * 100) / 100;
  const discount = Math.min(subtotal, discountInput);
  const totalAmount = Math.max(0, Math.round((subtotal - discount) * 100) / 100);

  const count = await Order.countDocuments({ businessId });
  const orderNumber = `ORD-${1001 + count + Math.floor(Math.random() * 10)}`;

  const order = new Order({
    businessId,
    orderNumber,
    customerId: customer._id,
    customerName: customer.fullName,
    items: lineItems,
    subtotal,
    discount,
    totalAmount,
    status: requestedStatus,
    stockDeducted: false,
    notes,
  });

  if (requestedStatus === 'completed') {
    await deductStockForOrder(order, businessId);
    order.stockDeducted = true;
    order.completedAt = new Date();
  }

  await order.save();

  await createNotification({
    businessId,
    type: requestedStatus === 'completed' ? 'order_completed' : 'order_created',
    title:
      requestedStatus === 'completed'
        ? `Order ${order.orderNumber} completed`
        : `New order ${order.orderNumber} created`,
    message: `${customer.fullName} · $${order.totalAmount.toFixed(2)}`,
    link: '/orders',
    relatedId: order._id,
  });

  await logActivity({
    businessId,
    actorId: req.user._id,
    actorName: req.user.fullName,
    action: `Created order ${order.orderNumber}`,
    entityType: 'order',
    details: `${customer.fullName} · $${order.totalAmount.toFixed(2)}`,
  });

  return res.status(201).json({ order });
}

export async function updateOrderStatus(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid order ID.' });
  }

  const nextStatus = req.body.status;
  if (!['pending', 'processing', 'completed', 'cancelled'].includes(nextStatus)) {
    return res.status(400).json({ message: 'Invalid order status.' });
  }

  const order = await Order.findOne({ _id: id, businessId: req.business._id });
  if (!order) {
    return res.status(404).json({ message: 'Order not found.' });
  }

  if (order.status === nextStatus) {
    return res.json({ order });
  }

  if (nextStatus === 'completed' && !order.stockDeducted) {
    // Atomic claim to prevent concurrent duplicate deductions
    const claimed = await Order.findOneAndUpdate(
      { _id: order._id, businessId: req.business._id, stockDeducted: false },
      { $set: { stockDeducted: true } },
      { new: true }
    );
    if (!claimed) {
      return res.status(409).json({ message: 'Order completion is already in progress.' });
    }
    try {
      await deductStockForOrder(order, req.business._id);
    } catch (err) {
      await Order.findByIdAndUpdate(order._id, { $set: { stockDeducted: false } });
      throw err;
    }
    order.stockDeducted = true;
    order.completedAt = new Date();
  } else if (nextStatus === 'cancelled' && order.stockDeducted) {
    await restoreStockForOrder(order, req.business._id);
    order.stockDeducted = false;
    order.completedAt = null;
  }

  order.status = nextStatus;
  await order.save();

  if (nextStatus === 'completed') {
    await createNotification({
      businessId: req.business._id,
      type: 'order_completed',
      title: `Order ${order.orderNumber} completed`,
      message: `Completed order for ${order.customerName} ($${order.totalAmount.toFixed(2)}).`,
      link: '/orders',
      relatedId: order._id,
    });
  }

  await logActivity({
    businessId: req.business._id,
    actorId: req.user._id,
    actorName: req.user.fullName,
    action: `Marked order ${order.orderNumber} as ${nextStatus}`,
    entityType: 'order',
    details: order.customerName,
  });

  return res.json({ order });
}

export async function deleteOrder(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid order ID.' });
  }

  const order = await Order.findOne({ _id: id, businessId: req.business._id });
  if (!order) {
    return res.status(404).json({ message: 'Order not found.' });
  }

  if (order.stockDeducted) {
    await restoreStockForOrder(order, req.business._id);
  }

  await Order.deleteOne({ _id: order._id });
  return res.json({ message: 'Order deleted successfully.' });
}
