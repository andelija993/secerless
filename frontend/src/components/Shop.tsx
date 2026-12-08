import { useEffect, useState } from 'react';
import { useTranslations } from '../i18n/utils';
import { addToCart, formatPrice, getProducts, productDescription, productName, type Product } from '../lib/shop';
import { optimizeImage, posStyle } from '../lib/image';
import { showToast } from '../lib/toast';

export default function Shop({ lang }: { lang: 'en' | 'sr' }) {
  const t = useTranslations(lang);
  const [products, setProducts] = useState<Product[] | null>(null);

  useEffect(() => {
    getProducts().then(setProducts);
  }, []);

  if (!products) {
    return (
      <div className="flex justify-center py-24">
        <span className="loading loading-spinner loading-lg text-primary" />
      </div>
    );
  }

  if (products.length === 0) {
    return <p className="text-center opacity-70 py-24">{t('shop.empty')}</p>;
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((p) => {
        const description = productDescription(p, lang);
        return (
          <article key={p.id} className="card bg-base-100 shadow-md overflow-hidden">
            <figure className="aspect-square bg-base-200">
              {p.imageUrl && (
                <img src={optimizeImage(p.imageUrl, 700)} alt={productName(p, lang)} loading="lazy" className="h-full w-full object-cover" style={posStyle(p.imagePosY)} />
              )}
            </figure>
            <div className="card-body">
              <h2 className="card-title font-display">{productName(p, lang)}</h2>
              {description && <p className="text-sm opacity-70 whitespace-pre-line">{description}</p>}
              <div className="card-actions items-center justify-between mt-2">
                <span className="text-lg font-semibold">{formatPrice(p.price)}</span>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={!p.inStock}
                  onClick={() => {
                    addToCart(p.id);
                    showToast(t('shop.added'));
                  }}
                >
                  {p.inStock ? t('shop.add') : t('shop.soldOut')}
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
