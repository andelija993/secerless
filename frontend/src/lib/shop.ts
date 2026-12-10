import { request } from './api';

export interface Product {
  id: string;
  name: string;
  nameSr: string | null;
  description: string | null;
  descriptionSr: string | null;
  imageUrl: string | null;
  imagePosY: number;
  price: number;
  inStock: boolean;
  published: boolean;
}

export interface OrderInput {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  fulfillment: 'delivery' | 'pickup';
  note: string;
  items: CartLine[];
  website: string;
  elapsed: number;
}

export interface CartLine {
  productId: string;
  quantity: number;
}

const CART_KEY = 'secerless_cart';
const CART_EVENT = 'secerless:cart';

export const getProducts = async (): Promise<Product[]> => {
  const { ok, data } = await request('/products');
  return ok ? data : [];
};

export const placeOrder = (order: OrderInput) => request('/orders', 'POST', order);

export const productName = (p: Product, lang: string) => (lang === 'sr' && p.nameSr) || p.name;
export const productDescription = (p: Product, lang: string) => (lang === 'sr' && p.descriptionSr) || p.description;

export const formatPrice = (amount: number) => `${amount.toLocaleString('sr-RS')} RSD`;

export function getCart(): CartLine[] {
  try {
    const cart = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    return Array.isArray(cart) ? cart.filter((l) => typeof l?.productId === 'string' && l.quantity > 0) : [];
  } catch {
    return [];
  }
}

function saveCart(cart: CartLine[]) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  window.dispatchEvent(new Event(CART_EVENT));
}

export function addToCart(productId: string) {
  const cart = getCart();
  const line = cart.find((l) => l.productId === productId);
  if (line) line.quantity = Math.min(line.quantity + 1, 50);
  else cart.push({ productId, quantity: 1 });
  saveCart(cart);
}

export function setQuantity(productId: string, quantity: number) {
  saveCart(getCart().flatMap((l) => (l.productId !== productId ? [l] : quantity > 0 ? [{ ...l, quantity: Math.min(quantity, 50) }] : [])));
}

export const clearCart = () => saveCart([]);

// Fires on every cart change, including changes made in another tab
export function onCartChange(listener: () => void) {
  window.addEventListener(CART_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(CART_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}
