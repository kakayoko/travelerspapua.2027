import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  Mail,
  Pencil,
  Plus,
  Save,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Article,
  ContactSubmission,
  Destination,
  FaqItem,
  Language,
  Operator,
  OperatorStatus,
  TourPackage,
  TripCategory,
  TripType,
} from '../types';
import { PAPUA_PROVINCES } from '../data/seedData';
import { DEFAULT_USD_RATE, formatDualPrice, formatRupiah } from '../utils/booking';
import { getCategoryLabel, sanitizeSlug } from '../utils/cms';
import { GalleryUploaderField, ImagePickerField } from './SuperAdminCMS';
import { ResilientImage } from './Icons';

/* ---------------- TRIP CATEGORIES MANAGER ---------------- */
export function CategoriesManagerPanel({
  lang,
  categories,
  onSaveCategory,
  onDeleteCategory,
}: {
  lang: Language;
  categories: TripCategory[];
  onSaveCategory: (cat: TripCategory, isNew: boolean) => void;
  onDeleteCategory: (id: number) => void;
}) {
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<'all' | TripCategory['group']>('all');
  const [editing, setEditing] = useState<{ item: TripCategory; isNew: boolean } | null>(null);

  const filtered = categories
    .filter((c) => {
      const matchGroup = groupFilter === 'all' || c.group === groupFilter;
      const q = query.toLowerCase();
      const matchQuery =
        !q ||
        c.name.id.toLowerCase().includes(q) ||
        c.name.en.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q);
      return matchGroup && matchQuery;
    })
    .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);

  const openNew = () => {
    setEditing({
      isNew: true,
      item: {
        id: Math.max(0, ...categories.map((c) => c.id)) + 1,
        slug: '',
        group: groupFilter === 'destination_theme' ? 'destination_theme' : 'trip_type',
        name: { id: '', en: '' },
        description: { id: '', en: '' },
        imageUrl: null,
        active: true,
        sortOrder: categories.length + 1,
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/85 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === 'id' ? 'Cari kategori trip...' : 'Search trip categories...'}
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value as 'all' | TripCategory['group'])}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0B2D48]"
          >
            <option value="all">{lang === 'id' ? 'Semua Grup' : 'All Groups'}</option>
            <option value="trip_type">{lang === 'id' ? 'Tipe Paket Trip' : 'Trip Type'}</option>
            <option value="destination_theme">
              {lang === 'id' ? 'Kategori Destinasi' : 'Destination Theme'}
            </option>
          </select>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-bold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Tambah Kategori' : 'Add Category'}</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/85 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
            <tr>
              <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Kategori' : 'Category'}</th>
              <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Grup' : 'Group'}</th>
              <th className="py-3 px-4 font-bold">Slug</th>
              <th className="py-3 px-4 font-bold text-center">{lang === 'id' ? 'Aktif' : 'Active'}</th>
              <th className="py-3 px-4 font-bold text-right">{lang === 'id' ? 'Aksi' : 'Action'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-slate-400">
                  {lang === 'id' ? 'Belum ada kategori trip.' : 'No trip categories found.'}
                </td>
              </tr>
            ) : (
              filtered.map((cat) => (
                <tr key={cat.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-11 h-9 rounded-lg overflow-hidden shrink-0 border border-slate-200 bg-slate-100">
                        <ResilientImage
                          src={cat.imageUrl}
                          alt={cat.name[lang]}
                          fallbackTheme="ocean"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-[#0B2D48] truncate">{cat.name[lang]}</p>
                        <p className="text-[11px] text-slate-500 truncate max-w-[260px]">
                          {cat.description[lang]}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                    {cat.group === 'trip_type'
                      ? lang === 'id'
                        ? 'Tipe Paket Trip'
                        : 'Trip Type'
                      : lang === 'id'
                      ? 'Tema Destinasi'
                      : 'Destination Theme'}
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-[#0066CC]">{cat.slug}</td>
                  <td className="py-3 px-4 text-center">
                    <button
                      type="button"
                      onClick={() => onSaveCategory({ ...cat, active: !cat.active }, false)}
                      className={`p-1.5 rounded-lg cursor-pointer ${
                        cat.active ? 'text-emerald-600 bg-emerald-50' : 'text-slate-400 bg-slate-100'
                      }`}
                      aria-label={`Toggle aktif ${cat.name[lang]}`}
                    >
                      {cat.active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </button>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setEditing({ item: structuredClone(cat), isNew: false })}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#0066CC] hover:bg-sky-50 cursor-pointer"
                        aria-label={`Edit ${cat.name[lang]}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCategory(cat.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        aria-label={`Hapus ${cat.name[lang]}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#0B2D48]/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editing.item.name.id.trim()) return;
              const slug = sanitizeSlug(editing.item.slug || editing.item.name.id).replace(/-/g, '_');
              onSaveCategory(
                {
                  ...editing.item,
                  slug,
                  name: {
                    id: editing.item.name.id.trim(),
                    en: editing.item.name.en.trim() || editing.item.name.id.trim(),
                  },
                  description: {
                    id: editing.item.description.id.trim(),
                    en: editing.item.description.en.trim() || editing.item.description.id.trim(),
                  },
                },
                editing.isNew
              );
              setEditing(null);
            }}
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#0B2D48]">
                {editing.isNew
                  ? lang === 'id'
                    ? 'Tambah Kategori Trip'
                    : 'Add Trip Category'
                  : lang === 'id'
                  ? `Edit Kategori: ${editing.item.name.id}`
                  : `Edit Category: ${editing.item.name.en}`}
              </h2>
              <button type="button" onClick={() => setEditing(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Nama Kategori (ID)</span>
                <input
                  required
                  value={editing.item.name.id}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, name: { ...editing.item.name, id: e.target.value } },
                    })
                  }
                  placeholder="cth: Honeymoon Trip"
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Nama Kategori (EN)</span>
                <input
                  value={editing.item.name.en}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, name: { ...editing.item.name, en: e.target.value } },
                    })
                  }
                  placeholder="e.g. Honeymoon Trip"
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Grup Kategori</span>
                <select
                  value={editing.item.group}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, group: e.target.value as TripCategory['group'] },
                    })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
                >
                  <option value="trip_type">{lang === 'id' ? 'Tipe Paket Trip' : 'Trip Type'}</option>
                  <option value="destination_theme">
                    {lang === 'id' ? 'Kategori Destinasi' : 'Destination Theme'}
                  </option>
                </select>
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Urutan Tampil</span>
                <input
                  type="number"
                  value={editing.item.sortOrder}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, sortOrder: Number(e.target.value) || 0 },
                    })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm tabular-nums"
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="block text-xs font-bold text-slate-700 mb-1">
                  Slug (otomatis jika kosong)
                </span>
                <input
                  value={editing.item.slug}
                  onChange={(e) =>
                    setEditing({ ...editing, item: { ...editing.item, slug: e.target.value } })
                  }
                  placeholder="honeymoon_trip"
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Deskripsi (ID)</span>
                <textarea
                  rows={2}
                  value={editing.item.description.id}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: {
                        ...editing.item,
                        description: { ...editing.item.description, id: e.target.value },
                      },
                    })
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs resize-none"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Deskripsi (EN)</span>
                <textarea
                  rows={2}
                  value={editing.item.description.en}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: {
                        ...editing.item,
                        description: { ...editing.item.description, en: e.target.value },
                      },
                    })
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs resize-none"
                />
              </label>
            </div>

            <ImagePickerField
              lang={lang}
              label={lang === 'id' ? 'Foto / Cover Kategori' : 'Category Photo / Cover'}
              value={editing.item.imageUrl}
              maxDimension={900}
              previewClass="w-36 h-24"
              onChange={(imageUrl) =>
                setEditing({ ...editing, item: { ...editing.item, imageUrl } })
              }
            />

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.item.active}
                onChange={(e) =>
                  setEditing({ ...editing, item: { ...editing.item, active: e.target.checked } })
                }
              />
              <span>{lang === 'id' ? 'Aktif & tampil di filter website' : 'Active on website filters'}</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="h-9 px-4 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer"
              >
                {lang === 'id' ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 h-9 px-5 rounded-xl bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-bold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{lang === 'id' ? 'Simpan / Update Kategori' : 'Save / Update Category'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ---------------- DESTINATIONS MANAGER ---------------- */
export function DestinationsManagerPanel({
  lang,
  destinations,
  categories,
  onSaveDestination,
  onDeleteDestination,
}: {
  lang: Language;
  destinations: Destination[];
  categories: TripCategory[];
  onSaveDestination: (dest: Destination, isNew: boolean) => void;
  onDeleteDestination: (id: number) => void;
}) {
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<{ item: Destination; isNew: boolean } | null>(null);

  const themeCategories = categories.filter((c) => c.group === 'destination_theme');

  const filtered = destinations.filter(
    (d) =>
      d.name.toLowerCase().includes(query.toLowerCase()) ||
      d.provinceName.toLowerCase().includes(query.toLowerCase())
  );

  const openNew = () => {
    const prov = PAPUA_PROVINCES[0];
    setEditing({
      isNew: true,
      item: {
        id: Math.max(0, ...destinations.map((d) => d.id)) + 1,
        slug: '',
        name: '',
        tagline: { id: '', en: '' },
        provinceId: prov.id,
        provinceName: prov.name,
        regency: '',
        category: themeCategories[0]?.slug ?? 'marine',
        durationHint: '3–4 Hari',
        priceFrom: 2500000,
        description: { id: '', en: '' },
        activities: [],
        bestTimeToVisit: { id: 'Sepanjang tahun', en: 'Year-round' },
        essentialInfo: { id: 'Hubungi admin untuk info terbaru.', en: 'Contact admin for details.' },
        coordinates: prov.center,
        imageUrl: null,
        imageFallbackTheme: 'ocean',
        gallery: [],
        featured: false,
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/85 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={lang === 'id' ? 'Cari kota atau provinsi...' : 'Search city or province...'}
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs"
          />
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-bold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Tambah Destinasi' : 'Add Destination'}</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/85 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
            <tr>
              <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Destinasi' : 'Destination'}</th>
              <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Kategori' : 'Category'}</th>
              <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Provinsi' : 'Province'}</th>
              <th className="py-3 px-4 font-bold text-right">{lang === 'id' ? 'Mulai Dari' : 'From'}</th>
              <th className="py-3 px-4 font-bold text-center">{lang === 'id' ? 'Galeri' : 'Gallery'}</th>
              <th className="py-3 px-4 font-bold text-center">{lang === 'id' ? 'Unggulan' : 'Featured'}</th>
              <th className="py-3 px-4 font-bold text-right">{lang === 'id' ? 'Aksi' : 'Action'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-400">
                  {lang === 'id' ? 'Belum ada destinasi.' : 'No destinations.'}
                </td>
              </tr>
            ) : (
              filtered.map((dest) => (
                <tr key={dest.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-11 h-9 rounded-lg overflow-hidden shrink-0 border border-slate-200">
                        <ResilientImage
                          src={dest.imageUrl}
                          alt={dest.name}
                          fallbackTheme={dest.imageFallbackTheme}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-[#0B2D48] truncate">{dest.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{dest.tagline[lang]}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                    {getCategoryLabel(categories, dest.category, lang)}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{dest.provinceName}</td>
                  <td className="py-3 px-4 text-right font-bold text-[#0066CC] tabular-nums whitespace-nowrap">
                    {formatRupiah(dest.priceFrom)}
                  </td>
                  <td className="py-3 px-4 text-center tabular-nums text-slate-600">
                    {dest.gallery?.length ?? 0} foto
                  </td>
                  <td className="py-3 px-4 text-center">
                    <button
                      type="button"
                      onClick={() => onSaveDestination({ ...dest, featured: !dest.featured }, false)}
                      className={`p-1.5 rounded-lg cursor-pointer ${
                        dest.featured ? 'text-amber-500 bg-amber-50' : 'text-slate-300 hover:text-slate-500'
                      }`}
                      aria-label={`Toggle unggulan ${dest.name}`}
                    >
                      <Star className={`w-4 h-4 ${dest.featured ? 'fill-amber-400' : ''}`} />
                    </button>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setEditing({ item: structuredClone(dest), isNew: false })}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#0066CC] hover:bg-sky-50 cursor-pointer"
                        aria-label={`Edit ${dest.name}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteDestination(dest.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        aria-label={`Hapus ${dest.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#0B2D48]/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editing.item.name.trim()) return;
              const finalItem: Destination = {
                ...editing.item,
                slug: editing.item.slug || sanitizeSlug(editing.item.name),
                tagline: {
                  id: editing.item.tagline.id || editing.item.name,
                  en: editing.item.tagline.en || editing.item.tagline.id || editing.item.name,
                },
                description: {
                  id: editing.item.description.id || editing.item.tagline.id,
                  en: editing.item.description.en || editing.item.description.id,
                },
              };
              onSaveDestination(finalItem, editing.isNew);
              setEditing(null);
            }}
            className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#0B2D48]">
                {editing.isNew
                  ? lang === 'id'
                    ? 'Tambah Destinasi'
                    : 'Add Destination'
                  : `Edit ${editing.item.name}`}
              </h2>
              <button type="button" onClick={() => setEditing(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'id' ? 'Nama Kota / Destinasi' : 'City / Destination Name'}
                </span>
                <input
                  required
                  value={editing.item.name}
                  onChange={(e) =>
                    setEditing({ ...editing, item: { ...editing.item, name: e.target.value } })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Provinsi</span>
                <select
                  value={editing.item.provinceId}
                  onChange={(e) => {
                    const prov = PAPUA_PROVINCES.find((p) => p.id === e.target.value) ?? PAPUA_PROVINCES[0];
                    setEditing({
                      ...editing,
                      item: { ...editing.item, provinceId: prov.id, provinceName: prov.name },
                    });
                  }}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
                >
                  {PAPUA_PROVINCES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Tagline (ID)</span>
                <input
                  value={editing.item.tagline.id}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, tagline: { ...editing.item.tagline, id: e.target.value } },
                    })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Tagline (EN)</span>
                <input
                  value={editing.item.tagline.en}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, tagline: { ...editing.item.tagline, en: e.target.value } },
                    })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'id' ? 'Harga Mulai (IDR)' : 'Starting Price (IDR)'}
                </span>
                <input
                  type="number"
                  value={editing.item.priceFrom}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, priceFrom: Number(e.target.value) || 0 },
                    })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm tabular-nums"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Kategori</span>
                <select
                  value={editing.item.category}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, category: e.target.value },
                    })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
                >
                  {themeCategories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name[lang]}
                    </option>
                  ))}
                  {!themeCategories.some((c) => c.slug === editing.item.category) && (
                    <option value={editing.item.category}>{editing.item.category}</option>
                  )}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Deskripsi (ID)</span>
                <textarea
                  rows={2}
                  value={editing.item.description.id}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: {
                        ...editing.item,
                        description: { ...editing.item.description, id: e.target.value },
                      },
                    })
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-sm resize-none"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Deskripsi (EN)</span>
                <textarea
                  rows={2}
                  value={editing.item.description.en}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: {
                        ...editing.item,
                        description: { ...editing.item.description, en: e.target.value },
                      },
                    })
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-sm resize-none"
                />
              </label>
            </div>

            <details className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 space-y-3">
              <summary className="text-xs font-extrabold text-[#0B2D48] cursor-pointer select-none">
                {lang === 'id'
                  ? 'Detail Lengkap (Kabupaten, Musim, Aktivitas, Koordinat)'
                  : 'Advanced Details (Regency, Season, Activities, Coordinates)'}
              </summary>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <label className="block">
                  <span className="block text-[11px] font-bold text-slate-700 mb-1">
                    {lang === 'id' ? 'Kabupaten / Kota' : 'Regency / City'}
                  </span>
                  <input
                    value={editing.item.regency}
                    onChange={(e) =>
                      setEditing({ ...editing, item: { ...editing.item, regency: e.target.value } })
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-bold text-slate-700 mb-1">
                    {lang === 'id' ? 'Durasi Rekomendasi' : 'Recommended Duration'}
                  </span>
                  <input
                    value={editing.item.durationHint}
                    onChange={(e) =>
                      setEditing({ ...editing, item: { ...editing.item, durationHint: e.target.value } })
                    }
                    placeholder="3–4 Hari"
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-bold text-slate-700 mb-1">
                    {lang === 'id' ? 'Musim Terbaik (ID)' : 'Best Season (ID)'}
                  </span>
                  <input
                    value={editing.item.bestTimeToVisit.id}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        item: {
                          ...editing.item,
                          bestTimeToVisit: { ...editing.item.bestTimeToVisit, id: e.target.value },
                        },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-bold text-slate-700 mb-1">
                    {lang === 'id' ? 'Musim Terbaik (EN)' : 'Best Season (EN)'}
                  </span>
                  <input
                    value={editing.item.bestTimeToVisit.en}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        item: {
                          ...editing.item,
                          bestTimeToVisit: { ...editing.item.bestTimeToVisit, en: e.target.value },
                        },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-bold text-slate-700 mb-1">
                    Latitude
                  </span>
                  <input
                    type="number"
                    step="0.0001"
                    value={editing.item.coordinates[0]}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        item: {
                          ...editing.item,
                          coordinates: [Number(e.target.value) || 0, editing.item.coordinates[1]],
                        },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-bold text-slate-700 mb-1">
                    Longitude
                  </span>
                  <input
                    type="number"
                    step="0.0001"
                    value={editing.item.coordinates[1]}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        item: {
                          ...editing.item,
                          coordinates: [editing.item.coordinates[0], Number(e.target.value) || 0],
                        },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-bold text-slate-700 mb-1">
                    {lang === 'id' ? 'Info Penting (ID)' : 'Essential Info (ID)'}
                  </span>
                  <textarea
                    rows={2}
                    value={editing.item.essentialInfo.id}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        item: {
                          ...editing.item,
                          essentialInfo: { ...editing.item.essentialInfo, id: e.target.value },
                        },
                      })
                    }
                    className="w-full p-2 rounded-xl border border-slate-200 bg-white text-xs resize-none"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-bold text-slate-700 mb-1">
                    {lang === 'id' ? 'Info Penting (EN)' : 'Essential Info (EN)'}
                  </span>
                  <textarea
                    rows={2}
                    value={editing.item.essentialInfo.en}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        item: {
                          ...editing.item,
                          essentialInfo: { ...editing.item.essentialInfo, en: e.target.value },
                        },
                      })
                    }
                    className="w-full p-2 rounded-xl border border-slate-200 bg-white text-xs resize-none"
                  />
                </label>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-200/80">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-700">
                    {lang === 'id' ? 'Daftar Spot & Aktivitas' : 'Spots & Activities'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        item: {
                          ...editing.item,
                          activities: [...editing.item.activities, { id: '', en: '' }],
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0066CC] text-white text-[11px] font-bold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    {lang === 'id' ? 'Tambah' : 'Add'}
                  </button>
                </div>
                {editing.item.activities.map((act, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      value={act.id}
                      onChange={(e) => {
                        const activities = [...editing.item.activities];
                        activities[idx] = { ...activities[idx], id: e.target.value };
                        setEditing({ ...editing, item: { ...editing.item, activities } });
                      }}
                      placeholder="ID"
                      className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                    <input
                      value={act.en}
                      onChange={(e) => {
                        const activities = [...editing.item.activities];
                        activities[idx] = { ...activities[idx], en: e.target.value };
                        setEditing({ ...editing, item: { ...editing.item, activities } });
                      }}
                      placeholder="EN"
                      className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          item: {
                            ...editing.item,
                            activities: editing.item.activities.filter((_, i) => i !== idx),
                          },
                        })
                      }
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                      aria-label={`Hapus aktivitas ${idx + 1}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </details>

            <ImagePickerField
              lang={lang}
              label={lang === 'id' ? 'Foto Utama Destinasi' : 'Destination Cover Photo'}
              value={editing.item.imageUrl}
              maxDimension={1000}
              previewClass="w-36 h-24"
              onChange={(imageUrl) =>
                setEditing({ ...editing, item: { ...editing.item, imageUrl } })
              }
            />

            <GalleryUploaderField
              lang={lang}
              label={lang === 'id' ? 'Galeri Foto Destinasi' : 'Destination Photo Gallery'}
              images={editing.item.gallery ?? []}
              maxDimension={1000}
              onChange={(gallery) =>
                setEditing({ ...editing, item: { ...editing.item, gallery } })
              }
              onSetCover={(url) =>
                setEditing({ ...editing, item: { ...editing.item, imageUrl: url } })
              }
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="h-9 px-4 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer"
              >
                {lang === 'id' ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 h-9 px-5 rounded-xl bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-bold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{lang === 'id' ? 'Simpan / Update Destinasi' : 'Save / Update Destination'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ---------------- PACKAGES MANAGER ---------------- */
export function PackagesManagerPanel({
  lang,
  packages,
  destinations,
  operators,
  categories,
  usdExchangeRate = DEFAULT_USD_RATE,
  onSavePackage,
  onDeletePackage,
}: {
  lang: Language;
  packages: TourPackage[];
  destinations: Destination[];
  operators: Operator[];
  categories: TripCategory[];
  usdExchangeRate?: number;
  onSavePackage: (pkg: TourPackage, isNew: boolean) => void;
  onDeletePackage: (id: number) => void;
}) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TripType>('all');
  const [editing, setEditing] = useState<{ item: TourPackage; isNew: boolean } | null>(null);

  const tripTypeCategories = categories.filter((c) => c.group === 'trip_type');

  const filtered = packages.filter((p) => {
    const matchesType = typeFilter === 'all' || p.tripType === typeFilter;
    const matchesQuery =
      p.title.id.toLowerCase().includes(query.toLowerCase()) ||
      p.title.en.toLowerCase().includes(query.toLowerCase());
    return matchesType && matchesQuery;
  });

  const openNew = () => {
    const dest = destinations[0];
    const nextId = Math.max(0, ...packages.map((p) => p.id)) + 1;
    setEditing({
      isNew: true,
      item: {
        id: nextId,
        slug: '',
        destinationId: dest?.id ?? 1,
        operatorId: operators[0]?.id ?? 1,
        tripType: tripTypeCategories[0]?.slug ?? 'group_tours',
        title: { id: '', en: '' },
        summary: { id: '', en: '' },
        durationDays: 3,
        durationNights: 2,
        pricePerPax: 3500000,
        serviceFeePerPax: 50000,
        discountPerPax: 0,
        minGuests: 1,
        maxGuests: 12,
        meetingPoint: { id: 'Bandara lokal destinasi', en: 'Local airport' },
        cancellationPolicy: { id: 'Refund 100% H-14.', en: '100% refund 14+ days prior.' },
        itinerary: [
          {
            day: 1,
            title: { id: 'Kedatangan & Eksplorasi', en: 'Arrival & Exploration' },
            description: { id: 'Penjemputan dan orientasi destinasi.', en: 'Pickup and orientation.' },
          },
        ],
        inclusions: [{ id: 'Transportasi & pemandu lokal', en: 'Transport & local guide' }],
        exclusions: [{ id: 'Tiket pesawat', en: 'Airfare' }],
        imageUrl: dest?.imageUrl ?? null,
        imageFallbackTheme: dest?.imageFallbackTheme ?? 'ocean',
        gallery: [],
        featured: false,
        published: true,
        schedules: [
          {
            id: Date.now(),
            packageId: nextId,
            departureDate: '2027-03-15',
            returnDate: '2027-03-17',
            quotaTotal: 12,
            quotaBooked: 0,
            status: 'open',
          },
        ],
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/85 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === 'id' ? 'Cari paket trip...' : 'Search trip packages...'}
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0B2D48]"
          >
            <option value="all">{lang === 'id' ? 'Semua Kategori' : 'All Categories'}</option>
            {tripTypeCategories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name[lang]}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-bold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Tambah Paket' : 'Add Package'}</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/85 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
            <tr>
              <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Paket Trip' : 'Trip Package'}</th>
              <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Kategori' : 'Category'}</th>
              <th className="py-3 px-4 font-bold text-right">{lang === 'id' ? 'Harga/Pax' : 'Price/Pax'}</th>
              <th className="py-3 px-4 font-bold text-center">{lang === 'id' ? 'Galeri' : 'Gallery'}</th>
              <th className="py-3 px-4 font-bold text-center">{lang === 'id' ? 'Tayang' : 'Live'}</th>
              <th className="py-3 px-4 font-bold text-right">{lang === 'id' ? 'Aksi' : 'Action'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-slate-400">
                  {lang === 'id' ? 'Belum ada paket trip.' : 'No trip packages.'}
                </td>
              </tr>
            ) : (
              filtered.map((pkg) => {
                const dest = destinations.find((d) => d.id === pkg.destinationId);
                return (
                  <tr key={pkg.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-11 h-9 rounded-lg overflow-hidden shrink-0 border border-slate-200">
                          <ResilientImage
                            src={pkg.imageUrl}
                            alt={pkg.title[lang]}
                            fallbackTheme={pkg.imageFallbackTheme}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-[#0B2D48] truncate max-w-[260px]">
                            {pkg.title[lang]}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {dest?.name ?? '-'} · {pkg.durationDays}H{pkg.durationNights}M
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {getCategoryLabel(categories, pkg.tripType, lang)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-[#0066CC] tabular-nums whitespace-nowrap">
                      {(() => {
                        const dual = formatDualPrice(
                          pkg.pricePerPax - pkg.discountPerPax,
                          lang,
                          usdExchangeRate,
                          pkg.priceUsdOverride
                        );
                        return (
                          <div className="leading-tight">
                            <span className="block">{dual.idr}</span>
                            <span className="block text-[10.5px] font-semibold text-slate-500">
                              {dual.usd} USD
                            </span>
                          </div>
                        );
                      })()}
                    </td>
                    <td className="py-3 px-4 text-center tabular-nums text-slate-600 whitespace-nowrap">
                      {Array.isArray(pkg.gallery) ? `${pkg.gallery.length} foto` : 'Default'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => onSavePackage({ ...pkg, published: !pkg.published }, false)}
                        className={`p-1.5 rounded-lg cursor-pointer ${
                          pkg.published ? 'text-emerald-600 bg-emerald-50' : 'text-slate-400 bg-slate-100'
                        }`}
                        aria-label={`Toggle tayang ${pkg.title[lang]}`}
                      >
                        {pkg.published ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              item: {
                                ...structuredClone(pkg),
                                gallery: Array.isArray(pkg.gallery) ? [...pkg.gallery] : [],
                              },
                              isNew: false,
                            })
                          }
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#0066CC] hover:bg-sky-50 cursor-pointer"
                          aria-label={`Edit ${pkg.title[lang]}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePackage(pkg.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          aria-label={`Hapus ${pkg.title[lang]}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#0B2D48]/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editing.item.title.id.trim()) return;
              onSavePackage(
                {
                  ...editing.item,
                  slug: editing.item.slug || `${sanitizeSlug(editing.item.title.id)}-${editing.item.id}`,
                  title: {
                    id: editing.item.title.id.trim(),
                    en: editing.item.title.en.trim() || editing.item.title.id.trim(),
                  },
                  summary: {
                    id: editing.item.summary.id.trim() || editing.item.title.id.trim(),
                    en: editing.item.summary.en.trim() || editing.item.summary.id.trim(),
                  },
                  gallery: editing.item.gallery ?? [],
                },
                editing.isNew
              );
              setEditing(null);
            }}
            className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h2 className="text-base font-extrabold text-[#0B2D48]">
                {editing.isNew
                  ? lang === 'id'
                    ? 'Tambah Paket Trip'
                    : 'Add Trip Package'
                  : lang === 'id'
                  ? `Edit Paket: ${editing.item.title.id}`
                  : `Edit Package: ${editing.item.title.en}`}
              </h2>
              <button type="button" onClick={() => setEditing(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Judul Paket (ID)</span>
                <input
                  required
                  value={editing.item.title.id}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, title: { ...editing.item.title, id: e.target.value } },
                    })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Judul Paket (EN)</span>
                <input
                  value={editing.item.title.en}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, title: { ...editing.item.title, en: e.target.value } },
                    })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Destinasi</span>
                <select
                  value={editing.item.destinationId}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, destinationId: Number(e.target.value) },
                    })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
                >
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Kategori / Tipe Trip</span>
                <select
                  value={editing.item.tripType}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, tripType: e.target.value },
                    })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
                >
                  {tripTypeCategories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name[lang]}
                    </option>
                  ))}
                  {!tripTypeCategories.some((c) => c.slug === editing.item.tripType) && (
                    <option value={editing.item.tripType}>{editing.item.tripType}</option>
                  )}
                </select>
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Operator</span>
                <select
                  value={editing.item.operatorId}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, operatorId: Number(e.target.value) },
                    })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
                >
                  {operators.map((op) => (
                    <option key={op.id} value={op.id}>
                      {op.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="block text-xs font-bold text-slate-700 mb-1">Hari</span>
                  <input
                    type="number"
                    min={1}
                    value={editing.item.durationDays}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        item: { ...editing.item, durationDays: Math.max(1, Number(e.target.value) || 1) },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs font-bold text-slate-700 mb-1">Malam</span>
                  <input
                    type="number"
                    min={0}
                    value={editing.item.durationNights}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        item: { ...editing.item, durationNights: Math.max(0, Number(e.target.value) || 0) },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm tabular-nums"
                  />
                </label>
              </div>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Harga / Pax (IDR)</span>
                <input
                  type="number"
                  min={0}
                  value={editing.item.pricePerPax}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, pricePerPax: Math.max(0, Number(e.target.value) || 0) },
                    })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm tabular-nums"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Diskon / Pax (IDR)</span>
                <input
                  type="number"
                  min={0}
                  value={editing.item.discountPerPax}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, discountPerPax: Math.max(0, Number(e.target.value) || 0) },
                    })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm tabular-nums"
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'id'
                    ? 'Harga USD Khusus / Pax (Opsional — kosongkan untuk konversi otomatis)'
                    : 'Custom USD Price / Pax (Optional — leave blank for auto-convert)'}
                </span>
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    placeholder={String(
                      formatDualPrice(
                        Math.max(0, editing.item.pricePerPax - editing.item.discountPerPax),
                        'en',
                        usdExchangeRate
                      ).usdAmount
                    )}
                    value={editing.item.priceUsdOverride ?? ''}
                    onChange={(e) => {
                      const raw = e.target.value.trim();
                      setEditing({
                        ...editing,
                        item: {
                          ...editing.item,
                          priceUsdOverride: raw ? Math.max(1, Math.round(Number(raw) || 0)) : undefined,
                        },
                      });
                    }}
                    className="w-full sm:w-48 h-9 px-3 rounded-xl border border-slate-200 text-sm tabular-nums"
                  />
                  <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                    {(() => {
                      const preview = formatDualPrice(
                        Math.max(0, editing.item.pricePerPax - editing.item.discountPerPax),
                        lang,
                        usdExchangeRate,
                        editing.item.priceUsdOverride
                      );
                      return `${lang === 'id' ? 'Tampil:' : 'Preview:'} ${preview.idr} · ${preview.usd} USD (${lang === 'id' ? 'kurs' : 'rate'} Rp ${formatRupiah(usdExchangeRate).replace('Rp ', '')}/$1)`;
                    })()}
                  </span>
                </div>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Ringkasan (ID)</span>
                <textarea
                  rows={2}
                  value={editing.item.summary.id}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, summary: { ...editing.item.summary, id: e.target.value } },
                    })
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-sm resize-none"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Ringkasan (EN)</span>
                <textarea
                  rows={2}
                  value={editing.item.summary.en}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, summary: { ...editing.item.summary, en: e.target.value } },
                    })
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-sm resize-none"
                />
              </label>
            </div>

            {/* Cover Photo */}
            <ImagePickerField
              lang={lang}
              label={lang === 'id' ? 'Foto Utama Paket Trip' : 'Package Cover Photo'}
              value={editing.item.imageUrl}
              maxDimension={1100}
              previewClass="w-40 h-28"
              onChange={(imageUrl) => setEditing({ ...editing, item: { ...editing.item, imageUrl } })}
            />

            {/* Package Gallery Uploader */}
            <GalleryUploaderField
              lang={lang}
              label={lang === 'id' ? 'Galeri Foto Paket Trip' : 'Package Photo Gallery'}
              images={editing.item.gallery ?? []}
              maxDimension={1000}
              onChange={(gallery) => setEditing({ ...editing, item: { ...editing.item, gallery } })}
              onSetCover={(url) => setEditing({ ...editing, item: { ...editing.item, imageUrl: url } })}
            />

            {/* Detailed Package Configuration */}
            <details open className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 space-y-3">
              <summary className="text-xs font-extrabold text-[#0B2D48] cursor-pointer select-none">
                {lang === 'id'
                  ? 'Detail Lengkap Paket (Meeting Point, Kebijakan, Termasuk/Tidak, Itinerary, Jadwal)'
                  : 'Advanced Package Details (Meeting Point, Policy, Inclusions, Itinerary, Schedules)'}
              </summary>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <label className="block">
                  <span className="block text-[11px] font-bold text-slate-700 mb-1">
                    {lang === 'id' ? 'Biaya Layanan / Pax' : 'Service Fee / Pax'}
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={editing.item.serviceFeePerPax}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        item: { ...editing.item, serviceFeePerPax: Math.max(0, Number(e.target.value) || 0) },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-bold text-slate-700 mb-1">Min. Peserta</span>
                  <input
                    type="number"
                    min={1}
                    value={editing.item.minGuests}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        item: { ...editing.item, minGuests: Math.max(1, Number(e.target.value) || 1) },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-bold text-slate-700 mb-1">Max. Peserta</span>
                  <input
                    type="number"
                    min={1}
                    value={editing.item.maxGuests}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        item: { ...editing.item, maxGuests: Math.max(1, Number(e.target.value) || 1) },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs tabular-nums"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-[11px] font-bold text-slate-700 mb-1">Meeting Point (ID)</span>
                  <input
                    value={editing.item.meetingPoint.id}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        item: { ...editing.item, meetingPoint: { ...editing.item.meetingPoint, id: e.target.value } },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-bold text-slate-700 mb-1">Meeting Point (EN)</span>
                  <input
                    value={editing.item.meetingPoint.en}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        item: { ...editing.item, meetingPoint: { ...editing.item.meetingPoint, en: e.target.value } },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-bold text-slate-700 mb-1">
                    {lang === 'id' ? 'Kebijakan Pembatalan (ID)' : 'Cancellation Policy (ID)'}
                  </span>
                  <textarea
                    rows={2}
                    value={editing.item.cancellationPolicy.id}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        item: {
                          ...editing.item,
                          cancellationPolicy: { ...editing.item.cancellationPolicy, id: e.target.value },
                        },
                      })
                    }
                    className="w-full p-2 rounded-xl border border-slate-200 bg-white text-xs resize-none"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-bold text-slate-700 mb-1">
                    {lang === 'id' ? 'Kebijakan Pembatalan (EN)' : 'Cancellation Policy (EN)'}
                  </span>
                  <textarea
                    rows={2}
                    value={editing.item.cancellationPolicy.en}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        item: {
                          ...editing.item,
                          cancellationPolicy: { ...editing.item.cancellationPolicy, en: e.target.value },
                        },
                      })
                    }
                    className="w-full p-2 rounded-xl border border-slate-200 bg-white text-xs resize-none"
                  />
                </label>
              </div>

              {/* Inclusions */}
              <div className="space-y-1.5 pt-2 border-t border-slate-200/80">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-emerald-700">
                    {lang === 'id' ? 'Sudah Termasuk (Inclusions)' : 'Inclusions'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        item: {
                          ...editing.item,
                          inclusions: [...editing.item.inclusions, { id: '', en: '' }],
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    {lang === 'id' ? 'Tambah' : 'Add'}
                  </button>
                </div>
                {editing.item.inclusions.map((inc, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      value={inc.id}
                      onChange={(e) => {
                        const inclusions = [...editing.item.inclusions];
                        inclusions[idx] = { ...inclusions[idx], id: e.target.value };
                        setEditing({ ...editing, item: { ...editing.item, inclusions } });
                      }}
                      placeholder="ID"
                      className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                    <input
                      value={inc.en}
                      onChange={(e) => {
                        const inclusions = [...editing.item.inclusions];
                        inclusions[idx] = { ...inclusions[idx], en: e.target.value };
                        setEditing({ ...editing, item: { ...editing.item, inclusions } });
                      }}
                      placeholder="EN"
                      className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          item: {
                            ...editing.item,
                            inclusions: editing.item.inclusions.filter((_, i) => i !== idx),
                          },
                        })
                      }
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                      aria-label={`Hapus fasilitas ${idx + 1}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Exclusions */}
              <div className="space-y-1.5 pt-2 border-t border-slate-200/80">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-rose-700">
                    {lang === 'id' ? 'Tidak Termasuk (Exclusions)' : 'Exclusions'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        item: {
                          ...editing.item,
                          exclusions: [...editing.item.exclusions, { id: '', en: '' }],
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    {lang === 'id' ? 'Tambah' : 'Add'}
                  </button>
                </div>
                {editing.item.exclusions.map((exc, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      value={exc.id}
                      onChange={(e) => {
                        const exclusions = [...editing.item.exclusions];
                        exclusions[idx] = { ...exclusions[idx], id: e.target.value };
                        setEditing({ ...editing, item: { ...editing.item, exclusions } });
                      }}
                      placeholder="ID"
                      className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                    <input
                      value={exc.en}
                      onChange={(e) => {
                        const exclusions = [...editing.item.exclusions];
                        exclusions[idx] = { ...exclusions[idx], en: e.target.value };
                        setEditing({ ...editing, item: { ...editing.item, exclusions } });
                      }}
                      placeholder="EN"
                      className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          item: {
                            ...editing.item,
                            exclusions: editing.item.exclusions.filter((_, i) => i !== idx),
                          },
                        })
                      }
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                      aria-label={`Hapus pengecualian ${idx + 1}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Itinerary Days */}
              <div className="space-y-2 pt-2 border-t border-slate-200/80">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#0B2D48]">
                    {lang === 'id' ? 'Itinerary Harian' : 'Daily Itinerary'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        item: {
                          ...editing.item,
                          itinerary: [
                            ...editing.item.itinerary,
                            {
                              day: editing.item.itinerary.length + 1,
                              title: { id: '', en: '' },
                              description: { id: '', en: '' },
                            },
                          ],
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0066CC] text-white text-[11px] font-bold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    {lang === 'id' ? 'Tambah Hari' : 'Add Day'}
                  </button>
                </div>
                {editing.item.itinerary.map((day, idx) => (
                  <div key={idx} className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold text-[#0066CC]">
                        {lang === 'id' ? `Hari ${day.day}` : `Day ${day.day}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const itinerary = editing.item.itinerary
                            .filter((_, i) => i !== idx)
                            .map((d, i) => ({ ...d, day: i + 1 }));
                          setEditing({ ...editing, item: { ...editing.item, itinerary } });
                        }}
                        className="p-1 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                        aria-label={`Hapus hari ${day.day}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        value={day.title.id}
                        onChange={(e) => {
                          const itinerary = [...editing.item.itinerary];
                          itinerary[idx] = { ...itinerary[idx], title: { ...itinerary[idx].title, id: e.target.value } };
                          setEditing({ ...editing, item: { ...editing.item, itinerary } });
                        }}
                        placeholder="Judul Hari (ID)"
                        className="h-8 px-2.5 rounded-lg border border-slate-200 text-xs"
                      />
                      <input
                        value={day.title.en}
                        onChange={(e) => {
                          const itinerary = [...editing.item.itinerary];
                          itinerary[idx] = { ...itinerary[idx], title: { ...itinerary[idx].title, en: e.target.value } };
                          setEditing({ ...editing, item: { ...editing.item, itinerary } });
                        }}
                        placeholder="Day Title (EN)"
                        className="h-8 px-2.5 rounded-lg border border-slate-200 text-xs"
                      />
                      <textarea
                        rows={2}
                        value={day.description.id}
                        onChange={(e) => {
                          const itinerary = [...editing.item.itinerary];
                          itinerary[idx] = {
                            ...itinerary[idx],
                            description: { ...itinerary[idx].description, id: e.target.value },
                          };
                          setEditing({ ...editing, item: { ...editing.item, itinerary } });
                        }}
                        placeholder="Kegiatan (ID)"
                        className="p-2 rounded-lg border border-slate-200 text-xs resize-none"
                      />
                      <textarea
                        rows={2}
                        value={day.description.en}
                        onChange={(e) => {
                          const itinerary = [...editing.item.itinerary];
                          itinerary[idx] = {
                            ...itinerary[idx],
                            description: { ...itinerary[idx].description, en: e.target.value },
                          };
                          setEditing({ ...editing, item: { ...editing.item, itinerary } });
                        }}
                        placeholder="Activities (EN)"
                        className="p-2 rounded-lg border border-slate-200 text-xs resize-none"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Schedules */}
              <div className="space-y-2 pt-2 border-t border-slate-200/80">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#0B2D48]">
                    {lang === 'id' ? 'Jadwal Keberangkatan & Kuota' : 'Departure Schedules & Quota'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        item: {
                          ...editing.item,
                          schedules: [
                            ...editing.item.schedules,
                            {
                              id: Date.now() + editing.item.schedules.length,
                              packageId: editing.item.id,
                              departureDate: '2027-04-10',
                              returnDate: '2027-04-12',
                              quotaTotal: editing.item.maxGuests || 12,
                              quotaBooked: 0,
                              status: 'open',
                            },
                          ],
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0066CC] text-white text-[11px] font-bold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    {lang === 'id' ? 'Tambah Jadwal' : 'Add Schedule'}
                  </button>
                </div>
                {editing.item.schedules.map((sch, idx) => (
                  <div
                    key={sch.id}
                    className="grid grid-cols-2 sm:grid-cols-[1fr_1fr_76px_110px_110px_auto] gap-2 items-end bg-white border border-slate-200 rounded-lg p-2"
                  >
                    <label className="block">
                      <span className="block text-[10px] font-bold text-slate-500">Berangkat</span>
                      <input
                        type="date"
                        value={sch.departureDate}
                        onChange={(e) => {
                          const schedules = [...editing.item.schedules];
                          schedules[idx] = { ...schedules[idx], departureDate: e.target.value };
                          setEditing({ ...editing, item: { ...editing.item, schedules } });
                        }}
                        className="w-full h-8 px-1.5 rounded-lg border border-slate-200 text-[11px]"
                      />
                    </label>
                    <label className="block">
                      <span className="block text-[10px] font-bold text-slate-500">Pulang</span>
                      <input
                        type="date"
                        value={sch.returnDate}
                        onChange={(e) => {
                          const schedules = [...editing.item.schedules];
                          schedules[idx] = { ...schedules[idx], returnDate: e.target.value };
                          setEditing({ ...editing, item: { ...editing.item, schedules } });
                        }}
                        className="w-full h-8 px-1.5 rounded-lg border border-slate-200 text-[11px]"
                      />
                    </label>
                    <label className="block">
                      <span className="block text-[10px] font-bold text-slate-500">Kuota</span>
                      <input
                        type="number"
                        min={1}
                        value={sch.quotaTotal}
                        onChange={(e) => {
                          const schedules = [...editing.item.schedules];
                          schedules[idx] = {
                            ...schedules[idx],
                            quotaTotal: Math.max(1, Number(e.target.value) || 1),
                          };
                          setEditing({ ...editing, item: { ...editing.item, schedules } });
                        }}
                        className="w-full h-8 px-2 rounded-lg border border-slate-200 text-[11px] tabular-nums"
                      />
                    </label>
                    <label className="block">
                      <span className="block text-[10px] font-bold text-slate-500">Harga Khusus</span>
                      <input
                        type="number"
                        min={0}
                        placeholder="Default"
                        value={sch.priceOverride ?? ''}
                        onChange={(e) => {
                          const schedules = [...editing.item.schedules];
                          const val = e.target.value.trim();
                          schedules[idx] = {
                            ...schedules[idx],
                            priceOverride: val ? Math.max(0, Number(val) || 0) : undefined,
                          };
                          setEditing({ ...editing, item: { ...editing.item, schedules } });
                        }}
                        className="w-full h-8 px-2 rounded-lg border border-slate-200 text-[11px] tabular-nums"
                      />
                    </label>
                    <label className="block">
                      <span className="block text-[10px] font-bold text-slate-500">Status</span>
                      <select
                        value={sch.status}
                        onChange={(e) => {
                          const schedules = [...editing.item.schedules];
                          schedules[idx] = {
                            ...schedules[idx],
                            status: e.target.value as TourPackage['schedules'][number]['status'],
                          };
                          setEditing({ ...editing, item: { ...editing.item, schedules } });
                        }}
                        className="w-full h-8 px-1.5 rounded-lg border border-slate-200 text-[11px]"
                      >
                        <option value="open">Open</option>
                        <option value="almost_full">Almost Full</option>
                        <option value="full">Full</option>
                        <option value="closed">Closed</option>
                      </select>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          item: {
                            ...editing.item,
                            schedules: editing.item.schedules.filter((_, i) => i !== idx),
                          },
                        })
                      }
                      className="h-8 w-8 flex items-center justify-center rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                      aria-label={`Hapus jadwal ${sch.departureDate}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </details>

            <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-700">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.item.published}
                  onChange={(e) =>
                    setEditing({ ...editing, item: { ...editing.item, published: e.target.checked } })
                  }
                />
                <span>{lang === 'id' ? 'Tayangkan di website' : 'Published on website'}</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.item.featured}
                  onChange={(e) =>
                    setEditing({ ...editing, item: { ...editing.item, featured: e.target.checked } })
                  }
                />
                <span>{lang === 'id' ? 'Tampilkan di Beranda (Unggulan)' : 'Feature on homepage'}</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              {!editing.isNew ? (
                <button
                  type="button"
                  onClick={() => {
                    onDeletePackage(editing.item.id);
                    setEditing(null);
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{lang === 'id' ? 'Hapus Paket' : 'Delete Package'}</span>
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="h-9 px-4 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer"
                >
                  {lang === 'id' ? 'Batal' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 h-9 px-5 rounded-xl bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-bold cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{lang === 'id' ? 'Simpan / Update Paket' : 'Save / Update Package'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ---------------- ARTICLES & FAQ MANAGER ---------------- */
export function ContentManagerPanel({
  lang,
  articles,
  faqs,
  onSaveArticle,
  onDeleteArticle,
  onSaveFaq,
  onDeleteFaq,
}: {
  lang: Language;
  articles: Article[];
  faqs: FaqItem[];
  onSaveArticle: (article: Article, isNew: boolean) => void;
  onDeleteArticle: (id: number) => void;
  onSaveFaq: (faq: FaqItem, isNew: boolean) => void;
  onDeleteFaq: (id: number) => void;
}) {
  const [subTab, setSubTab] = useState<'articles' | 'faqs'>('articles');
  const [editArticle, setEditArticle] = useState<{ item: Article; isNew: boolean } | null>(null);
  const [editFaq, setEditFaq] = useState<{ item: FaqItem; isNew: boolean } | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 bg-white rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => setSubTab('articles')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              subTab === 'articles' ? 'bg-[#0066CC] text-white' : 'text-slate-600'
            }`}
          >
            {lang === 'id' ? `Artikel & Tips (${articles.length})` : `Articles (${articles.length})`}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('faqs')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              subTab === 'faqs' ? 'bg-[#0066CC] text-white' : 'text-slate-600'
            }`}
          >
            FAQ ({faqs.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            if (subTab === 'articles') {
              setEditArticle({
                isNew: true,
                item: {
                  id: Math.max(0, ...articles.map((a) => a.id)) + 1,
                  slug: '',
                  title: { id: '', en: '' },
                  excerpt: { id: '', en: '' },
                  content: { id: '', en: '' },
                  category: { id: 'Tips Perjalanan', en: 'Travel Tips' },
                  author: 'Tim Redaksi',
                  publishedAt: new Date().toISOString().slice(0, 10),
                  readTimeMin: 4,
                  imageUrl: null,
                  imageFallbackTheme: 'ocean',
                },
              });
            } else {
              setEditFaq({
                isNew: true,
                item: {
                  id: Math.max(0, ...faqs.map((f) => f.id)) + 1,
                  category: { id: 'Umum', en: 'General' },
                  question: { id: '', en: '' },
                  answer: { id: '', en: '' },
                },
              });
            }
          }}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#0066CC] text-white text-xs font-bold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>
            {subTab === 'articles'
              ? lang === 'id'
                ? 'Tambah Artikel'
                : 'Add Article'
              : lang === 'id'
              ? 'Tambah FAQ'
              : 'Add FAQ'}
          </span>
        </button>
      </div>

      {subTab === 'articles' ? (
        <div className="bg-white rounded-2xl border border-slate-200/85 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Judul' : 'Title'}</th>
                <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Kategori' : 'Category'}</th>
                <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Tanggal' : 'Date'}</th>
                <th className="py-3 px-4 font-bold text-right">{lang === 'id' ? 'Aksi' : 'Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {articles.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-bold text-[#0B2D48]">{a.title[lang]}</td>
                  <td className="py-3 px-4 text-slate-600">{a.category[lang]}</td>
                  <td className="py-3 px-4 tabular-nums text-slate-500 whitespace-nowrap">
                    {a.publishedAt}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setEditArticle({ item: structuredClone(a), isNew: false })}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#0066CC] hover:bg-sky-50 cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteArticle(a.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-2.5">
          {faqs.map((f) => (
            <div
              key={f.id}
              className="bg-white rounded-2xl border border-slate-200/85 p-4 flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-[#0066CC]">{f.category[lang]}</p>
                <p className="text-sm font-bold text-[#0B2D48] mt-0.5">{f.question[lang]}</p>
                <p className="text-xs text-slate-600 mt-1 line-clamp-2">{f.answer[lang]}</p>
              </div>
              <div className="flex gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditFaq({ item: structuredClone(f), isNew: false })}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-[#0066CC] hover:bg-sky-50 cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteFaq(f.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Article Modal */}
      {editArticle && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#0B2D48]/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editArticle.item.title.id.trim()) return;
              onSaveArticle(
                {
                  ...editArticle.item,
                  slug: editArticle.item.slug || sanitizeSlug(editArticle.item.title.id),
                  title: {
                    id: editArticle.item.title.id.trim(),
                    en: editArticle.item.title.en.trim() || editArticle.item.title.id.trim(),
                  },
                  excerpt: {
                    id: editArticle.item.excerpt.id.trim() || editArticle.item.title.id.trim(),
                    en: editArticle.item.excerpt.en.trim() || editArticle.item.excerpt.id.trim(),
                  },
                  content: {
                    id: editArticle.item.content.id.trim() || editArticle.item.excerpt.id.trim(),
                    en: editArticle.item.content.en.trim() || editArticle.item.content.id.trim(),
                  },
                },
                editArticle.isNew
              );
              setEditArticle(null);
            }}
            className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-3.5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#0B2D48]">
                {editArticle.isNew ? 'Tambah Artikel' : 'Edit Artikel'}
              </h2>
              <button type="button" onClick={() => setEditArticle(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                placeholder="Judul artikel (ID)"
                value={editArticle.item.title.id}
                onChange={(e) =>
                  setEditArticle({
                    ...editArticle,
                    item: { ...editArticle.item, title: { ...editArticle.item.title, id: e.target.value } },
                  })
                }
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
              />
              <input
                placeholder="Article title (EN)"
                value={editArticle.item.title.en}
                onChange={(e) =>
                  setEditArticle({
                    ...editArticle,
                    item: { ...editArticle.item, title: { ...editArticle.item.title, en: e.target.value } },
                  })
                }
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
              />
              <input
                placeholder="Kategori (ID)"
                value={editArticle.item.category.id}
                onChange={(e) =>
                  setEditArticle({
                    ...editArticle,
                    item: {
                      ...editArticle.item,
                      category: { id: e.target.value, en: e.target.value },
                    },
                  })
                }
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
              />
              <input
                placeholder="Penulis"
                value={editArticle.item.author}
                onChange={(e) =>
                  setEditArticle({
                    ...editArticle,
                    item: { ...editArticle.item, author: e.target.value },
                  })
                }
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Ringkasan singkat (ID)"
              value={editArticle.item.excerpt.id}
              onChange={(e) =>
                setEditArticle({
                  ...editArticle,
                  item: { ...editArticle.item, excerpt: { ...editArticle.item.excerpt, id: e.target.value } },
                })
              }
              className="w-full p-2.5 rounded-xl border border-slate-200 text-sm resize-none"
            />
            <textarea
              rows={4}
              placeholder="Isi artikel lengkap (ID)"
              value={editArticle.item.content.id}
              onChange={(e) =>
                setEditArticle({
                  ...editArticle,
                  item: { ...editArticle.item, content: { ...editArticle.item.content, id: e.target.value } },
                })
              }
              className="w-full p-2.5 rounded-xl border border-slate-200 text-sm resize-none"
            />
            <textarea
              rows={3}
              placeholder="Full article content (EN, opsional)"
              value={editArticle.item.content.en}
              onChange={(e) =>
                setEditArticle({
                  ...editArticle,
                  item: { ...editArticle.item, content: { ...editArticle.item.content, en: e.target.value } },
                })
              }
              className="w-full p-2.5 rounded-xl border border-slate-200 text-sm resize-none"
            />
            <ImagePickerField
              lang={lang}
              label="Foto Artikel"
              value={editArticle.item.imageUrl}
              maxDimension={900}
              previewClass="w-32 h-20"
              onChange={(imageUrl) =>
                setEditArticle({ ...editArticle, item: { ...editArticle.item, imageUrl } })
              }
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditArticle(null)} className="h-9 px-4 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer">
                Batal
              </button>
              <button type="submit" className="inline-flex items-center gap-1.5 h-9 px-5 rounded-xl bg-[#0066CC] text-white text-xs font-bold cursor-pointer">
                <Save className="w-3.5 h-3.5" />
                <span>Simpan / Update Artikel</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* FAQ Modal */}
      {editFaq && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#0B2D48]/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editFaq.item.question.id.trim()) return;
              onSaveFaq(
                {
                  ...editFaq.item,
                  question: {
                    id: editFaq.item.question.id.trim(),
                    en: editFaq.item.question.en.trim() || editFaq.item.question.id.trim(),
                  },
                  answer: {
                    id: editFaq.item.answer.id.trim(),
                    en: editFaq.item.answer.en.trim() || editFaq.item.answer.id.trim(),
                  },
                },
                editFaq.isNew
              );
              setEditFaq(null);
            }}
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-3.5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#0B2D48]">
                {editFaq.isNew ? 'Tambah FAQ' : 'Edit FAQ'}
              </h2>
              <button type="button" onClick={() => setEditFaq(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              placeholder="Kategori"
              value={editFaq.item.category.id}
              onChange={(e) =>
                setEditFaq({
                  ...editFaq,
                  item: { ...editFaq.item, category: { id: e.target.value, en: e.target.value } },
                })
              }
              className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
            />
            <input
              required
              placeholder="Pertanyaan (ID)"
              value={editFaq.item.question.id}
              onChange={(e) =>
                setEditFaq({
                  ...editFaq,
                  item: { ...editFaq.item, question: { ...editFaq.item.question, id: e.target.value } },
                })
              }
              className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
            />
            <input
              placeholder="Question (EN, opsional)"
              value={editFaq.item.question.en}
              onChange={(e) =>
                setEditFaq({
                  ...editFaq,
                  item: { ...editFaq.item, question: { ...editFaq.item.question, en: e.target.value } },
                })
              }
              className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
            />
            <textarea
              required
              rows={3}
              placeholder="Jawaban (ID)"
              value={editFaq.item.answer.id}
              onChange={(e) =>
                setEditFaq({
                  ...editFaq,
                  item: { ...editFaq.item, answer: { ...editFaq.item.answer, id: e.target.value } },
                })
              }
              className="w-full p-2.5 rounded-xl border border-slate-200 text-sm resize-none"
            />
            <textarea
              rows={2}
              placeholder="Answer (EN, opsional)"
              value={editFaq.item.answer.en}
              onChange={(e) =>
                setEditFaq({
                  ...editFaq,
                  item: { ...editFaq.item, answer: { ...editFaq.item.answer, en: e.target.value } },
                })
              }
              className="w-full p-2.5 rounded-xl border border-slate-200 text-sm resize-none"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditFaq(null)} className="h-9 px-4 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer">
                Batal
              </button>
              <button type="submit" className="inline-flex items-center gap-1.5 h-9 px-5 rounded-xl bg-[#0066CC] text-white text-xs font-bold cursor-pointer">
                <Save className="w-3.5 h-3.5" />
                <span>Simpan / Update FAQ</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ---------------- OPERATORS CMS PANEL ---------------- */
export function OperatorsCmsPanel({
  lang,
  operators,
  onSaveOperator,
  onDeleteOperator,
}: {
  lang: Language;
  operators: Operator[];
  onSaveOperator: (op: Operator, isNew: boolean) => void;
  onDeleteOperator: (id: number) => void;
}) {
  const [editing, setEditing] = useState<{ item: Operator; isNew: boolean; regionsText: string } | null>(null);

  const openNew = () => {
    setEditing({
      isNew: true,
      regionsText: 'Raja Ampat, Sorong',
      item: {
        id: Math.max(0, ...operators.map((o) => o.id)) + 1,
        name: '',
        slug: '',
        contactName: '',
        email: '',
        phone: '+62 812-',
        regions: ['Raja Ampat'],
        description: { id: '', en: '' },
        verified: true,
        status: 'approved',
        activePackageCount: 0,
        rating: 4.8,
        tripsCompleted: 0,
        commissionRatePercent: 5,
        createdAt: new Date().toISOString(),
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-bold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Tambah Operator' : 'Add Operator'}</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/85 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
            <tr>
              <th className="py-3 px-4 font-bold">Operator</th>
              <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Kontak' : 'Contact'}</th>
              <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Wilayah' : 'Regions'}</th>
              <th className="py-3 px-4 font-bold text-right">Komisi %</th>
              <th className="py-3 px-4 font-bold">Status</th>
              <th className="py-3 px-4 font-bold text-right">{lang === 'id' ? 'Aksi' : 'Action'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {operators.map((op) => (
              <tr key={op.id} className="hover:bg-slate-50/70">
                <td className="py-3 px-4 font-bold text-[#0B2D48]">{op.name}</td>
                <td className="py-3 px-4 text-slate-600">
                  {op.contactName} · {op.phone}
                </td>
                <td className="py-3 px-4 text-slate-600">{op.regions.join(', ')}</td>
                <td className="py-3 px-4 text-right tabular-nums">{op.commissionRatePercent}%</td>
                <td className="py-3 px-4 capitalize text-slate-700">{op.status}</td>
                <td className="py-3 px-4">
                  <div className="flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          item: structuredClone(op),
                          isNew: false,
                          regionsText: op.regions.join(', '),
                        })
                      }
                      className="p-1.5 rounded-lg text-slate-500 hover:text-[#0066CC] hover:bg-sky-50 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteOperator(op.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#0B2D48]/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editing.item.name.trim()) return;
              onSaveOperator(
                {
                  ...editing.item,
                  slug: editing.item.slug || sanitizeSlug(editing.item.name),
                  regions: editing.regionsText
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                  verified: editing.item.status === 'approved',
                },
                editing.isNew
              );
              setEditing(null);
            }}
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#0B2D48]">
                {editing.isNew ? 'Tambah Operator' : `Edit Operator: ${editing.item.name}`}
              </h2>
              <button type="button" onClick={() => setEditing(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                placeholder="Nama Operator"
                value={editing.item.name}
                onChange={(e) => setEditing({ ...editing, item: { ...editing.item, name: e.target.value } })}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
              />
              <input
                required
                placeholder="Nama Penanggung Jawab"
                value={editing.item.contactName}
                onChange={(e) => setEditing({ ...editing, item: { ...editing.item, contactName: e.target.value } })}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
              />
              <input
                type="email"
                required
                placeholder="Email"
                value={editing.item.email}
                onChange={(e) => setEditing({ ...editing, item: { ...editing.item, email: e.target.value } })}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
              />
              <input
                placeholder="WhatsApp"
                value={editing.item.phone}
                onChange={(e) => setEditing({ ...editing, item: { ...editing.item, phone: e.target.value } })}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
              />
              <input
                placeholder="Wilayah (pisahkan koma)"
                value={editing.regionsText}
                onChange={(e) => setEditing({ ...editing, regionsText: e.target.value })}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
              />
              <select
                value={editing.item.status}
                onChange={(e) =>
                  setEditing({ ...editing, item: { ...editing.item, status: e.target.value as OperatorStatus } })
                }
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
              >
                <option value="approved">Approved</option>
                <option value="pending">Pending</option>
                <option value="suspended">Suspended</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">Komisi Platform (%)</span>
              <input
                type="number"
                min={0}
                max={50}
                step={0.5}
                value={editing.item.commissionRatePercent}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    item: { ...editing.item, commissionRatePercent: Number(e.target.value) || 0 },
                  })
                }
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm tabular-nums"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="h-9 px-4 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer">
                Batal
              </button>
              <button type="submit" className="inline-flex items-center gap-1.5 h-9 px-5 rounded-xl bg-[#0066CC] text-white text-xs font-bold cursor-pointer">
                <Save className="w-3.5 h-3.5" />
                <span>Simpan / Update Operator</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ---------------- CONTACT INQUIRIES PANEL ---------------- */
export function InquiriesManagerPanel({
  lang,
  submissions,
  onDeleteSubmission,
}: {
  lang: Language;
  submissions: ContactSubmission[];
  onDeleteSubmission: (id: number) => void;
}) {
  return (
    <div className="space-y-3">
      {submissions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/85 p-10 text-center text-sm text-slate-500">
          <Mail className="w-7 h-7 mx-auto mb-2 text-slate-300" />
          {lang === 'id' ? 'Belum ada pesan kontak masuk.' : 'No contact messages yet.'}
        </div>
      ) : (
        submissions.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-2xl border border-slate-200/85 p-4 flex items-start justify-between gap-3"
          >
            <div className="min-w-0 space-y-1 text-xs">
              <p className="font-extrabold text-[#0B2D48] text-sm">{item.subject}</p>
              <p className="text-slate-500">
                {item.name} · {item.email} · {item.phone} ·{' '}
                <span className="tabular-nums">{item.createdAt.slice(0, 16).replace('T', ' ')}</span>
              </p>
              <p className="text-slate-700 pt-1 whitespace-pre-line">{item.message}</p>
            </div>
            <button
              type="button"
              onClick={() => onDeleteSubmission(item.id)}
              className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 shrink-0 cursor-pointer"
              aria-label="Hapus pesan"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))
      )}
    </div>
  );
}
