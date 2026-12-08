import { formatPrice } from '../lib/shop';
import { optimizeImage, posStyle } from '../lib/image';

interface Props {
  products: any[];
  onEdit: (product: any) => void;
  onDelete: (product: any) => void;
}

export default function AdminProducts({ products, onEdit, onDelete }: Props) {
  if (products.length === 0) return <p className="text-center opacity-60 py-16">No products yet — add your first box.</p>;

  return (
    <ul className="flex flex-col gap-3">
      {products.map((p) => (
        <li key={p.id} className="flex items-center gap-4 rounded-box bg-base-100 p-3 shadow-sm">
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-base-200">
            {p.imageUrl && <img src={optimizeImage(p.imageUrl, 160)} alt="" className="h-full w-full object-cover" style={posStyle(p.imagePosY)} />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium truncate">{p.name}</p>
            <p className="text-sm opacity-70">{formatPrice(p.price)}</p>
          </div>
          {!p.published && <span className="badge badge-warning badge-sm">Hidden</span>}
          {!p.inStock && <span className="badge badge-error badge-sm">Sold out</span>}
          <button type="button" className="btn btn-sm btn-outline" onClick={() => onEdit(p)}>Edit</button>
          <button type="button" className="btn btn-sm btn-ghost text-error" onClick={() => onDelete(p)}>Delete</button>
        </li>
      ))}
    </ul>
  );
}
