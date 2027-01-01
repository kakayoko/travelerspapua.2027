import React, { useState } from 'react';
import {
  ArrowRight,
  Compass,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { Language, PlatformSettings, User } from '../types';
import { ASSETS } from '../data/seedData';
import { splitBrandName } from '../utils/cms';
import { findUserByIdentifier, toPublicUser, verifyPassword } from '../utils/auth';
import { isMysqlConnected, loginWithMysql } from '../services/api';
import { BrandLogoMark } from './Icons';
import { TravelCompassDecor } from './PapuaIcons';

interface AuthModalProps {
  lang: Language;
  users: User[];
  settings: PlatformSettings;
  onClose: () => void;
  onLogin: (user: User) => void;
}

export function AuthModal({
  lang,
  users,
  settings,
  onClose,
  onLogin,
}: AuthModalProps) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [brandFirst, brandRest] = splitBrandName(settings.platformName);
  const coverImage = settings.heroImageUrl || ASSETS.heroRajaAmpat;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanId = identifier.trim();
    if (!cleanId || !password) {
      setError(
        lang === 'id'
          ? 'Mohon isi username/email dan kata sandi.'
          : 'Please enter your username/email and password.'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (isMysqlConnected()) {
        try {
          const remote = await loginWithMysql(cleanId, password);
          if (remote?.user) {
            onLogin(toPublicUser(remote.user));
            onClose();
            return;
          }
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : lang === 'id'
              ? 'Username/email atau kata sandi tidak sesuai.'
              : 'Invalid username/email or password.'
          );
          return;
        }
      }

      const found = findUserByIdentifier(users, cleanId);
      const ok = found
        ? await verifyPassword(password, found.passwordSalt, found.passwordHash)
        : false;

      if (!found || !ok) {
        setError(
          lang === 'id'
            ? 'Username/email atau kata sandi tidak sesuai.'
            : 'Invalid username/email or password.'
        );
        return;
      }

      onLogin(toPublicUser(found));
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'id' ? 'Portal Masuk' : 'Sign In Portal'}
      className="fixed inset-0 z-50 bg-[#041B31]/65 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="relative bg-white rounded-[28px] max-w-[820px] w-full overflow-hidden shadow-[0_28px_80px_rgba(3,21,40,0.45)] grid grid-cols-1 md:grid-cols-12 my-auto">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-full bg-white/90 md:bg-slate-100 hover:bg-slate-200 text-[#0B2D48] flex items-center justify-center transition-colors cursor-pointer"
          aria-label={lang === 'id' ? 'Tutup' : 'Close'}
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left Ocean Showcase Panel (Desktop/Tablet) + Compact Banner (Phone) */}
        <div className="relative md:col-span-5 min-h-[175px] md:min-h-[480px] flex flex-col justify-between p-6 sm:p-7 text-white overflow-hidden">
          <img
            src={coverImage}
            alt="Papua ocean landscape"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-[#031F3D]/90 via-[#054482]/78 to-[#021930]/92" />

          {/* Subtle floating compass decoration */}
          <div className="hidden md:block absolute -right-5 top-16 w-28 h-28 opacity-40 pointer-events-none">
            <TravelCompassDecor className="w-full h-full" />
          </div>

          {/* Live Brand Badge */}
          <div className="relative z-10 inline-flex items-center gap-2 self-start px-3.5 py-2 rounded-full bg-white/14 backdrop-blur-md border border-white/20">
            <BrandLogoMark
              variant="light"
              alt={settings.platformName}
              className="w-7 h-7 shrink-0"
            />
            <span className="text-sm font-extrabold tracking-tight text-white">
              {brandFirst}
              {brandRest && <span className="text-[#FACC15]">{brandRest}</span>}
            </span>
          </div>

          {/* Showcase Copy */}
          <div className="relative z-10 mt-6 md:mt-auto space-y-3">
            <p className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.2em] text-[#FACC15]">
              <Sparkles className="w-3 h-3" />
              <span>{lang === 'id' ? 'Akses Portal' : 'Portal Access'}</span>
            </p>
            <h2 className="text-2xl sm:text-[26px] font-extrabold leading-[1.12] tracking-tight">
              {lang === 'id'
                ? 'Kendali Penuh Perjalanan Papua'
                : 'Unified Control for Papua Travel'}
            </h2>
            <p className="hidden md:block text-xs text-sky-100/85 leading-relaxed">
              {lang === 'id'
                ? 'Satu pintu masuk modern untuk mengelola destinasi, paket trip, pemesanan, dan konten website Anda.'
                : 'One modern gateway to manage destinations, trip packages, bookings, and website content.'}
            </p>

            <div className="hidden md:flex flex-col gap-2 pt-3 border-t border-white/15 text-[11.5px] text-sky-50/90">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-white/12 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                </span>
                <span>{lang === 'id' ? 'Verifikasi kredensial terenkripsi' : 'Encrypted credential verification'}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-white/12 flex items-center justify-center shrink-0">
                  <Compass className="w-3.5 h-3.5 text-[#FACC15]" />
                </span>
                <span>{lang === 'id' ? 'Pengelolaan konten langsung (Live CMS)' : 'Live content management (CMS)'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Clean Modern Login Form */}
        <div className="md:col-span-7 p-6 sm:p-9 lg:p-10 flex flex-col justify-center bg-white">
          <div className="mb-6">
            <h1 className="text-2xl font-extrabold text-[#0B2D48] tracking-tight">
              {lang === 'id' ? 'Selamat Datang' : 'Welcome Back'}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-500">
              {lang === 'id'
                ? 'Silakan masuk menggunakan username atau email akun Anda.'
                : 'Sign in with your account username or email.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" autoComplete="on">
            <label className="block">
              <span className="block text-xs font-bold text-[#0B2D48] mb-1.5">
                {lang === 'id' ? 'Username atau Email' : 'Username or Email'}
              </span>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  name="username"
                  autoComplete="username"
                  required
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder={lang === 'id' ? 'Masukkan username atau email' : 'Enter username or email'}
                  className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#0066CC] focus:outline-none focus:ring-3 focus:ring-[#0066CC]/15 text-sm text-[#0B2D48] transition-all"
                />
              </div>
            </label>

            <label className="block">
              <span className="block text-xs font-bold text-[#0B2D48] mb-1.5">
                {lang === 'id' ? 'Kata Sandi' : 'Password'}
              </span>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder={lang === 'id' ? 'Masukkan kata sandi' : 'Enter password'}
                  className="w-full h-11 pl-10 pr-11 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#0066CC] focus:outline-none focus:ring-3 focus:ring-[#0066CC]/15 text-sm text-[#0B2D48] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg hover:bg-slate-200/70 text-slate-500 flex items-center justify-center cursor-pointer transition-colors"
                  aria-label={
                    showPassword
                      ? lang === 'id'
                        ? 'Sembunyikan kata sandi'
                        : 'Hide password'
                      : lang === 'id'
                      ? 'Lihat kata sandi'
                      : 'Show password'
                  }
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200/80 px-3.5 py-2.5 rounded-xl"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-1.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 mt-1 rounded-xl bg-gradient-to-r from-[#0B3B73] to-[#0066CC] hover:from-[#082E5B] hover:to-[#0052A3] disabled:opacity-70 text-white text-sm font-bold shadow-[0_10px_24px_rgba(0,102,204,0.28)] flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.99]"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{lang === 'id' ? 'Memverifikasi...' : 'Verifying...'}</span>
                </>
              ) : (
                <>
                  <span>{lang === 'id' ? 'Masuk ke Dashboard' : 'Sign In to Dashboard'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 pt-5 border-t border-slate-100 text-[11px] text-slate-400 text-center">
            {lang === 'id'
              ? 'Penambahan akun baru dan pengaturan peran dikelola oleh Super Admin.'
              : 'New accounts and role assignments are managed by the Super Admin.'}
          </p>
        </div>
      </div>
    </div>
  );
}
