import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Business } from '../models/Business.js';
import { Customer } from '../models/Customer.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { Booking } from '../models/Booking.js';
import { Invoice } from '../models/Invoice.js';
import { Notification } from '../models/Notification.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { env } from '../config/env.js';

export async function ensureConfiguredAdmin() {
  // Remove any leftover automated test users from initial setup
  await User.deleteMany({ email: { $regex: /^(alice|bob)_test_\d+@example\.com$/ } });
  await Business.deleteMany({ name: { $in: ['Alice Studio', 'Bob Goods'] } });

  if (env.ADMIN_EMAIL && env.ADMIN_INITIAL_PASSWORD) {
    const existing = await User.findOne({ email: env.ADMIN_EMAIL });
    if (existing) {
      if (existing.role !== 'admin') {
        existing.role = 'admin';
        await existing.save();
      }
      return;
    }
    const passwordHash = await bcrypt.hash(env.ADMIN_INITIAL_PASSWORD, 12);
    await User.create({
      fullName: 'Platform Administrator',
      email: env.ADMIN_EMAIL,
      passwordHash,
      role: 'admin',
      status: 'active',
    });
    return;
  }

  // Ensure the very first registered non-demo account automatically holds admin role if no admin exists yet
  const existingAdmin = await User.exists({ role: 'admin' });
  if (!existingAdmin) {
    const firstRegisteredUser = await User.findOne({
      email: { $ne: 'alex@northwindgoods.co' },
    }).sort({ createdAt: 1 });

    if (firstRegisteredUser) {
      firstRegisteredUser.role = 'admin';
      await firstRegisteredUser.save();
    }
  }
}

