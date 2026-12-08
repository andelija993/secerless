import prisma from '../lib/prisma.js';
import { sendMail } from '../lib/mailer.js';

const STATUSES = ['NEW', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const MAX_LINES = 20;
const MAX_QUANTITY = 50;

const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

const bad = (message) => Object.assign(new Error(message), { status: 400 });

// Prices always come from the database, never from the browser
export async function createOrder(req, res) {
  const { items, note } = req.body;
  const customer = {
    name: text(req.body.name, 100),
    email: text(req.body.email, 150),
    phone: text(req.body.phone, 40),
    address: text(req.body.address, 200),
    city: text(req.body.city, 100),
    postalCode: text(req.body.postalCode, 20),
  };
  if (Object.values(customer).some((v) => !v)) throw bad('Please fill in all the delivery details');
  if (!/^\S+@\S+\.\S+$/.test(customer.email)) throw bad('Please enter a valid email address');
  if (!Array.isArray(items) || items.length === 0 || items.length > MAX_LINES) throw bad('Your cart is empty');

  const quantities = new Map();
  for (const item of items) {
    const quantity = Number(item?.quantity);
    if (typeof item?.productId !== 'string' || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      throw bad('Invalid cart');
    }
    quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + quantity);
  }

  const products = await prisma.product.findMany({ where: { id: { in: [...quantities.keys()] }, published: true, inStock: true } });
  if (products.length !== quantities.size) throw bad('Some items in your cart are no longer available');

  const lines = products.map((p) => ({ productId: p.id, name: p.name, price: p.price, quantity: quantities.get(p.id) }));
  const total = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);

  const order = await prisma.order.create({
    data: { ...customer, note: text(note, 500) || null, total, items: { create: lines } },
    include: { items: true },
  });

  // The order is already saved, so a mail failure shouldn't fail the request
  try {
    await sendMail({
      subject: `Šećerless — new order #${order.number} (${total} RSD)`,
      text: [
        `Order #${order.number}`,
        ...lines.map((l) => `${l.quantity} × ${l.name} — ${l.price * l.quantity} RSD`),
        `Total: ${total} RSD (cash on delivery)`,
        '',
        `${customer.name} <${customer.email}>, ${customer.phone}`,
        `${customer.address}, ${customer.postalCode} ${customer.city}`,
        order.note ? `Note: ${order.note}` : '',
      ].join('\n'),
      replyTo: customer.email,
    });
  } catch (err) {
    console.error('Failed to send order email', err);
  }

  res.status(201).json({ number: order.number, total });
}

export async function getOrders(req, res) {
  res.json(await prisma.order.findMany({ include: { items: true }, orderBy: { createdAt: 'desc' } }));
}

export async function updateOrderStatus(req, res) {
  const { status } = req.body;
  if (!STATUSES.includes(status)) throw bad('Invalid status');
  const order = await prisma.order.update({ where: { id: req.params.id }, data: { status }, include: { items: true } });
  res.json(order);
}

export async function deleteOrder(req, res) {
  await prisma.order.delete({ where: { id: req.params.id } });
  res.status(204).send();
}
