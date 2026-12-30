import React, { useState } from 'react';
import {
  CheckCircle2,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  BankAccountSetting,
  Language,
  PlatformSettings,
  User,
  UserRole,
} from '../types';
import { ASSETS, SEED_SETTINGS } from '../data/seedData';
import {
  canDeleteUser,
  readAndOptimizeImageFile,
  splitBrandName,
  validateBrandImageFile,
} from '../utils/cms';
import { BrandLogoMark } from './Icons';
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
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-700">{label}</span>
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
              {lang === 'id' ? 'Default' : 'Default'}
            </span>
          )}
        </div>

        <div className="flex-1 w-full space-y-2">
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

  const [brandA, brandB] = splitBrandName(draft.platformName);

  const updateHeroField = (
    key: keyof NonNullable<PlatformSettings['heroContent']>,
    value: string
  ) => {
    setDraft((prev) => ({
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
    setDraft((prev) => ({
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
      draft,
      `Super Admin memperbarui branding, logo, dan konten halaman utama (${draft.platformName}).`
    );
    setSavedMsg(
      lang === 'id'
        ? 'Semua perubahan logo, nama brand & konten web langsung diterapkan.'
        : 'All logo, brand name & homepage content updates are live.'
    );
    setTimeout(() => setSavedMsg(''), 3500);
  };

  return (
    <form onSubmit={handleSave} className="space-y-5">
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
                onChange={(e) => setDraft((prev) => ({ ...prev, platformName: e.target.value }))}
                placeholder="TravelersPapua"
                className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm font-semibold text-[#0B2D48]"
              />
            </label>

            <ImagePickerField
              lang={lang}
              label={lang === 'id' ? 'Logo Website (PNG / SVG / WebP)' : 'Website Logo (PNG / SVG / WebP)'}
              value={draft.logoUrl}
              maxDimension={320}
              previewClass="w-20 h-20"
              objectFit="object-contain"
              onChange={(logoUrl) => setDraft((prev) => ({ ...prev, logoUrl }))}
              onReset={() => setDraft((prev) => ({ ...prev, logoUrl: null }))}
              resetLabel={lang === 'id' ? 'Logo Default' : 'Default Logo'}
            />
          </div>

          {/* Live Light & Dark Preview */}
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
                  className="w-7 h-6"
                  customLogoSrc={draft.logoUrl}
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
                  className="w-7 h-6"
                  customLogoSrc={draft.logoUrl}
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
                ? 'Ubah judul utama, subjudul, tulisan aksen, dan foto latar banner depan.'
                : 'Customize the main headline, subtitle, script accent, and hero background image.'}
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
          value={draft.heroImageUrl ?? ASSETS.heroRajaAmpat}
          maxDimension={1400}
          previewClass="w-full sm:w-52 h-28"
          onChange={(heroImageUrl) => setDraft((prev) => ({ ...prev, heroImageUrl }))}
          onReset={() => setDraft((prev) => ({ ...prev, heroImageUrl: ASSETS.heroRajaAmpat }))}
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
          value={draft.footerImageUrl ?? ASSETS.footerGazebo}
          maxDimension={1200}
          previewClass="w-full sm:w-52 h-24"
          onChange={(footerImageUrl) => setDraft((prev) => ({ ...prev, footerImageUrl }))}
          onReset={() => setDraft((prev) => ({ ...prev, footerImageUrl: ASSETS.footerGazebo }))}
        />
      </div>

      {/* Save Bar */}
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
              setDraft({
                ...draft,
                platformName: SEED_SETTINGS.platformName,
                logoUrl: null,
                heroImageUrl: ASSETS.heroRajaAmpat,
                footerImageUrl: ASSETS.footerGazebo,
                heroContent: heroDefault,
                ctaBanner: ctaDefault,
              })
            }
            className="h-9 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            {lang === 'id' ? 'Reset Default' : 'Reset Defaults'}
          </button>
          <button
            type="submit"
            className="h-9 px-5 rounded-xl bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-bold cursor-pointer"
          >
            {lang === 'id' ? 'Simpan & Terapkan ke Web' : 'Save & Publish Live'}
          </button>
        </div>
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

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-extrabold text-[#0B2D48]">
        {lang === 'id' ? 'Rekening Transfer Pembayaran' : 'Payment Bank Accounts'}
      </h3>
      <div className="space-y-2">
        {accounts.map((acc) => (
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
            <button
              type="button"
              onClick={() => {
                if (accounts.length <= 1) return;
                onChange(accounts.filter((item) => item.id !== acc.id));
              }}
              disabled={accounts.length <= 1}
              className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-40 cursor-pointer"
              aria-label={`Hapus ${acc.bankName}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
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
  onUpdateUserRole,
  onDeleteUser,
}: {
  lang: Language;
  actor: User;
  users: User[];
  onCreateUser: (payload: Omit<User, 'id' | 'createdAt' | 'avatarInitials'>) => void;
  onUpdateUserRole: (userId: number, role: UserRole) => void;
  onDeleteUser: (userId: number) => void;
}) {
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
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
      setFormError(
        lang === 'id' ? 'Username sudah digunakan.' : 'Username is already taken.'
      );
      return;
    }
    if (users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
      setFormError(
        lang === 'id' ? 'Email sudah terdaftar.' : 'Email is already registered.'
      );
      return;
    }
    if (password.length < 6) {
      setFormError(
        lang === 'id'
          ? 'Kata sandi minimal 6 karakter.'
          : 'Password must be at least 6 characters.'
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
          onClick={() => setShowAdd(true)}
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
                  <td className="py-3 px-4 text-right">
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
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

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
                <span className="block text-xs font-bold text-slate-700 mb-1">
                  Username
                </span>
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
                className="h-9 px-5 rounded-xl bg-[#0066CC] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
              >
                {saving
                  ? lang === 'id'
                    ? 'Menyimpan...'
                    : 'Saving...'
                  : lang === 'id'
                  ? 'Simpan Akun'
                  : 'Save User'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