export async function populateSampleWorkspace(businessId, userId, actorName) {
  const existingCount = await Customer.countDocuments({ businessId });
  if (existingCount > 0) return;

  const now = new Date();
  const daysAgo = (d) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
  const daysFromNow = (d) => {
    const dt = new Date(now.getTime() + d * 24 * 60 * 60 * 1000);
    return dt.toISOString().slice(0, 10);
  };

  const customers = await Customer.insertMany([
    {
      businessId,
      fullName: 'Clara Vance',
      email: 'clara.vance@meridianstudio.co',
      phone: '+1 (415) 555-0148',
      address: '420 Townsend St, San Francisco, CA',
      notes: 'Quarterly corporate gifting account. Prefers consolidated invoices.',
      segment: 'vip',
      registeredAt: daysAgo(62),
    },
    {
      businessId,
      fullName: 'Marcus Holloway',
      email: 'marcus@oakridgearch.com',
      phone: '+1 (212) 555-0192',
      address: '88 Crosby St, New York, NY',
      notes: 'Orders studio lighting fixtures for residential projects.',
      segment: 'vip',
      registeredAt: daysAgo(45),
    },
    {
      businessId,
      fullName: 'Elena Rostova',
      email: 'elena@vervecafe.io',
      phone: '+1 (312) 555-0174',
      address: '714 W Fulton Market, Chicago, IL',
      notes: 'Recurring wholesale coffee bean subscriber.',
      segment: 'regular',
      registeredAt: daysAgo(29),
    },
    {
      businessId,
      fullName: 'Daniel Okafor',
      email: 'd.okafor@harborventures.com',
      phone: '+1 (617) 555-0126',
      address: '101 Federal St, Boston, MA',
      notes: 'Booked brand workspace consultation for Q4.',
      segment: 'regular',
      registeredAt: daysAgo(14),
    },
    {
      businessId,
      fullName: 'Hannah Lindqvist',
      email: 'hannah@nordichome.design',
      phone: '+1 (206) 555-0183',
      address: '1420 5th Ave, Seattle, WA',
      notes: 'Interested in bulk leather folios.',
      segment: 'new',
      registeredAt: daysAgo(3),
    },
  ]);

  const products = await Product.insertMany([
    {
      businessId,
      type: 'product',
      name: 'Arc Architectural Desk Lamp',
      description: 'Matte anodized aluminum articulated task lamp with warm 2700K LED.',
      price: 245,
      category: 'Lighting',
      stockQuantity: 18,
      lowStockThreshold: 5,
      imageUrl: '/src/assets/images/product_desk_lamp_1795788806905.jpg',
    },
    {
      businessId,
      type: 'product',
      name: 'Artisan Espresso Leather Folio',
      description: 'Full-grain Italian leather A5 folio paired with a machined solid brass pen.',
      price: 135,
      category: 'Stationery',
      stockQuantity: 4,
      lowStockThreshold: 5,
      imageUrl: '/src/assets/images/product_leather_folio_1795788807449.jpg',
    },
    {
      businessId,
      type: 'product',
      name: 'Dawn Patrol Reserve Coffee',
      description: 'Single-origin Ethiopian whole bean roast with floral and dark cocoa notes.',
      price: 28,
      category: 'Provisions',
      stockQuantity: 42,
      lowStockThreshold: 10,
      imageUrl: '/src/assets/images/product_coffee_roast_1795788808218.jpg',
    },
    {
      businessId,
      type: 'product',
      name: 'Ceramic Pour-Over Carafe Set',
      description: 'Hand-thrown stoneware dripper and matte charcoal server.',
      price: 88,
      category: 'Provisions',
      stockQuantity: 0,
      lowStockThreshold: 4,
      imageUrl: '',
    },
    {
      businessId,
      type: 'service',
      name: 'Workspace Styling Consultation',
      description: '60-minute private studio audit and lighting/material specification session.',
      price: 190,
      category: 'Consulting',
      stockQuantity: 0,
      durationMinutes: 60,
      imageUrl: '',
    },
    {
      businessId,
      type: 'service',
      name: 'Custom Corporate Gifting Curation',
      description: 'Dedicated procurement and monogramming walkthrough for teams of 10+.',
      price: 320,
      category: 'B2B Services',
      stockQuantity: 0,
      durationMinutes: 90,
      imageUrl: '',
    },
  ]);

  const orders = await Order.insertMany([
    {
      businessId,
      orderNumber: 'ORD-1001',
      customerId: customers[0]._id,
      customerName: customers[0].fullName,
      items: [
        {
          productId: products[0]._id,
          name: products[0].name,
          type: 'product',
          quantity: 4,
          unitPrice: 245,
          lineTotal: 980,
        },
        {
          productId: products[1]._id,
          name: products[1].name,
          type: 'product',
          quantity: 4,
          unitPrice: 135,
          lineTotal: 540,
        },
      ],
      subtotal: 1520,
      discount: 120,
      totalAmount: 1400,
      status: 'completed',
      stockDeducted: true,
      completedAt: daysAgo(38),
      createdAt: daysAgo(40),
    },
    {
      businessId,
      orderNumber: 'ORD-1002',
      customerId: customers[1]._id,
      customerName: customers[1].fullName,
      items: [
        {
          productId: products[0]._id,
          name: products[0].name,
          type: 'product',
          quantity: 6,
          unitPrice: 245,
          lineTotal: 1470,
        },
      ],
      subtotal: 1470,
      discount: 0,
      totalAmount: 1470,
      status: 'completed',
      stockDeducted: true,
      completedAt: daysAgo(21),
      createdAt: daysAgo(23),
    },
    {
      businessId,
      orderNumber: 'ORD-1003',
      customerId: customers[2]._id,
      customerName: customers[2].fullName,
      items: [
        {
          productId: products[2]._id,
          name: products[2].name,
          type: 'product',
          quantity: 12,
          unitPrice: 28,
          lineTotal: 336,
        },
      ],
      subtotal: 336,
      discount: 20,
      totalAmount: 316,
      status: 'completed',
      stockDeducted: true,
      completedAt: daysAgo(8),
      createdAt: daysAgo(9),
    },
    {
      businessId,
      orderNumber: 'ORD-1004',
      customerId: customers[3]._id,
      customerName: customers[3].fullName,
      items: [
        {
          productId: products[5]._id,
          name: products[5].name,
          type: 'service',
          quantity: 1,
          unitPrice: 320,
          lineTotal: 320,
        },
        {
          productId: products[1]._id,
          name: products[1].name,
          type: 'product',
          quantity: 3,
          unitPrice: 135,
          lineTotal: 405,
        },
      ],
      subtotal: 725,
      discount: 0,
      totalAmount: 725,
      status: 'processing',
      stockDeducted: false,
      createdAt: daysAgo(3),
    },
    {
      businessId,
      orderNumber: 'ORD-1005',
      customerId: customers[4]._id,
      customerName: customers[4].fullName,
      items: [
        {
          productId: products[0]._id,
          name: products[0].name,
          type: 'product',
          quantity: 2,
          unitPrice: 245,
          lineTotal: 490,
        },
      ],
      subtotal: 490,
      discount: 0,
      totalAmount: 490,
      status: 'pending',
      stockDeducted: false,
      createdAt: daysAgo(1),
    },
  ]);

  await Booking.insertMany([
    {
      businessId,
      customerId: customers[3]._id,
      customerName: customers[3].fullName,
      serviceId: products[4]._id,
      serviceName: products[4].name,
      servicePrice: 190,
      durationMinutes: 60,
      appointmentDate: daysFromNow(1),
      appointmentTime: '10:30',
      status: 'confirmed',
      notes: 'Bringing floor plan for new Boston studio.',
    },
    {
      businessId,
      customerId: customers[0]._id,
      customerName: customers[0].fullName,
      serviceId: products[5]._id,
      serviceName: products[5].name,
      servicePrice: 320,
      durationMinutes: 90,
      appointmentDate: daysFromNow(3),
      appointmentTime: '14:00',
      status: 'pending',
      notes: 'Reviewing 25-unit executive welcome kits.',
    },
    {
      businessId,
      customerId: customers[1]._id,
      customerName: customers[1].fullName,
      serviceId: products[4]._id,
      serviceName: products[4].name,
      servicePrice: 190,
      durationMinutes: 60,
      appointmentDate: daysFromNow(-4),
      appointmentTime: '11:00',
      status: 'completed',
      notes: 'Completed lighting schedule sign-off.',
    },
  ]);

  await Invoice.insertMany([
    {
      businessId,
      invoiceNumber: 'INV-2026-001',
      orderId: orders[0]._id,
      customerId: customers[0]._id,
      customerName: customers[0].fullName,
      customerEmail: customers[0].email,
      customerAddress: customers[0].address,
      issueDate: daysAgo(38),
      dueDate: daysAgo(24),
      items: orders[0].items.map((i) => ({
        description: i.name,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        lineTotal: i.lineTotal,
      })),
      subtotal: 1520,
      discount: 120,
      totalAmount: 1400,
      status: 'paid',
      paidAt: daysAgo(30),
    },
    {
      businessId,
      invoiceNumber: 'INV-2026-002',
      orderId: orders[1]._id,
      customerId: customers[1]._id,
      customerName: customers[1].fullName,
      customerEmail: customers[1].email,
      customerAddress: customers[1].address,
      issueDate: daysAgo(21),
      dueDate: daysAgo(5),
      items: orders[1].items.map((i) => ({
        description: i.name,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        lineTotal: i.lineTotal,
      })),
      subtotal: 1470,
      discount: 0,
      totalAmount: 1470,
      status: 'overdue',
    },
    {
      businessId,
      invoiceNumber: 'INV-2026-003',
      orderId: orders[3]._id,
      customerId: customers[3]._id,
      customerName: customers[3].fullName,
      customerEmail: customers[3].email,
      customerAddress: customers[3].address,
      issueDate: daysAgo(2),
      dueDate: new Date(now.getTime() + 12 * 24 * 60 * 60 * 1000),
      items: orders[3].items.map((i) => ({
        description: i.name,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        lineTotal: i.lineTotal,
      })),
      subtotal: 725,
      discount: 0,
      totalAmount: 725,
      status: 'unpaid',
    },
  ]);

  await Notification.insertMany([
    {
      businessId,
      type: 'low_stock',
      title: 'Low stock alert: Artisan Espresso Leather Folio',
      message: 'Only 4 units left in inventory (threshold: 5).',
      link: '/products',
      relatedId: String(products[1]._id),
    },
    {
      businessId,
      type: 'invoice_overdue',
      title: 'Invoice INV-2026-002 is overdue',
      message: "Marcus Holloway's invoice for $1,470.00 passed its due date.",
      link: '/invoices',
    },
    {
      businessId,
      type: 'order_created',
      title: 'New order ORD-1005 received',
      message: 'Hannah Lindqvist placed an order for $490.00.',
      link: '/orders',
    },
  ]);

  await ActivityLog.insertMany([
    {
      businessId,
      actorId: userId,
      actorName,
      action: 'Completed order ORD-1003',
      entityType: 'order',
      details: 'Elena Rostova · $316.00',
      createdAt: daysAgo(8),
    },
    {
      businessId,
      actorId: userId,
      actorName,
      action: 'Scheduled consultation for Daniel Okafor',
      entityType: 'booking',
      details: 'Workspace Styling Consultation',
      createdAt: daysAgo(2),
    },
    {
      businessId,
      actorId: userId,
      actorName,
      action: 'Added new customer Hannah Lindqvist',
      entityType: 'customer',
      details: 'hannah@nordichome.design',
      createdAt: daysAgo(1),
    },
  ]);
}
