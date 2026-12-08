import { useState } from 'react';
import ImageUpload from './ImageUpload';
import PhotoPosition from './PhotoPosition';

interface Props {
  initial: any | null;
  onSave: (data: object) => Promise<{ ok: boolean; error?: string }>;
  onCancel: () => void;
}

export default function ProductForm({ initial, onSave, onCancel }: Props) {
  const [form, setForm] = useState({
    name: initial?.name ?? '',
    nameSr: initial?.nameSr ?? '',
    description: initial?.description ?? '',
    descriptionSr: initial?.descriptionSr ?? '',
    imageUrl: initial?.imageUrl ?? '',
    imagePosY: initial?.imagePosY ?? 50,
    price: String(initial?.price ?? ''),
    inStock: initial?.inStock ?? true,
    published: initial?.published ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    const result = await onSave({ ...form, price: Number(form.price), imageUrl: form.imageUrl || null });
    setSaving(false);
    if (!result.ok) setError(result.error ?? 'Something went wrong.');
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <h2 className="text-xl font-bold">{initial ? 'Edit Product' : 'New Product'}</h2>
      {error && <div className="alert alert-error text-sm py-2"><span>{error}</span></div>}

      <div className="grid gap-4 md:grid-cols-2">
        <label className="fieldset">
          <span className="fieldset-legend justify-start">English name *</span>
          <input type="text" className="input w-full" value={form.name} required onChange={(e) => set({ name: e.target.value })} />
        </label>
        <label className="fieldset">
          <span className="fieldset-legend justify-start">Srpski naziv (optional)</span>
          <input type="text" className="input w-full" value={form.nameSr} onChange={(e) => set({ nameSr: e.target.value })} />
        </label>
        <label className="fieldset">
          <span className="fieldset-legend justify-start">English description</span>
          <textarea className="textarea w-full" rows={4} value={form.description} onChange={(e) => set({ description: e.target.value })} />
        </label>
        <label className="fieldset">
          <span className="fieldset-legend justify-start">Srpski opis (optional)</span>
          <textarea className="textarea w-full" rows={4} value={form.descriptionSr} onChange={(e) => set({ descriptionSr: e.target.value })} />
        </label>
      </div>

      <label className="fieldset max-w-xs">
        <span className="fieldset-legend justify-start">Price (RSD) *</span>
        <input type="number" min={0} step={1} className="input w-full" value={form.price} required onChange={(e) => set({ price: e.target.value })} />
      </label>

      <ImageUpload value={form.imageUrl} onUpload={(imageUrl) => set({ imageUrl })} label="Photo" />
      {form.imageUrl && <PhotoPosition url={form.imageUrl} value={form.imagePosY} onChange={(imagePosY) => set({ imagePosY })} />}

      <label className="flex items-center gap-3 cursor-pointer select-none">
        <input type="checkbox" className="toggle toggle-primary" checked={form.inStock} onChange={(e) => set({ inStock: e.target.checked })} />
        <span className="text-sm">{form.inStock ? '📦 In stock' : '⛔ Sold out (cannot be ordered)'}</span>
      </label>
      <label className="flex items-center gap-3 cursor-pointer select-none">
        <input type="checkbox" className="toggle toggle-primary" checked={form.published} onChange={(e) => set({ published: e.target.checked })} />
        <span className="text-sm">{form.published ? '🟢 Visible in the shop' : '🟡 Hidden from the shop'}</span>
      </label>

      <div className="flex justify-end gap-3 pt-2 border-t border-base-300">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : initial ? 'Save Changes' : 'Create Product'}
        </button>
      </div>
    </form>
  );
}
