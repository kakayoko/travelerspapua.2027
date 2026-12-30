import React, { useState } from 'react';
import { Shield, User as UserIcon, X } from 'lucide-react';
import type { Language, User } from '../types';

interface AuthModalProps {
  lang: Language;
  demoUsers: User[];
  onClose: () => void;
  onLogin: (user: User) => void;
  onRegisterCustomer: (payload: { name: string; email: string; phone: string }) => void;
}

export function AuthModal({
  lang,
  demoUsers,
  onClose,
  onLogin,
  onRegisterCustomer,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const found = demoUsers.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!found) {
      setError(
        lang === 'id'
          ? 'Email belum terdaftar di data demo. Gunakan tombol peran demo di bawah atau daftar akun baru.'
          : 'Email not found in demo data. Use a demo role below or register a new customer account.'
      );
      return;
    }
    onLogin(found);
    onClose();
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !phone.trim()) return;
    onRegisterCustomer({ name: name.trim(), email: email.trim(), phone: phone.trim() });
    onClose();
  };

  const roleLabels: Record<User['role'], string> = {
    customer: lang === 'id' ? 'Pelanggan' : 'Customer',
    operator: lang === 'id' ? 'Operator Lokal' : 'Local Operator',
    admin: 'Admin',
    super_admin: 'Super Admin',
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-[#0B2D48]/55 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-extrabold text-[#0B2D48]">
            {mode === 'login'
              ? lang === 'id'
                ? 'Masuk ke TravelersPapua'
                : 'Sign In to TravelersPapua'
              : lang === 'id'
              ? 'Daftar Akun Pelanggan'
              : 'Create Customer Account'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-100"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="inline-flex w-full p-1 bg-slate-100 rounded-full mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`flex-1 py-2 rounded-full text-xs font-bold cursor-pointer ${
              mode === 'login' ? 'bg-white text-[#0B2D48] shadow-sm' : 'text-slate-600'
            }`}
          >
            {lang === 'id' ? 'Masuk' : 'Sign In'}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`flex-1 py-2 rounded-full text-xs font-bold cursor-pointer ${
              mode === 'register' ? 'bg-white text-[#0B2D48] shadow-sm' : 'text-slate-600'
            }`}
          >
            {lang === 'id' ? 'Daftar Baru' : 'Register'}
          </button>
        </div>

        {mode === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="space-y-3">
            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rina.traveler@demo.id"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </label>
            {error && <p className="text-xs text-rose-600 bg-rose-50 px-3 py-2 rounded-xl">{error}</p>}
            <button
              type="submit"
              className="w-full py-2.5 rounded-full bg-[#0066CC] hover:bg-[#0052A3] text-white text-sm font-bold cursor-pointer"
            >
              {lang === 'id' ? 'Masuk' : 'Sign In'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-3">
            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'id' ? 'Nama Lengkap' : 'Full Name'}
              </span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">WhatsApp</span>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+62 812..."
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </label>
            <button
              type="submit"
              className="w-full py-2.5 rounded-full bg-[#0066CC] hover:bg-[#0052A3] text-white text-sm font-bold cursor-pointer"
            >
              {lang === 'id' ? 'Buat Akun' : 'Create Account'}
            </button>
          </form>
        )}

        {/* Clearly labeled prototype role switcher */}
        <div className="mt-6 pt-5 border-t border-slate-100">
          <p className="text-xs font-bold text-slate-600 mb-1 flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-[#0066CC]" />
            <span>
              {lang === 'id'
                ? 'Akses Cepat Pratinjau Prototipe (Tanpa Password)'
                : 'Quick Prototype Role Preview (No Password)'}
            </span>
          </p>
          <p className="text-[11px] text-slate-500 mb-3">
            {lang === 'id'
              ? 'Autentikasi produksi menggunakan PHP Native session/cookie di cPanel.'
              : 'Production auth will use secure PHP Native sessions/cookies on cPanel.'}
          </p>
          <div className="grid grid-cols-1 gap-2">
            {demoUsers.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  onLogin(u);
                  onClose();
                }}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-sky-100 hover:bg-sky-50 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-full bg-sky-100 text-[#0066CC] text-xs font-bold flex items-center justify-center shrink-0">
                    {u.avatarInitials || <UserIcon className="w-4 h-4" />}
                  </span>
                  <div className="min-w-0">
                    <span className="block text-xs font-bold text-[#0B2D48] truncate">
                      {u.name}
                    </span>
                    <span className="block text-[11px] text-slate-500 truncate">{u.email}</span>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-[#0066CC] shrink-0 ml-2">
                  {roleLabels[u.role]}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
