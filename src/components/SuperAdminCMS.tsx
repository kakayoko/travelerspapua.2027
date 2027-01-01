import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  Star,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  AboutCardSetting,
  BankAccountSetting,
  Language,
  PlatformSettings,
  User,
  UserRole,
} from '../types';
import { ASSETS, SEED_SETTINGS } from '../data/seedData';
import {
  canDeleteUser,
  moveGalleryItem,
  readAndOptimizeImageFile,
  removeGalleryItem,
  splitBrandName,
  validateBrandImageFile,
} from '../utils/cms';
import { BrandLogoMark, PERMANENT_LOGO_SRC } from './Icons';
import { SemanticStatus } from './DashboardShell';
import { hashPassword } from '../utils/auth';

export function ImagePickerField({
  lang,
  label,
  value,
  maxDimension = 1200,
  previewClass = 'h-24 w-40',
  objectFit = 'object-cover',
  onChange,
  onReset,
  resetLabel,
}: {
  lang: Language;
  label: string;
  value?: string | null;
  maxDimension?: number;
  previewClass?: string;
  objectFit?: 'object-cover' | 'object-contain';
  onChange: (next: string | null) => void;
  onReset?: () => void;
  resetLabel?: string;
}) {
  const [error, setError] = useState('');

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const check = validateBrandImageFile(file);
    if (!check.valid) {
      setError(
        check.error === 'too_large'
          ? lang === 'id'
            ? 'Ukuran file maksimal 3 MB.'
            : 'Max file size is 3 MB.'
          : lang === 'id'
          ? 'Format harus PNG, JPG, WebP, atau SVG.'
          : 'Accepted formats: PNG, JPG, WebP, or SVG.'
      );
      return;
    }
    try {
      const optimized = await readAndOptimizeImageFile(file, maxDimension);
      onChange(optimized);
    } catch {
      setError(lang === 'id' ? 'Gagal membaca file gambar.' : 'Failed to read image file.');
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-700">{label}</span>
        <div className="flex items-center gap-3">
          {value && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>{lang === 'id' ? 'Hapus Foto' : 'Remove Photo'}</span>
            </button>
          )}
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-[#0066CC] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{resetLabel ?? (lang === 'id' ? 'Reset Default' : 'Reset Default')}</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-start">
        <div
          className={`${previewClass} rounded-xl border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0`}
        >
          {value ? (
            <img
              src={value}
              alt={label}
              referrerPolicy="no-referrer"
              className={`w-full h-full ${objectFit}`}
            />
          ) : (
            <span className="text-[11px] text-slate-400 px-2 text-center">
              {lang === 'id' ? 'Kosong' : 'Empty'}
            </span>
          )}
        </div>

        <div className="flex-1 w-full space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#0066CC] border border-sky-200/80 text-xs font-bold cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Upload Gambar' : 'Upload Image'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handleFile}
                className="hidden"
              />
            </label>
            {value && (
              <button
                type="button"
                onClick={() => onChange(null)}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 text-xs font-bold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{lang === 'id' ? 'Hapus' : 'Delete'}</span>
              </button>
            )}
          </div>
          <input
            type="text"
            value={value && value.startsWith('data:') ? '' : value ?? ''}
            onChange={(e) => onChange(e.target.value.trim() || null)}
            placeholder={
              value && value.startsWith('data:')
                ? lang === 'id'
                  ? 'Gambar terupload (atau tempel URL baru)'
                  : 'Uploaded image active (or paste new URL)'
                : lang === 'id'
                ? 'Atau tempel URL gambar (https://...)'
                : 'Or paste image URL (https://...)'
            }
            className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs"
          />
          {error && <p className="text-[11px] font-semibold text-rose-600">{error}</p>}
        </div>
      </div>
    </div>
  );
}

