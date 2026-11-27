import { Booking } from '../models/Booking.js';
import { Customer } from '../models/Customer.js';
import { Product } from '../models/Product.js';
import { asString, isValidObjectId } from '../utils/validators.js';
import { createNotification, logActivity } from '../utils/notifications.js';

export async function listBookings(req, res) {
  const businessId = req.business._id;
  const status = asString(req.query.status, 20);
  const date = asString(req.query.date, 20);

  const query = { businessId };
  if (status && ['pending', 'confirmed', 'completed', 'cancelled'].includes(status)) {
    query.status = status;
  }
  if (date) {
    query.appointmentDate = date;
  }

  const bookings = await Booking.find(query)
    .sort({ appointmentDate: 1, appointmentTime: 1 })
    .lean();

  return res.json({ bookings });
}

export async function createBooking(req, res) {
  const businessId = req.business._id;
  const customerId = req.body.customerId;
  const serviceId = req.body.serviceId;
  const appointmentDate = asString(req.body.appointmentDate, 20);
  const appointmentTime = asString(req.body.appointmentTime, 20);
  const notes = asString(req.body.notes, 500);

  if (!isValidObjectId(customerId) || !isValidObjectId(serviceId)) {
    return res.status(400).json({ message: 'Please select a valid customer and service.' });
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(appointmentDate) || !/^\d{2}:\d{2}$/.test(appointmentTime)) {
    return res.status(400).json({ message: 'Valid appointment date and time are required.' });
  }

  const [customer, service] = await Promise.all([
    Customer.findOne({ _id: customerId, businessId }),
    Product.findOne({ _id: serviceId, businessId }),
  ]);

  if (!customer) {
    return res.status(404).json({ message: 'Selected customer was not found.' });
  }
  if (!service) {
    return res.status(404).json({ message: 'Selected service was not found.' });
  }

  const booking = await Booking.create({
    businessId,
    customerId: customer._id,
    customerName: customer.fullName,
    serviceId: service._id,
    serviceName: service.name,
    servicePrice: service.price,
    durationMinutes: service.durationMinutes || 60,
    appointmentDate,
    appointmentTime,
    status: 'pending',
    notes,
  });

  await createNotification({
    businessId,
    type: 'booking_created',
    title: `New booking: ${service.name}`,
    message: `${customer.fullName} scheduled for ${appointmentDate} at ${appointmentTime}.`,
    link: '/bookings',
    relatedId: booking._id,
  });

  await logActivity({
    businessId,
    actorId: req.user._id,
    actorName: req.user.fullName,
    action: `Scheduled ${service.name} for ${customer.fullName}`,
    entityType: 'booking',
    details: `${appointmentDate} at ${appointmentTime}`,
  });

  return res.status(201).json({ booking });
}

export async function updateBookingStatus(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid booking ID.' });
  }

  const status = req.body.status;
  if (!['pending', 'confirmed', 'completed', 'cancelled'].includes(status)) {
    return res.status(400).json({ message: 'Invalid booking status.' });
  }

  const booking = await Booking.findOneAndUpdate(
    { _id: id, businessId: req.business._id },
    { status },
    { new: true }
  );

  if (!booking) {
    return res.status(404).json({ message: 'Booking not found.' });
  }

  await logActivity({
    businessId: req.business._id,
    actorId: req.user._id,
    actorName: req.user.fullName,
    action: `Updated booking status to ${status}`,
    entityType: 'booking',
    details: `${booking.customerName} · ${booking.serviceName}`,
  });

  return res.json({ booking });
}

export async function deleteBooking(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid booking ID.' });
  }

  const deleted = await Booking.findOneAndDelete({
    _id: id,
    businessId: req.business._id,
  });

  if (!deleted) {
    return res.status(404).json({ message: 'Booking not found.' });
  }

  return res.json({ message: 'Booking deleted successfully.' });
}
