import prisma from '../lib/prisma.js';
import { cached } from '../lib/cache.js';

function productData(body) {
  const data = {};
  for (const key of ['name', 'imageUrl', 'imagePosY', 'inStock', 'published']) {
    if (body[key] !== undefined) data[key] = body[key];
  }
  for (const key of ['nameSr', 'description', 'descriptionSr']) {
    if (body[key] !== undefined) data[key] = body[key] || null;
  }
  if (body.price !== undefined) {
    const price = Number(body.price);
    if (!Number.isInteger(price) || price < 0) {
      throw Object.assign(new Error('Price must be a whole number of dinars'), { status: 400 });
    }
    data.price = price;
  }
  return data;
}

const order = [{ position: 'asc' }, { createdAt: 'desc' }];

export async function getProducts(req, res) {
  const products = await cached('products:all', () => prisma.product.findMany({ where: { published: true }, orderBy: order }));
  res.json(products);
}

export async function getAdminProducts(req, res) {
  res.json(await prisma.product.findMany({ orderBy: order }));
}

export async function createProduct(req, res) {
  const data = productData(req.body);
  if (!data.name || data.price === undefined) return res.status(400).json({ error: 'Name and price are required' });
  const first = await prisma.product.aggregate({ _min: { position: true } });
  const product = await prisma.product.create({ data: { ...data, position: (first._min.position ?? 1) - 1 } });
  res.status(201).json(product);
}

export async function updateProduct(req, res) {
  const product = await prisma.product.update({ where: { id: req.params.id }, data: productData(req.body) });
  res.json(product);
}

export async function deleteProduct(req, res) {
  await prisma.product.delete({ where: { id: req.params.id } });
  res.status(204).send();
}
