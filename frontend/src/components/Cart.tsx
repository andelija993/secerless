import { useEffect, useRef, useState } from 'react';
import { useTranslations, useTranslatedPath } from '../i18n/utils';
import {
  clearCart, formatPrice, getCart, getProducts, onCartChange, placeOrder, productName, setQuantity,
  type CartLine, type Product,
} from '../lib/shop';
import { optimizeImage, posStyle } from '../lib/image';
import { showToast } from '../lib/toast';

const EMPTY_FORM = { name: '', email: '', phone: '', address: '', city: '', postalCode: '', note: '' };
const DELIVERY_MINIMUM = 3000;

export default function Cart({ lang }: { lang: 'en' | 'sr' }) {
  const t = useTranslations(lang);
  const path = useTranslatedPath(lang);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fulfillment, setFulfillment] = useState<'delivery' | 'pickup'>('delivery');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [placed, setPlaced] = useState(false);
  const [website, setWebsite] = useState('');
  const openedAt = useRef(Date.now());
  const confirmationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getProducts().then((list) => {
      setProducts(list);
      // Drop lines for products that were removed or sold out since they were added
      const available = new Set(list.filter((p) => p.inStock).map((p) => p.id));
      const gone = getCart().filter((l) => !available.has(l.productId));
      if (gone.length) {
        gone.forEach((l) => setQuantity(l.productId, 0));
        showToast(t('cart.unavailable'), 'info');
      }
    });
    setCart(getCart());
    return onCartChange(() => setCart(getCart()));
  }, []);

  useEffect(() => {
    if (!placed || !confirmationRef.current) return;
    confirmationRef.current.focus({ preventScroll: true });
    confirmationRef.current.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      block: 'center',
    });
  }, [placed]);

  if (placed) {
    return (
      <div
        ref={confirmationRef}
        tabIndex={-1}
        role="status"
        aria-live="polite"
        className="text-center py-16 flex flex-col items-center gap-4 scroll-mt-24"
      >
        <span className="text-5xl">🌴</span>
        <h2 className="text-2xl font-bold">{t('cart.thanksTitle')}</h2>
        <p className="opacity-70 max-w-md">{t('cart.thanksText')}</p>
        <a href={path('/shop')} className="btn btn-primary mt-2">{t('cart.browse')}</a>
      </div>
    );
  }

  if (!products) {
    return (
      <div className="flex justify-center py-24">
        <span className="loading loading-spinner loading-lg text-primary" />
      </div>
    );
  }

  const lines = cart.flatMap((l) => {
    const product = products.find((p) => p.id === l.productId);
    return product ? [{ ...l, product }] : [];
  });
  const total = lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0);
  const deliveryBelowMinimum = fulfillment === 'delivery' && total < DELIVERY_MINIMUM;

  if (lines.length === 0) {
    return (
      <div className="text-center py-16 flex flex-col items-center gap-4">
        <p className="opacity-70">{t('cart.empty')}</p>
        <a href={path('/shop')} className="btn btn-primary">{t('cart.browse')}</a>
      </div>
    );
  }

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSending(true);
    const { ok, data } = await placeOrder({ ...form, fulfillment, items: cart, website, elapsed: Date.now() - openedAt.current });
    setSending(false);
    if (!ok) return setError(data?.error || t('cart.failed'));
    clearCart();
    setPlaced(true);
  }

  const field = (key: keyof typeof EMPTY_FORM, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="fieldset">
      <span className="fieldset-legend justify-start">{label}</span>
      <input className="input w-full" value={form[key]} onChange={(e) => set({ [key]: e.target.value })} required {...props} />
    </label>
  );

  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <ul className="flex flex-col gap-4 self-start">
        {lines.map(({ product, quantity }) => (
          <li key={product.id} className="flex items-center gap-4 rounded-box bg-base-100 p-3 shadow-sm">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-base-200">
              {product.imageUrl && (
                <img src={optimizeImage(product.imageUrl, 200)} alt="" className="h-full w-full object-cover" style={posStyle(product.imagePosY)} />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{productName(product, lang)}</p>
              <p className="text-sm opacity-70">{formatPrice(product.price)}</p>
              <div className="join mt-1">
                <button type="button" className="join-item btn btn-xs" aria-label="−" onClick={() => setQuantity(product.id, quantity - 1)}>−</button>
                <span className="join-item btn btn-xs btn-ghost pointer-events-none">{quantity}</span>
                <button type="button" className="join-item btn btn-xs" aria-label="+" onClick={() => setQuantity(product.id, quantity + 1)}>+</button>
              </div>
            </div>
            <div className="text-right">
              <p className="font-semibold">{formatPrice(product.price * quantity)}</p>
              <button type="button" className="btn btn-ghost btn-xs" onClick={() => setQuantity(product.id, 0)}>{t('cart.remove')}</button>
            </div>
          </li>
        ))}
        <li className="flex justify-between px-3 text-lg font-semibold">
          <span>{t('cart.total')}</span>
          <span>{formatPrice(total)}</span>
        </li>
        <li className="px-3 text-sm opacity-70">{t('cart.shippingNote')}</li>
        {deliveryBelowMinimum && (
          <li className="px-3 text-sm text-error" role="status" aria-live="polite">
            {t('cart.deliveryMinimum').replace('{amount}', formatPrice(DELIVERY_MINIMUM - total))}
          </li>
        )}
      </ul>

      <form onSubmit={submit} className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">{t('cart.delivery')}</h2>
        {error && <div className="alert alert-error text-sm py-2"><span>{error}</span></div>}
        <input
          type="text" name="website" value={website} onChange={(e) => setWebsite(e.target.value)}
          tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden"
        />
        {field('name', t('cart.name'), { autoComplete: 'name', maxLength: 100 })}
        {field('email', t('cart.email'), { type: 'email', autoComplete: 'email', maxLength: 150 })}
        {field('phone', t('cart.phone'), { type: 'tel', autoComplete: 'tel', maxLength: 40 })}
        <div className="grid grid-cols-2 gap-3">
          <label className="fieldset">
            <span className="fieldset-legend justify-start">{t('cart.city')}</span>
            <select
              className="select w-full"
              value={form.city}
              required
              onChange={(e) => {
                const city = e.target.value;
                set({ city });
                if (city === 'Vlasotince') setFulfillment('pickup');
              }}
            >
              <option value="">{t('cart.cityPlaceholder')}</option>
              <option value="Vlasotince">{t('cart.cityVlasotince')}</option>
              <option value="Niš">{t('cart.cityNis')}</option>
              <option value="Leskovac">{t('cart.cityLeskovac')}</option>
              <option value="Beograd">{t('cart.cityBelgrade')}</option>
            </select>
          </label>
          <label className="fieldset">
            <span className="fieldset-legend justify-start">{t('cart.fulfillment')}</span>
            <select
              className="select w-full"
              value={fulfillment}
              required
              disabled={!form.city}
              onChange={(e) => setFulfillment(e.target.value === 'pickup' ? 'pickup' : 'delivery')}
            >
              <option value="delivery" disabled={form.city === 'Vlasotince'}>{t('cart.deliveryOption')}</option>
              <option value="pickup">{t('cart.pickupOption')}</option>
            </select>
          </label>
        </div>
        {fulfillment === 'delivery' && (
          <div className="grid grid-cols-2 gap-3">
            {field('address', t('cart.address'), { autoComplete: 'street-address', maxLength: 200 })}
            {field('postalCode', t('cart.postalCode'), { autoComplete: 'postal-code', maxLength: 20 })}
          </div>
        )}
        <label className="fieldset">
          <span className="fieldset-legend justify-start">{t('cart.note')}</span>
          <textarea className="textarea w-full" rows={2} maxLength={500} value={form.note} onChange={(e) => set({ note: e.target.value })} />
        </label>
        {t('cart.payment') && <p className="text-sm opacity-70">{t('cart.payment')}</p>}
        <button type="submit" className="btn btn-primary" disabled={sending || deliveryBelowMinimum}>
          {sending ? <span className="loading loading-spinner loading-sm" /> : `${t('cart.place')} · ${formatPrice(total)}`}
        </button>
      </form>
    </div>
  );
}
