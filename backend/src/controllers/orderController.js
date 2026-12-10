import prisma from '../lib/prisma.js';
import { sendMail } from '../lib/mailer.js';

const STATUSES = ['NEW', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const MAX_LINES = 20;
const MAX_QUANTITY = 50;
const MIN_FILL_MS = 3000;
const MAX_ORDERS_PER_PHONE = 3;
const HOUR_MS = 60 * 60 * 1000;
const MIN_DELIVERY_TOTAL = 3000;
const CITIES = new Map([
  ['vlasotince', 'Vlasotince'],
  ['nis', 'Niš'],
  ['leskovac', 'Leskovac'],
  ['beograd', 'Beograd'],
]);

const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
})[char]);
const formatPrice = (amount) => `${amount.toLocaleString('sr-RS')} RSD`;

const bad = (message) => Object.assign(new Error(message), { status: 400 });

// Prices always come from the database, never from the browser
export async function createOrder(req, res) {
  const { items, note, fulfillment } = req.body;

  // Bots fill the hidden field and submit instantly; pretend success so they don't retry
  if (req.body.website || !(Number(req.body.elapsed) >= MIN_FILL_MS)) return res.status(201).json({ number: 0, total: 0 });

  const cityInput = text(req.body.city, 100).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('sr');
  const city = CITIES.get(cityInput);
  if (!city) throw bad('Orders are currently available only in Vlasotince, Niš, Leskovac, and Belgrade');
  if (!['delivery', 'pickup'].includes(fulfillment)) throw bad('Please choose delivery or pickup');
  if (city === 'Vlasotince' && fulfillment === 'delivery') throw bad('Delivery is not available in Vlasotince; please choose pickup');

  const customer = {
    name: text(req.body.name, 100),
    email: text(req.body.email, 150),
    phone: text(req.body.phone, 40),
    address: fulfillment === 'pickup' ? 'Pickup by arrangement' : text(req.body.address, 200),
    city,
    postalCode: fulfillment === 'pickup' ? '' : text(req.body.postalCode, 20),
  };
  if (!customer.name || !customer.email || !customer.phone || !customer.city ||
      (fulfillment === 'delivery' && (!customer.address || !customer.postalCode))) {
    throw bad('Please fill in all the delivery details');
  }
  if (!/^\S+@\S+\.\S+$/.test(customer.email)) throw bad('Please enter a valid email address');
  if (!Array.isArray(items) || items.length === 0 || items.length > MAX_LINES) throw bad('Your cart is empty');

  const recent = await prisma.order.count({ where: { phone: customer.phone, createdAt: { gte: new Date(Date.now() - HOUR_MS) } } });
  if (recent >= MAX_ORDERS_PER_PHONE) throw Object.assign(new Error('Too many orders from this phone number, please try again later'), { status: 429 });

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
  if (fulfillment === 'delivery' && total < MIN_DELIVERY_TOTAL) {
    throw bad('Delivery orders require a minimum product total of 3,000 RSD');
  }

  const order = await prisma.order.create({
    data: { ...customer, note: text(note, 500) || null, total, items: { create: lines } },
    include: { items: true },
  });

  const deliveryFeeNote = city === 'Beograd'
    ? 'Trošak dostave iznosi 300–500 RSD, u zavisnosti od dela Beograda; cena će biti potvrđena prema adresi i plaća se posebno.'
    : 'Trošak dostave iznosi 300 RSD i plaća se posebno.';
  const fulfillmentLabel = fulfillment === 'delivery'
    ? city === 'Beograd' ? 'Dostava (300–500 RSD; cena se potvrđuje prema adresi)' : 'Dostava (+300 RSD)'
    : 'Preuzimanje po dogovoru';
  const addressLines = fulfillment === 'delivery'
    ? [`Adresa: ${customer.address}`, `Poštanski broj i grad: ${customer.postalCode} ${customer.city}`]
    : [`Grad: ${customer.city}`, 'Preuzimanje po dogovoru'];
  const textLines = [
    `NOVA PORUDŽBINA #${order.number}`,
    '',
    'PROIZVODI',
    ...lines.map((line) => `${line.quantity} × ${line.name} — ${formatPrice(line.price * line.quantity)}`),
    '',
    `UKUPNO ZA PROIZVODE: ${formatPrice(total)}`,
    'Plaćanje kutije: gotovinom pri preuzimanju/dostavi.',
    '',
    'DOSTAVA / PREUZIMANJE',
    fulfillmentLabel,
    ...addressLines,
    fulfillment === 'delivery' ? deliveryFeeNote : '',
    '',
    'KUPAC',
    customer.name,
    `Email: ${customer.email}`,
    `Telefon: ${customer.phone}`,
    order.note ? `Napomena: ${order.note}` : '',
  ].filter(Boolean);
  const itemRows = lines.map((line) => `
    <tr>
      <td style="padding:12px 0;border-bottom:1px solid #eee8e2;">${line.quantity} × ${escapeHtml(line.name)}</td>
      <td style="padding:12px 0;border-bottom:1px solid #eee8e2;text-align:right;white-space:nowrap;">${formatPrice(line.price * line.quantity)}</td>
    </tr>`).join('');
  const html = `
    <div style="margin:0;padding:32px 12px;background:#f8f4ef;font-family:Arial,sans-serif;color:#38251f;">
      <div style="max-width:560px;margin:0 auto;padding:28px;background:#fff;border:1px solid #eee8e2;border-radius:16px;">
        <p style="margin:0 0 8px;color:#98705f;font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;">Šećerless</p>
        <h1 style="margin:0 0 24px;font-size:24px;">Nova porudžbina #${order.number}</h1>
        <h2 style="margin:0;font-size:15px;">Proizvodi</h2>
        <table role="presentation" style="width:100%;border-collapse:collapse;font-size:14px;">
          <tbody>${itemRows}</tbody>
        </table>
        <p style="margin:18px 0 4px;font-size:18px;font-weight:bold;">Ukupno za proizvode: ${formatPrice(total)}</p>
        <p style="margin:0;color:#75665f;font-size:13px;">Plaćanje kutije: gotovinom pri preuzimanju/dostavi.</p>
        <div style="margin-top:24px;padding:18px;background:#f8f4ef;border-radius:12px;">
          <h2 style="margin:0 0 10px;font-size:15px;">Dostava / preuzimanje</h2>
          <p style="margin:0 0 6px;font-size:14px;font-weight:bold;">${fulfillmentLabel}</p>
          ${addressLines.map((line) => `<p style="margin:0 0 5px;font-size:14px;">${escapeHtml(line)}</p>`).join('')}
          ${fulfillment === 'delivery' ? `<p style="margin:8px 0 0;color:#75665f;font-size:13px;">${escapeHtml(deliveryFeeNote)}</p>` : ''}
        </div>
        <div style="margin-top:24px;">
          <h2 style="margin:0 0 10px;font-size:15px;">Podaci o kupcu</h2>
          <p style="margin:0 0 5px;font-size:14px;">${escapeHtml(customer.name)}</p>
          <p style="margin:0 0 5px;font-size:14px;"><a href="mailto:${escapeHtml(customer.email)}" style="color:#805b4d;">${escapeHtml(customer.email)}</a></p>
          <p style="margin:0;font-size:14px;"><a href="tel:${escapeHtml(customer.phone)}" style="color:#805b4d;">${escapeHtml(customer.phone)}</a></p>
          ${order.note ? `<p style="margin:14px 0 0;padding-top:12px;border-top:1px solid #eee8e2;font-size:14px;"><strong>Napomena:</strong> ${escapeHtml(order.note)}</p>` : ''}
        </div>
      </div>
    </div>`;

  sendMail({
    subject: `Šećerless | Nova porudžbina #${order.number} · ${formatPrice(total)}`,
    text: textLines.join('\n'),
    html,
    replyTo: customer.email,
  }).catch((err) => console.error('Failed to send order email', err));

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
