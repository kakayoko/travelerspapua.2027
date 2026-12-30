import React, { useState } from 'react';
import { Eye, EyeOff, Pencil, Plus, Search, Star, Trash2, X } from 'lucide-react';
import type {
  Article,
  Destination,
  FaqItem,
  Language,
  Operator,
  TourPackage,
  TripType,
} from '../types';
import { PAPUA_PROVINCES } from '../data/seedData';
import { formatRupiah } from '../utils/booking';
import { sanitizeSlug } from '../utils/cms';
import { ImagePickerField } from './SuperAdminCMS';
import { ResilientImage } from './Icons';

/* ---------------- DESTINATIONS MANAGER ---------------- */
export function DestinationsManagerPanel({
  lang,
  destinations,
  onSaveDestination,
  onDeleteDestination,
}: {
  lang: Language;
  destinations: Destination[];
  onSaveDestination: (dest: Destination, isNew: boolean) => void;
  onDeleteDestination: (id: number) => void;
}) {
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<{ item: Destination; isNew: boolean } | null>(null);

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
        category: 'marine',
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
              <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Provinsi' : 'Province'}</th>
              <th className="py-3 px-4 font-bold text-right">{lang === 'id' ? 'Mulai Dari' : 'From'}</th>
              <th className="py-3 px-4 font-bold text-center">{lang === 'id' ? 'Unggulan' : 'Featured'}</th>
              <th className="py-3 px-4 font-bold text-right">{lang === 'id' ? 'Aksi' : 'Action'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((dest) => (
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
                <td className="py-3 px-4 text-slate-600">{dest.provinceName}</td>
                <td className="py-3 px-4 text-right font-bold text-[#0066CC] tabular-nums whitespace-nowrap">
                  {formatRupiah(dest.priceFrom)}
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
                      disabled={destinations.length <= 1}
                      onClick={() => onDeleteDestination(dest.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 cursor-pointer"
                      aria-label={`Hapus ${dest.name}`}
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
            className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#0B2D48]">
                {editing.isNew
                  ? lang === 'id'
                    ? 'Tambah Destinasi'
                    : 'Add Destination'
                  : lang === 'id'
                  ? `Edit ${editing.item.name}`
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
                      item: {
                        ...editing.item,
                        category: e.target.value as Destination['category'],
                      },
                    })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
                >
                  <option value="marine">Bahari / Marine</option>
                  <option value="island">Pulau / Island</option>
                  <option value="highland">Pegunungan / Highland</option>
                  <option value="culture">Budaya / Culture</option>
                  <option value="wildlife">Satwa / Wildlife</option>
                </select>
              </label>
            </div>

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

            <ImagePickerField
              lang={lang}
              label={lang === 'id' ? 'Foto Destinasi' : 'Destination Photo'}
              value={editing.item.imageUrl}
              maxDimension={1000}
              previewClass="w-36 h-24"
              onChange={(imageUrl) =>
                setEditing({ ...editing, item: { ...editing.item, imageUrl } })
              }
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="h-9 px-4 rounded-xl border border-slate-200 text-xs font-bold"
              >
                {lang === 'id' ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="h-9 px-5 rounded-xl bg-[#0066CC] text-white text-xs font-bold cursor-pointer"
              >
                {lang === 'id' ? 'Simpan Destinasi' : 'Save Destination'}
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
  onSavePackage,
  onDeletePackage,
}: {
  lang: Language;
  packages: TourPackage[];
  destinations: Destination[];
  operators: Operator[];
  onSavePackage: (pkg: TourPackage, isNew: boolean) => void;
  onDeletePackage: (id: number) => void;
}) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TripType>('all');
  const [editing, setEditing] = useState<{ item: TourPackage; isNew: boolean } | null>(null);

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
        tripType: 'open_trip',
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
            onChange={(e) => setTypeFilter(e.target.value as 'all' | TripType)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0B2D48]"
          >
            <option value="all">{lang === 'id' ? 'Semua Tipe' : 'All Types'}</option>
            <option value="open_trip">Open Trip</option>
            <option value="private_trip">Private Trip</option>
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
              <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Tipe' : 'Type'}</th>
              <th className="py-3 px-4 font-bold text-right">{lang === 'id' ? 'Harga/Pax' : 'Price/Pax'}</th>
              <th className="py-3 px-4 font-bold text-center">{lang === 'id' ? 'Tayang' : 'Live'}</th>
              <th className="py-3 px-4 font-bold text-right">{lang === 'id' ? 'Aksi' : 'Action'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((pkg) => {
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
                    {pkg.tripType === 'open_trip' ? 'Open Trip' : 'Private Trip'}
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-[#0066CC] tabular-nums whitespace-nowrap">
                    {formatRupiah(pkg.pricePerPax - pkg.discountPerPax)}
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
                        onClick={() => setEditing({ item: structuredClone(pkg), isNew: false })}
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
            })}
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
                },
                editing.isNew
              );
              setEditing(null);
            }}
            className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#0B2D48]">
                {editing.isNew
                  ? lang === 'id'
                    ? 'Tambah Paket Trip'
                    : 'Add Trip Package'
                  : lang === 'id'
                  ? 'Edit Paket Trip'
                  : 'Edit Trip Package'}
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
                <span className="block text-xs font-bold text-slate-700 mb-1">Tipe Trip</span>
                <select
                  value={editing.item.tripType}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, tripType: e.target.value as TripType },
                    })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
                >
                  <option value="open_trip">Open Trip</option>
                  <option value="private_trip">Private Trip</option>
                </select>
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Harga / Pax (IDR)</span>
                <input
                  type="number"
                  value={editing.item.pricePerPax}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, pricePerPax: Number(e.target.value) || 0 },
                    })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm tabular-nums"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Diskon / Pax (IDR)</span>
                <input
                  type="number"
                  value={editing.item.discountPerPax}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      item: { ...editing.item, discountPerPax: Number(e.target.value) || 0 },
                    })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm tabular-nums"
                />
              </label>
            </div>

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

            <ImagePickerField
              lang={lang}
              label={lang === 'id' ? 'Foto Paket' : 'Package Photo'}
              value={editing.item.imageUrl}
              maxDimension={1000}
              previewClass="w-36 h-24"
              onChange={(imageUrl) => setEditing({ ...editing, item: { ...editing.item, imageUrl } })}
            />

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

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="h-9 px-4 rounded-xl border border-slate-200 text-xs font-bold"
              >
                {lang === 'id' ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="h-9 px-5 rounded-xl bg-[#0066CC] text-white text-xs font-bold cursor-pointer"
              >
                {lang === 'id' ? 'Simpan Paket' : 'Save Package'}
              </button>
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
            className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-3.5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#0B2D48]">
                {editArticle.isNew ? 'Tambah Artikel' : 'Edit Artikel'}
              </h2>
              <button type="button" onClick={() => setEditArticle(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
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
            <div className="grid grid-cols-2 gap-3">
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
              <button type="button" onClick={() => setEditArticle(null)} className="h-9 px-4 rounded-xl border border-slate-200 text-xs font-bold">
                Batal
              </button>
              <button type="submit" className="h-9 px-5 rounded-xl bg-[#0066CC] text-white text-xs font-bold cursor-pointer">
                Simpan Artikel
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
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-3.5"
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
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditFaq(null)} className="h-9 px-4 rounded-xl border border-slate-200 text-xs font-bold">
                Batal
              </button>
              <button type="submit" className="h-9 px-5 rounded-xl bg-[#0066CC] text-white text-xs font-bold cursor-pointer">
                Simpan FAQ
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
