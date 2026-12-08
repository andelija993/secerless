import { useEffect, useState } from 'react';
import { getCart, onCartChange } from '../lib/shop';

export default function CartLink({ href, label }: { href: string; label: string }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const update = () => setCount(getCart().reduce((sum, l) => sum + l.quantity, 0));
    update();
    return onCartChange(update);
  }, []);

  return (
    <a href={href} className="btn btn-ghost btn-circle btn-sm sm:btn-md indicator" aria-label={label} title={label}>
      {count > 0 && <span className="indicator-item badge badge-primary badge-sm min-w-5 h-5 px-1 text-xs font-bold text-primary-content">{count}</span>}
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l3-8H5.4M7 13 5.4 5M7 13l-2 4h13M9 21a1 1 0 100-2 1 1 0 000 2zm9 0a1 1 0 100-2 1 1 0 000 2z" />
      </svg>
    </a>
  );
}