export function GalleryUploaderField({
  lang,
  label,
  images,
  maxDimension = 1000,
  onChange,
  onSetCover,
}: {
  lang: Language;
  label: string;
  images: string[];
  maxDimension?: number;
  onChange: (next: string[]) => void;
  onSetCover?: (url: string) => void;
}) {
  const [urlDraft, setUrlDraft] = useState('');
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  const handleMultiUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (!files.length) return;

    setUploading(true);
    try {
      const added: string[] = [];
      for (const file of files) {
        const check = validateBrandImageFile(file);
        if (!check.valid) {
          setError(
            check.error === 'too_large'
              ? lang === 'id'
                ? `File "${file.name}" melebihi 3 MB.`
                : `"${file.name}" exceeds 3 MB.`
              : lang === 'id'
              ? `Format "${file.name}" tidak didukung (PNG/JPG/WebP/SVG).`
              : `Unsupported format for "${file.name}".`
          );
          continue;
        }
        const optimized = await readAndOptimizeImageFile(file, maxDimension);
        if (optimized) added.push(optimized);
      }
      if (added.length > 0) {
        onChange([...images, ...added]);
      }
    } catch {
      setError(lang === 'id' ? 'Gagal mengunggah gambar galeri.' : 'Failed to upload gallery image.');
    } finally {
      setUploading(false);
    }
  };

  const handleAddUrl = () => {
    setError('');
    const trimmed = urlDraft.trim();
    if (!trimmed) return;
    if (!/^https?:\/\//i.test(trimmed) && !trimmed.startsWith('/')) {
      setError(
        lang === 'id'
          ? 'URL harus diawali https://, http://, atau /'
          : 'URL must start with https://, http://, or /'
      );
      return;
    }
    onChange([...images, trimmed]);
    setUrlDraft('');
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-xs font-bold text-slate-700">{label}</span>
          <p className="text-[11px] text-slate-500">
            {lang === 'id'
              ? `${images.length} foto di galeri · Klik Upload untuk memilih banyak foto sekaligus.`
              : `${images.length} photo(s) in gallery · Select multiple files at once.`}
          </p>
        </div>
        {images.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            <span>{lang === 'id' ? 'Hapus Semua Galeri' : 'Clear Gallery'}</span>
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <label className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-bold cursor-pointer shrink-0">
          <Upload className="w-3.5 h-3.5" />
          <span>
            {uploading
              ? lang === 'id'
                ? 'Memproses...'
                : 'Uploading...'
              : lang === 'id'
              ? 'Upload Foto Galeri'
              : 'Upload Gallery Photos'}
          </span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            multiple
            onChange={handleMultiUpload}
            className="hidden"
          />
        </label>
        <div className="flex flex-1 gap-2">
          <input
            type="text"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddUrl();
              }
            }}
            placeholder={lang === 'id' ? 'Atau tempel URL foto galeri...' : 'Or paste gallery photo URL...'}
            className="flex-1 min-w-0 h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs"
          />
          <button
            type="button"
            onClick={handleAddUrl}
            aria-label={lang === 'id' ? 'Tambah URL foto galeri' : 'Add gallery photo URL'}
            className="inline-flex items-center gap-1 h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#0B2D48] shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Tambah' : 'Add'}</span>
          </button>
        </div>
      </div>

      {error && <p className="text-[11px] font-semibold text-rose-600">{error}</p>}

      {images.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-6 text-center text-xs text-slate-400">
          {lang === 'id'
            ? 'Belum ada foto galeri. Upload foto atau tempel URL di atas.'
            : 'No gallery photos yet. Upload photos or paste a URL above.'}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
          {images.map((url, idx) => (
            <div
              key={`${idx}-${url.slice(0, 32)}`}
              className="group relative rounded-xl overflow-hidden border border-slate-200 bg-white"
            >
              <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                <img
                  src={url}
                  alt={`${label} ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-[#0B2D48]/80 text-white text-[10px] font-bold tabular-nums">
                #{idx + 1}
              </span>
              <div className="flex items-center justify-between gap-1 p-1.5 bg-white border-t border-slate-100">
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onChange(moveGalleryItem(images, idx, idx - 1))}
                    className="p-1 rounded-md text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                    title={lang === 'id' ? 'Geser kiri' : 'Move left'}
                  >
                    <ArrowLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === images.length - 1}
                    onClick={() => onChange(moveGalleryItem(images, idx, idx + 1))}
                    className="p-1 rounded-md text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                    title={lang === 'id' ? 'Geser kanan' : 'Move right'}
                  >
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
                <div className="flex items-center gap-0.5">
                  {onSetCover && (
                    <button
                      type="button"
                      onClick={() => onSetCover(url)}
                      className="p-1 rounded-md text-amber-500 hover:bg-amber-50 cursor-pointer"
                      title={lang === 'id' ? 'Jadikan foto utama' : 'Set as cover photo'}
                    >
                      <Star className="w-3 h-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onChange(removeGalleryItem(images, idx))}
                    className="p-1 rounded-md text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title={lang === 'id' ? 'Hapus foto ini' : 'Delete photo'}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function BrandingCmsPanel({
  lang,
  settings,
  onSaveSettings,
}: {
  lang: Language;
  settings: PlatformSettings;
  onSaveSettings: (next: PlatformSettings, logDetail: string) => void;
}) {
  const heroDefault = SEED_SETTINGS.heroContent!;
  const ctaDefault = SEED_SETTINGS.ctaBanner!;

  const [draft, setDraft] = useState<PlatformSettings>(() => ({
    ...settings,
    heroContent: settings.heroContent ?? heroDefault,
    ctaBanner: settings.ctaBanner ?? ctaDefault,
  }));
  const [editLang, setEditLang] = useState<Language>(lang);
  const [savedMsg, setSavedMsg] = useState('');
  const [isDirty, setIsDirty] = useState(false);

  const [brandA, brandB] = splitBrandName(draft.platformName);

  const patchDraft = (updater: (prev: PlatformSettings) => PlatformSettings) => {
    setDraft((prev) => updater(prev));
    setIsDirty(true);
    setSavedMsg('');
  };

  const updateHeroField = (
    key: keyof NonNullable<PlatformSettings['heroContent']>,
    value: string
  ) => {
    patchDraft((prev) => ({
      ...prev,
      heroContent: {
        ...(prev.heroContent ?? heroDefault),
        [key]: {
          ...(prev.heroContent?.[key] ?? heroDefault[key]),
          [editLang]: value,
        },
      },
    }));
  };

  const updateCtaField = (
    key: keyof NonNullable<PlatformSettings['ctaBanner']>,
    value: string
  ) => {
    patchDraft((prev) => ({
      ...prev,
      ctaBanner: {
        ...(prev.ctaBanner ?? ctaDefault),
        [key]: {
          ...(prev.ctaBanner?.[key] ?? ctaDefault[key]),
          [editLang]: value,
        },
      },
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(
      { ...draft, logoUrl: PERMANENT_LOGO_SRC },
      `Super Admin memperbarui branding dan konten halaman utama (${draft.platformName}).`
    );
    setIsDirty(false);
    setSavedMsg(
      lang === 'id'
        ? 'Berhasil disimpan & langsung aktif di website.'
        : 'Saved & published live on website.'
    );
    setTimeout(() => setSavedMsg(''), 4000);
  };

  return (
    <form onSubmit={handleSave} className="space-y-5">
      {/* Top Save/Update Bar */}
      <div className="sticky top-2 z-20 flex flex-wrap items-center justify-between gap-3 bg-white/95 backdrop-blur rounded-2xl border border-slate-200/90 px-4 py-3 shadow-sm">
        <div className="flex items-center gap-2 text-xs">
          {savedMsg ? (
            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {savedMsg}
            </span>
          ) : isDirty ? (
            <span className="font-bold text-amber-700">
              {lang === 'id' ? 'Ada perubahan belum disimpan' : 'Unsaved changes'}
            </span>
          ) : (
            <span className="font-semibold text-slate-500">
              {lang === 'id' ? 'Semua perubahan tersimpan' : 'All changes saved'}
            </span>
          )}
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 h-9 px-5 rounded-xl bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-bold cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Simpan / Update' : 'Save / Update'}</span>
        </button>
      </div>

      {/* 1. Logo & Brand Name */}
      <div className="bg-white rounded-2xl border border-slate-200/85 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-extrabold text-[#0B2D48]">
              {lang === 'id' ? 'Logo & Identitas Website' : 'Logo & Brand Identity'}
            </h2>
            <p className="text-xs text-slate-500">
              {lang === 'id'
                ? 'Perubahan logo dan nama langsung muncul di Header, Footer, Dashboard, dan judul tab browser.'
                : 'Changes reflect immediately across Header, Footer, Dashboard, and browser tab title.'}
            </p>
          </div>
          <SemanticStatus label="Super Admin" tone="info" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-4">
            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1.5">
                {lang === 'id' ? 'Nama Website / Brand' : 'Website / Brand Name'}
              </span>
              <input
                required
                value={draft.platformName}
                onChange={(e) => patchDraft((prev) => ({ ...prev, platformName: e.target.value }))}
                placeholder="TravelersPapua"
                className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm font-semibold text-[#0B2D48]"
              />
            </label>

            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 flex items-center gap-3.5">
              <div className="w-16 h-16 rounded-xl bg-white border border-slate-200 flex items-center justify-center p-1.5 shrink-0">
                <BrandLogoMark className="w-full h-full" alt={draft.platformName} />
              </div>
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold text-[#0B2D48]">
                    {lang === 'id' ? 'Logo Resmi Permanen' : 'Permanent Official Logo'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold">
                    {lang === 'id' ? 'Dikunci' : 'Locked'}
                  </span>
                </div>
                <p className="text-[11.5px] text-slate-500 leading-relaxed">
                  {lang === 'id'
                    ? 'Logo utama sudah ditetapkan secara permanen di seluruh halaman, dashboard, favicon, dan ikon aplikasi sehingga tidak dapat diganti dari CMS.'
                    : 'The official brand emblem is permanently locked across all pages, dashboards, favicons, and app icons and cannot be changed from CMS.'}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-2.5">
            <p className="text-xs font-bold text-slate-700">
              {lang === 'id' ? 'Pratinjau Langsung' : 'Live Preview'}
            </p>
            <div className="rounded-xl border border-slate-200 bg-[#F5FAFF] p-3.5">
              <p className="text-[10.5px] font-semibold text-slate-400 mb-2">
                {lang === 'id' ? 'Header Terang' : 'Light Header'}
              </p>
              <div className="inline-flex items-center gap-2 h-11 px-4 rounded-full bg-white border border-sky-100 shadow-xs">
                <BrandLogoMark
                  className="w-7 h-7"
                  alt={draft.platformName}
                />
                <span className="text-base font-extrabold tracking-tight text-[#0B2D48] whitespace-nowrap">
                  {brandA}
                  {brandB && <span className="text-[#0066CC]">{brandB}</span>}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#072035] p-3.5">
              <p className="text-[10.5px] font-semibold text-sky-200/60 mb-2">
                {lang === 'id' ? 'Footer Gelap' : 'Dark Footer'}
              </p>
              <div className="inline-flex items-center gap-2">
                <BrandLogoMark
                  variant="light"
                  className="w-8 h-8"
                  alt={draft.platformName}
                />
                <span className="text-base font-extrabold tracking-tight text-white whitespace-nowrap">
                  {brandA}
                  {brandB && <span className="text-sky-300">{brandB}</span>}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Hero & Banner Content */}
      <div className="bg-white rounded-2xl border border-slate-200/85 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-extrabold text-[#0B2D48]">
              {lang === 'id' ? 'Teks & Banner Halaman Utama' : 'Homepage Hero & Banner Content'}
            </h2>
            <p className="text-xs text-slate-500">
              {lang === 'id'
                ? 'Ubah judul utama, subjudul, tulisan aksen, dan foto latar banner depan & footer.'
                : 'Customize the main headline, subtitle, script accent, and hero/footer background images.'}
            </p>
          </div>
          <div className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200">
            {(['id', 'en'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setEditLang(code)}
                className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                  editLang === code ? 'bg-white text-[#0B2D48] shadow-xs' : 'text-slate-500'
                }`}
              >
                {code === 'id' ? 'Bahasa ID' : 'English EN'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block">
            <span className="block text-xs font-bold text-slate-700 mb-1">
              Kicker ({editLang.toUpperCase()})
            </span>
            <input
              value={draft.heroContent?.kicker[editLang] ?? ''}
              onChange={(e) => updateHeroField('kicker', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-bold text-slate-700 mb-1">
              {lang === 'id' ? 'Aksen Script Kanan' : 'Right Script Accent'} ({editLang.toUpperCase()})
            </span>
            <input
              value={draft.heroContent?.scriptAccent[editLang] ?? ''}
              onChange={(e) => updateHeroField('scriptAccent', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-bold text-slate-700 mb-1">
              {lang === 'id' ? 'Judul Baris 1 (Putih)' : 'Headline Line 1 (White)'} ({editLang.toUpperCase()})
            </span>
            <input
              value={draft.heroContent?.titleTop[editLang] ?? ''}
              onChange={(e) => updateHeroField('titleTop', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-bold text-slate-700 mb-1">
              {lang === 'id' ? 'Judul Highlight (Kuning)' : 'Highlight Headline (Yellow)'} ({editLang.toUpperCase()})
            </span>
            <input
              value={draft.heroContent?.titleHighlight[editLang] ?? ''}
              onChange={(e) => updateHeroField('titleHighlight', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
            />
          </label>
          <label className="block md:col-span-2">
            <span className="block text-xs font-bold text-slate-700 mb-1">
              {lang === 'id' ? 'Subjudul Hero' : 'Hero Subtitle'} ({editLang.toUpperCase()})
            </span>
            <textarea
              rows={2}
              value={draft.heroContent?.subtitle[editLang] ?? ''}
              onChange={(e) => updateHeroField('subtitle', e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-200 text-sm resize-none"
            />
          </label>
        </div>

        <ImagePickerField
          lang={lang}
          label={lang === 'id' ? 'Foto Background Banner Utama (Hero)' : 'Hero Background Image'}
          value={draft.heroImageUrl}
          maxDimension={1400}
          previewClass="w-full sm:w-52 h-28"
          onChange={(heroImageUrl) => patchDraft((prev) => ({ ...prev, heroImageUrl }))}
          onReset={() => patchDraft((prev) => ({ ...prev, heroImageUrl: ASSETS.heroRajaAmpat }))}
        />

        <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block">
            <span className="block text-xs font-bold text-slate-700 mb-1">
              {lang === 'id' ? 'Banner Bawah (Judul Script)' : 'Footer CTA Script'} ({editLang.toUpperCase()})
            </span>
            <input
              value={draft.ctaBanner?.script[editLang] ?? ''}
              onChange={(e) => updateCtaField('script', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-bold text-slate-700 mb-1">
              {lang === 'id' ? 'Banner Bawah (Subjudul)' : 'Footer CTA Subtitle'} ({editLang.toUpperCase()})
            </span>
            <input
              value={draft.ctaBanner?.sub[editLang] ?? ''}
              onChange={(e) => updateCtaField('sub', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
            />
          </label>
        </div>

        <ImagePickerField
          lang={lang}
          label={lang === 'id' ? 'Foto Background Banner Footer' : 'Footer Banner Image'}
          value={draft.footerImageUrl}
          maxDimension={1200}
          previewClass="w-full sm:w-52 h-24"
          onChange={(footerImageUrl) => patchDraft((prev) => ({ ...prev, footerImageUrl }))}
          onReset={() => patchDraft((prev) => ({ ...prev, footerImageUrl: ASSETS.footerGazebo }))}
        />
      </div>

      {/* Bottom Save Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200/85 px-5 py-3.5">
        <div className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5 min-h-[20px]">
          {savedMsg && (
            <>
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{savedMsg}</span>
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              patchDraft((prev) => ({
                ...prev,
                platformName: SEED_SETTINGS.platformName,
                logoUrl: PERMANENT_LOGO_SRC,
                heroImageUrl: ASSETS.heroRajaAmpat,
                footerImageUrl: ASSETS.footerGazebo,
                heroContent: heroDefault,
                ctaBanner: ctaDefault,
              }))
            }
            className="h-9 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            {lang === 'id' ? 'Reset Default' : 'Reset Defaults'}
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 h-9 px-5 rounded-xl bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-bold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Simpan / Update ke Web' : 'Save / Update Live'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}

export function PagesCmsPanel({
  lang,
  settings,
  onSaveSettings,
}: {
  lang: Language;
  settings: PlatformSettings;
  onSaveSettings: (next: PlatformSettings, logDetail: string) => void;
}) {
  const aboutDefault = SEED_SETTINGS.aboutPage!;
  const policiesDefault = SEED_SETTINGS.policiesContent!;

  const [editLang, setEditLang] = useState<Language>(lang);
  const [aboutDraft, setAboutDraft] = useState(() => settings.aboutPage ?? aboutDefault);
  const [policiesDraft, setPoliciesDraft] = useState(() => settings.policiesContent ?? policiesDefault);
  const [savedMsg, setSavedMsg] = useState('');
  const [isDirty, setIsDirty] = useState(false);

  const markDirty = () => {
    setIsDirty(true);
    setSavedMsg('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(
      {
        ...settings,
        aboutPage: aboutDraft,
        policiesContent: policiesDraft,
        defaultCancellationPolicy: policiesDraft.cancellation,
      },
      'Super Admin memperbarui halaman Tentang Kami dan Kebijakan.'
    );
    setIsDirty(false);
    setSavedMsg(
      lang === 'id' ? 'Semua halaman berhasil disimpan & diperbarui!' : 'All pages saved & updated!'
    );
    setTimeout(() => setSavedMsg(''), 4000);
  };

  const addAboutCard = () => {
    const nextCard: AboutCardSetting = {
      id: `about-${Date.now()}`,
      title: { id: 'Keunggulan Baru', en: 'New Highlight' },
      description: { id: 'Deskripsi singkat keunggulan layanan.', en: 'Short highlight description.' },
    };
    setAboutDraft((prev) => ({ ...prev, cards: [...prev.cards, nextCard] }));
    markDirty();
  };

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div className="sticky top-2 z-20 flex flex-wrap items-center justify-between gap-3 bg-white/95 backdrop-blur rounded-2xl border border-slate-200/90 px-4 py-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200">
            {(['id', 'en'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setEditLang(code)}
                className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                  editLang === code ? 'bg-white text-[#0B2D48] shadow-xs' : 'text-slate-500'
                }`}
              >
                {code === 'id' ? 'Bahasa ID' : 'English EN'}
              </button>
            ))}
          </div>
          {savedMsg ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {savedMsg}
            </span>
          ) : isDirty ? (
            <span className="text-xs font-bold text-amber-700">
              {lang === 'id' ? 'Ada perubahan belum disimpan' : 'Unsaved changes'}
            </span>
          ) : null}
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 h-9 px-5 rounded-xl bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-bold cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Simpan / Update Halaman' : 'Save / Update Pages'}</span>
        </button>
      </div>

      {/* Tentang Kami */}
      <div className="bg-white rounded-2xl border border-slate-200/85 p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-extrabold text-[#0B2D48]">
          {lang === 'id' ? 'Halaman Tentang Kami' : 'About Us Page'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block">
            <span className="block text-xs font-bold text-slate-700 mb-1">
              Kicker ({editLang.toUpperCase()})
            </span>
            <input
              value={aboutDraft.kicker[editLang]}
              onChange={(e) => {
                setAboutDraft((prev) => ({
                  ...prev,
                  kicker: { ...prev.kicker, [editLang]: e.target.value },
                }));
                markDirty();
              }}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-bold text-slate-700 mb-1">
              {lang === 'id' ? 'Judul Utama' : 'Headline'} ({editLang.toUpperCase()})
            </span>
            <input
              value={aboutDraft.title[editLang]}
              onChange={(e) => {
                setAboutDraft((prev) => ({
                  ...prev,
                  title: { ...prev.title, [editLang]: e.target.value },
                }));
                markDirty();
              }}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
            />
          </label>
          <label className="block md:col-span-2">
            <span className="block text-xs font-bold text-slate-700 mb-1">
              {lang === 'id' ? 'Paragraf Profil' : 'Profile Paragraph'} ({editLang.toUpperCase()})
            </span>
            <textarea
              rows={3}
              value={aboutDraft.body[editLang]}
              onChange={(e) => {
                setAboutDraft((prev) => ({
                  ...prev,
                  body: { ...prev.body, [editLang]: e.target.value },
                }));
                markDirty();
              }}
              className="w-full p-3 rounded-xl border border-slate-200 text-sm resize-none"
            />
          </label>
        </div>

        <ImagePickerField
          lang={lang}
          label={lang === 'id' ? 'Foto Banner Tentang Kami' : 'About Banner Image'}
          value={aboutDraft.heroImageUrl}
          maxDimension={1200}
          previewClass="w-full sm:w-48 h-24"
          onChange={(heroImageUrl) => {
            setAboutDraft((prev) => ({ ...prev, heroImageUrl }));
            markDirty();
          }}
          onReset={() => {
            setAboutDraft((prev) => ({ ...prev, heroImageUrl: ASSETS.heroRajaAmpat }));
            markDirty();
          }}
        />

        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700">
              {lang === 'id' ? `Kartu Keunggulan (${aboutDraft.cards.length})` : `Feature Cards (${aboutDraft.cards.length})`}
            </span>
            <button
              type="button"
              onClick={addAboutCard}
              className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-sky-50 text-[#0066CC] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Tambah Kartu' : 'Add Card'}</span>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {aboutDraft.cards.map((card, idx) => (
              <div key={card.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-500">#{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAboutDraft((prev) => ({
                        ...prev,
                        cards: prev.cards.filter((c) => c.id !== card.id),
                      }));
                      markDirty();
                    }}
                    className="p-1 rounded-md text-rose-600 hover:bg-rose-50 cursor-pointer"
                    aria-label="Hapus kartu"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <input
                  value={card.title[editLang]}
                  onChange={(e) => {
                    setAboutDraft((prev) => ({
                      ...prev,
                      cards: prev.cards.map((c) =>
                        c.id === card.id ? { ...c, title: { ...c.title, [editLang]: e.target.value } } : c
                      ),
                    }));
                    markDirty();
                  }}
                  placeholder="Judul kartu"
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-bold"
                />
                <textarea
                  rows={2}
                  value={card.description[editLang]}
                  onChange={(e) => {
                    setAboutDraft((prev) => ({
                      ...prev,
                      cards: prev.cards.map((c) =>
                        c.id === card.id
                          ? { ...c, description: { ...c.description, [editLang]: e.target.value } }
                          : c
                      ),
                    }));
                    markDirty();
                  }}
                  placeholder="Deskripsi kartu"
                  className="w-full p-2 rounded-lg border border-slate-200 bg-white text-xs resize-none"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Policies */}
      <div className="bg-white rounded-2xl border border-slate-200/85 p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-extrabold text-[#0B2D48]">
          {lang === 'id' ? 'Kebijakan, Syarat & Ketentuan' : 'Policies, Terms & Conditions'}
        </h2>
        <label className="block">
          <span className="block text-xs font-bold text-slate-700 mb-1">
            {lang === 'id' ? 'Syarat & Ketentuan' : 'Terms & Conditions'} ({editLang.toUpperCase()})
          </span>
          <textarea
            rows={3}
            value={policiesDraft.terms[editLang]}
            onChange={(e) => {
              setPoliciesDraft((prev) => ({
                ...prev,
                terms: { ...prev.terms, [editLang]: e.target.value },
              }));
              markDirty();
            }}
            className="w-full p-3 rounded-xl border border-slate-200 text-sm resize-y"
          />
        </label>
        <label className="block">
          <span className="block text-xs font-bold text-slate-700 mb-1">
            {lang === 'id' ? 'Kebijakan Privasi' : 'Privacy Policy'} ({editLang.toUpperCase()})
          </span>
          <textarea
            rows={3}
            value={policiesDraft.privacy[editLang]}
            onChange={(e) => {
              setPoliciesDraft((prev) => ({
                ...prev,
                privacy: { ...prev.privacy, [editLang]: e.target.value },
              }));
              markDirty();
            }}
            className="w-full p-3 rounded-xl border border-slate-200 text-sm resize-y"
          />
        </label>
        <label className="block">
          <span className="block text-xs font-bold text-slate-700 mb-1">
            {lang === 'id' ? 'Kebijakan Pembatalan & Refund' : 'Cancellation & Refund Policy'} ({editLang.toUpperCase()})
          </span>
          <textarea
            rows={3}
            value={policiesDraft.cancellation[editLang]}
            onChange={(e) => {
              setPoliciesDraft((prev) => ({
                ...prev,
                cancellation: { ...prev.cancellation, [editLang]: e.target.value },
              }));
              markDirty();
            }}
            className="w-full p-3 rounded-xl border border-slate-200 text-sm resize-y"
          />
        </label>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 h-10 px-6 rounded-xl bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-bold cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Simpan / Update Semua Halaman' : 'Save / Update All Pages'}</span>
        </button>
      </div>
    </form>
  );
}

export function BankAccountsPanel({
  lang,
  accounts,
  onChange,
}: {
  lang: Language;
  accounts: BankAccountSetting[];
  onChange: (next: BankAccountSetting[]) => void;
}) {
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [editing, setEditing] = useState<BankAccountSetting | null>(null);

  const handleAdd = () => {
    if (!bankName.trim() || !accountNumber.trim() || !accountHolder.trim()) return;
    onChange([
      ...accounts,
      {
        id: `bank-${Date.now()}`,
        bankName: bankName.trim(),
        accountNumber: accountNumber.trim(),
        accountHolder: accountHolder.trim(),
        isDemo: false,
      },
    ]);
    setBankName('');
    setAccountNumber('');
    setAccountHolder('');
  };

  const handleSaveEdit = () => {
    if (!editing || !editing.bankName.trim() || !editing.accountNumber.trim()) return;
    onChange(accounts.map((acc) => (acc.id === editing.id ? editing : acc)));
    setEditing(null);
  };

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-extrabold text-[#0B2D48]">
        {lang === 'id' ? 'Rekening Transfer Pembayaran' : 'Payment Bank Accounts'}
      </h3>
      <div className="space-y-2">
        {accounts.map((acc) =>
          editing?.id === acc.id ? (
            <div
              key={acc.id}
              className="grid grid-cols-1 sm:grid-cols-4 gap-2 p-3 rounded-xl border border-sky-200 bg-sky-50/50"
            >
              <input
                value={editing.bankName}
                onChange={(e) => setEditing({ ...editing, bankName: e.target.value })}
                placeholder="Nama Bank"
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs"
              />
              <input
                value={editing.accountNumber}
                onChange={(e) => setEditing({ ...editing, accountNumber: e.target.value })}
                placeholder="No. Rekening"
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-mono"
              />
              <input
                value={editing.accountHolder}
                onChange={(e) => setEditing({ ...editing, accountHolder: e.target.value })}
                placeholder="Atas Nama"
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs"
              />
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="flex-1 inline-flex items-center justify-center gap-1 h-9 px-3 rounded-lg bg-[#0066CC] text-white text-xs font-bold cursor-pointer"
                >
                  <Save className="w-3 h-3" />
                  <span>{lang === 'id' ? 'Update' : 'Update'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-bold cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div
              key={acc.id}
              className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50/70"
            >
              <div className="min-w-0 text-xs">
                <p className="font-bold text-[#0B2D48]">{acc.bankName}</p>
                <p className="font-mono text-[#0066CC] font-semibold tabular-nums">
                  {acc.accountNumber}
                </p>
                <p className="text-slate-500">{acc.accountHolder}</p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setEditing({ ...acc })}
                  className="p-2 rounded-lg text-slate-500 hover:text-[#0066CC] hover:bg-sky-50 cursor-pointer"
                  aria-label={`Edit ${acc.bankName}`}
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onChange(accounts.filter((item) => item.id !== acc.id))}
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  aria-label={`Hapus ${acc.bankName}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
        <input
          value={bankName}
          onChange={(e) => setBankName(e.target.value)}
          placeholder={lang === 'id' ? 'Nama Bank' : 'Bank Name'}
          className="h-9 px-3 rounded-xl border border-slate-200 text-xs"
        />
        <input
          value={accountNumber}
          onChange={(e) => setAccountNumber(e.target.value)}
          placeholder={lang === 'id' ? 'No. Rekening' : 'Account Number'}
          className="h-9 px-3 rounded-xl border border-slate-200 text-xs font-mono"
        />
        <div className="flex gap-2">
          <input
            value={accountHolder}
            onChange={(e) => setAccountHolder(e.target.value)}
            placeholder={lang === 'id' ? 'Atas Nama' : 'Account Holder'}
            className="flex-1 min-w-0 h-9 px-3 rounded-xl border border-slate-200 text-xs"
          />
          <button
            type="button"
            onClick={handleAdd}
            className="h-9 px-3 rounded-xl bg-[#0B3B73] text-white text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Tambah' : 'Add'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function UsersManagerPanel({
  lang,
  actor,
  users,
  onCreateUser,
  onUpdateUser,
  onUpdateUserRole,
  onDeleteUser,
}: {
  lang: Language;
  actor: User;
  users: User[];
  onCreateUser: (payload: Omit<User, 'id' | 'createdAt' | 'avatarInitials'>) => void;
  onUpdateUser: (user: User) => void;
  onUpdateUserRole: (userId: number, role: UserRole) => void;
  onDeleteUser: (userId: number) => void;
}) {
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [editTarget, setEditTarget] = useState<User | null>(null);
  const [editPassword, setEditPassword] = useState('');

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [role, setRole] = useState<UserRole>('customer');

  const filtered = users.filter(
    (u) =>
      u.name.toLowerCase().includes(query.toLowerCase()) ||
      (u.username || '').toLowerCase().includes(query.toLowerCase()) ||
      u.email.toLowerCase().includes(query.toLowerCase()) ||
      u.role.toLowerCase().includes(query.toLowerCase())
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!name.trim() || !email.trim()) return;
    const cleanUsername = username.trim().toLowerCase().replace(/\s+/g, '');
    if (cleanUsername && users.some((u) => (u.username || '').toLowerCase() === cleanUsername)) {
      setFormError(lang === 'id' ? 'Username sudah digunakan.' : 'Username is already taken.');
      return;
    }
    if (users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
      setFormError(lang === 'id' ? 'Email sudah terdaftar.' : 'Email is already registered.');
      return;
    }
    if (password.length < 6) {
      setFormError(
        lang === 'id' ? 'Kata sandi minimal 6 karakter.' : 'Password must be at least 6 characters.'
      );
      return;
    }

    setSaving(true);
    try {
      const { salt, hash } = await hashPassword(password);
      onCreateUser({
        name: name.trim(),
        username: cleanUsername || undefined,
        email: email.trim(),
        phone: phone.trim() || '+62 812-0000-0000',
        role,
        passwordSalt: salt,
        passwordHash: hash,
      });
      setName('');
      setUsername('');
      setEmail('');
      setPhone('');
      setPassword('');
      setRole('customer');
      setShowAdd(false);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setFormError('');
    if (editPassword && editPassword.length < 6) {
      setFormError(
        lang === 'id'
          ? 'Kata sandi baru minimal 6 karakter.'
          : 'New password must be at least 6 characters.'
      );
      return;
    }
    setSaving(true);
    try {
      let nextUser: User = {
        ...editTarget,
        name: editTarget.name.trim(),
        username: editTarget.username?.trim().toLowerCase().replace(/\s+/g, '') || undefined,
        email: editTarget.email.trim(),
        phone: editTarget.phone.trim(),
      };
      if (editPassword) {
        const { salt, hash } = await hashPassword(editPassword);
        nextUser = { ...nextUser, passwordSalt: salt, passwordHash: hash };
      }
      onUpdateUser(nextUser);
      setEditTarget(null);
      setEditPassword('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/85 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={lang === 'id' ? 'Cari nama, email, atau peran...' : 'Search name, email, or role...'}
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setFormError('');
            setShowAdd(true);
          }}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-bold cursor-pointer"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Tambah Pengguna' : 'Add User'}</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/85 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
            <tr>
              <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Pengguna' : 'User'}</th>
              <th className="py-3 px-4 font-bold">WhatsApp</th>
              <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Peran' : 'Role'}</th>
              <th className="py-3 px-4 font-bold text-right">{lang === 'id' ? 'Aksi' : 'Action'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((u) => {
              const delCheck = canDeleteUser(actor, u, users);
              return (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-lg bg-sky-100 text-[#0066CC] font-extrabold text-[11px] flex items-center justify-center shrink-0">
                        {u.avatarInitials}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-[#0B2D48] truncate">
                          {u.name}
                          {u.username && (
                            <span className="ml-1.5 text-[11px] font-semibold text-[#0066CC]">
                              @{u.username}
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 tabular-nums text-slate-600">{u.phone}</td>
                  <td className="py-3 px-4">
                    <select
                      aria-label={`Peran ${u.name}`}
                      value={u.role}
                      disabled={u.id === actor.id}
                      onChange={(e) => onUpdateUserRole(u.id, e.target.value as UserRole)}
                      className="h-8 px-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#0B2D48] disabled:bg-slate-100"
                    >
                      <option value="customer">{lang === 'id' ? 'Pelanggan' : 'Customer'}</option>
                      <option value="operator">Operator</option>
                      <option value="admin">Admin</option>
                      <option value="super_admin">Super Admin</option>
                    </select>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setFormError('');
                          setEditPassword('');
                          setEditTarget({ ...u });
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#0066CC] hover:bg-sky-50 cursor-pointer"
                        aria-label={`Edit ${u.name}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={!delCheck.allowed}
                        onClick={() => onDeleteUser(u.id)}
                        title={
                          delCheck.reason === 'self'
                            ? lang === 'id'
                              ? 'Tidak dapat menghapus akun sendiri'
                              : 'Cannot delete your own account'
                            : delCheck.reason === 'last_super_admin'
                            ? lang === 'id'
                              ? 'Minimal harus ada 1 Super Admin'
                              : 'At least 1 Super Admin required'
                            : lang === 'id'
                            ? 'Hapus akun'
                            : 'Delete account'
                        }
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 cursor-pointer"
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

      {/* Add User Modal */}
      {showAdd && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#0B2D48]/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleAdd}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#0B2D48]">
                {lang === 'id' ? 'Tambah Pengguna Baru' : 'Add New User'}
              </h2>
              <button type="button" onClick={() => setShowAdd(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'id' ? 'Nama Lengkap' : 'Full Name'}
              </span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Username</span>
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="cth: operator_raja"
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'id' ? 'Kata Sandi' : 'Password'}
                </span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 6 karakter"
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
                />
              </label>
            </div>
            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">WhatsApp</span>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+62 812..."
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'id' ? 'Peran' : 'Role'}
                </span>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
                >
                  <option value="customer">Pelanggan</option>
                  <option value="operator">Operator</option>
                  <option value="admin">Admin</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </label>
            </div>
            {formError && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 px-3 py-2 rounded-xl">
                {formError}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowAdd(false);
                  setFormError('');
                }}
                className="h-9 px-4 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer"
              >
                {lang === 'id' ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 h-9 px-5 rounded-xl bg-[#0066CC] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>
                  {saving
                    ? lang === 'id'
                      ? 'Menyimpan...'
                      : 'Saving...'
                    : lang === 'id'
                    ? 'Simpan / Update Akun'
                    : 'Save / Update User'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit User Modal */}
      {editTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#0B2D48]/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveEdit}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#0B2D48]">
                {lang === 'id' ? `Edit Akun: ${editTarget.name}` : `Edit User: ${editTarget.name}`}
              </h2>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'id' ? 'Nama Lengkap' : 'Full Name'}
              </span>
              <input
                required
                value={editTarget.name}
                onChange={(e) => setEditTarget({ ...editTarget, name: e.target.value })}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Username</span>
                <input
                  value={editTarget.username ?? ''}
                  onChange={(e) => setEditTarget({ ...editTarget, username: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'id' ? 'Password Baru (opsional)' : 'New Password (optional)'}
                </span>
                <input
                  type="password"
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder={lang === 'id' ? 'Kosongkan jika tetap' : 'Leave blank to keep'}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
                />
              </label>
            </div>
            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">Email</span>
              <input
                type="email"
                required
                value={editTarget.email}
                onChange={(e) => setEditTarget({ ...editTarget, email: e.target.value })}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">WhatsApp</span>
                <input
                  value={editTarget.phone}
                  onChange={(e) => setEditTarget({ ...editTarget, phone: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'id' ? 'Peran' : 'Role'}
                </span>
                <select
                  value={editTarget.role}
                  disabled={editTarget.id === actor.id}
                  onChange={(e) =>
                    setEditTarget({ ...editTarget, role: e.target.value as UserRole })
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-sm disabled:bg-slate-100"
                >
                  <option value="customer">Pelanggan</option>
                  <option value="operator">Operator</option>
                  <option value="admin">Admin</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </label>
            </div>
            {formError && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 px-3 py-2 rounded-xl">
                {formError}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="h-9 px-4 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer"
              >
                {lang === 'id' ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 h-9 px-5 rounded-xl bg-[#0066CC] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{lang === 'id' ? 'Simpan / Update Akun' : 'Save / Update User'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
