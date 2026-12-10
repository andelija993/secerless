import { formatPrice } from '../lib/shop';

export const ORDER_STATUSES = ['NEW', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'] as const;

const BADGE: Record<string, string> = {
  NEW: 'badge-info',
  CONFIRMED: 'badge-primary',
  SHIPPED: 'badge-secondary',
  DELIVERED: 'badge-success',
  CANCELLED: 'badge-error',
};

interface Props {
  orders: any[];
  onStatus: (id: string, status: string) => void;
  onDelete: (order: any) => void;
}

export default function AdminOrders({ orders, onStatus, onDelete }: Props) {
  if (orders.length === 0) return <p className="text-center opacity-60 py-16">No orders yet.</p>;

  return (
    <ul className="flex flex-col gap-4">
      {orders.map((o) => (
        <li key={o.id} className="rounded-box bg-base-100 p-4 shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <span className="font-semibold">#{o.number}</span>
              <span className={`badge badge-sm ${BADGE[o.status]}`}>{o.status}</span>
              <span className="text-xs opacity-60">{new Date(o.createdAt).toLocaleString()}</span>
            </div>
            <span className="font-semibold">{formatPrice(o.total)}</span>
          </div>

          <ul className="text-sm">
            {o.items.map((i: any) => (
              <li key={i.id}>{i.quantity} × {i.name} — {formatPrice(i.price * i.quantity)}</li>
            ))}
          </ul>

          <div className="text-sm opacity-80">
            <p>{o.name} · <a className="link" href={`mailto:${o.email}`}>{o.email}</a> · <a className="link" href={`tel:${o.phone}`}>{o.phone}</a></p>
            <p>{o.address}{o.postalCode ? `, ${o.postalCode}` : ''} {o.city}</p>
            {o.note && <p className="italic">“{o.note}”</p>}
          </div>

          <div className="flex items-center justify-between gap-3">
            <select className="select select-sm w-40" value={o.status} aria-label="Order status" onChange={(e) => onStatus(o.id, e.target.value)}>
              {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <button type="button" className="btn btn-sm btn-ghost text-error" onClick={() => onDelete(o)}>Delete</button>
          </div>
        </li>
      ))}
    </ul>
  );
}
