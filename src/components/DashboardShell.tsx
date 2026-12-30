import React from 'react';
import { ChevronRight, Globe, LogOut } from 'lucide-react';
import type { Language, PlatformSettings, User } from '../types';
import { splitBrandName } from '../utils/cms';
import { BrandLogoMark } from './Icons';

export interface DashboardNavItem<T extends string> {
  id: T;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  group?: string;
}

interface DashboardShellProps<T extends string> {
  lang: Language;
  user: User;
  settings: PlatformSettings;
  roleTitle: string;
  roleSubtitle?: string;
  activeTab: T;
  navItems: DashboardNavItem<T>[];
  onSelectTab: (tab: T) => void;
  onLogout: () => void;
  onViewSite?: () => void;
  topActions?: React.ReactNode;
  children: React.ReactNode;
}

export function DashboardShell<T extends string>({
  lang,
  user,
  settings,
  roleTitle,
  roleSubtitle,
  activeTab,
  navItems,
  onSelectTab,
  onLogout,
  onViewSite,
  topActions,
  children,
}: DashboardShellProps<T>) {
  const [brandA, brandB] = splitBrandName(settings.platformName);
  const activeItem = navItems.find((n) => n.id === activeTab);

  // Group nav items preserving declaration order
  const groups: { name: string; items: DashboardNavItem<T>[] }[] = [];
  for (const item of navItems) {
    const gName = item.group ?? '';
    let group = groups.find((g) => g.name === gName);
    if (!group) {
      group = { name: gName, items: [] };
      groups.push(group);
    }
    group.items.push(item);
  }

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 py-4 sm:py-6 pb-24 lg:pb-10">
      <div className="flex flex-col lg:flex-row gap-5 items-stretch">
        {/* Desktop Modern SaaS Sidebar */}
        <aside className="hidden lg:flex flex-col w-[256px] shrink-0 bg-white rounded-2xl border border-slate-200/85 overflow-hidden sticky top-[76px] self-start max-h-[calc(100vh-96px)]">
          {/* Sidebar Brand Header */}
          <div className="px-4 py-4 border-b border-slate-100 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center shrink-0 overflow-hidden">
              <BrandLogoMark
                className="w-7 h-7"
                customLogoSrc={settings.logoUrl}
                alt={settings.platformName}
              />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-[#0B2D48] tracking-tight truncate leading-tight">
                {brandA}
                {brandB && <span className="text-[#0066CC]">{brandB}</span>}
              </p>
              <p className="text-[11px] font-semibold text-slate-500 truncate">{roleTitle}</p>
            </div>
          </div>

          {/* Sidebar Nav Groups */}
          <nav
            className="flex-1 overflow-y-auto px-3 py-3 space-y-4"
            aria-label={lang === 'id' ? 'Menu Dashboard' : 'Dashboard Menu'}
          >
            {groups.map((group, gIdx) => (
              <div key={group.name || gIdx} className="space-y-1">
                {group.name && (
                  <p className="px-2.5 pb-1 text-[10.5px] font-bold tracking-wider text-slate-400">
                    {group.name}
                  </p>
                )}
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.id === activeTab;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-[#0066CC] text-white shadow-xs'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-[#0B2D48]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-white' : 'text-slate-400'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {typeof item.badge === 'number' && item.badge > 0 && (
                        <span
                          className={`text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded-md ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* Sidebar Account Footer */}
          <div className="p-3 border-t border-slate-100 bg-slate-50/70 space-y-2">
            <div className="flex items-center gap-2.5 px-2 py-1">
              <span className="w-8 h-8 rounded-lg bg-[#0B2D48] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                {user.avatarInitials || user.name.slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[#0B2D48] truncate">{user.name}</p>
                <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-slate-600 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Keluar' : 'Sign Out'}</span>
            </button>
          </div>
        </aside>

        {/* Main Workspace Canvas */}
        <div className="flex-1 min-w-0 flex flex-col gap-4">
          {/* Top Breadcrumb Bar (Contract: breadcrumb left, 1-2 actions right) */}
          <div className="bg-white rounded-2xl border border-slate-200/85 px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-500">
                <span className="truncate">{roleTitle}</span>
                <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-300" aria-hidden="true" />
                <span className="text-[#0066CC] truncate">{activeItem?.label ?? activeTab}</span>
              </div>
              <h1 className="text-lg sm:text-xl font-extrabold text-[#0B2D48] tracking-tight leading-snug mt-0.5 truncate">
                {activeItem?.label ?? roleTitle}
              </h1>
              {roleSubtitle && (
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{roleSubtitle}</p>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {topActions}
              {onViewSite && (
                <button
                  type="button"
                  onClick={onViewSite}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-sky-50 hover:border-sky-200 text-xs font-bold text-[#0B2D48] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Globe className="w-3.5 h-3.5 text-[#0066CC]" />
                  <span>{lang === 'id' ? 'Lihat Web' : 'View Site'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onLogout}
                className="lg:hidden inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{lang === 'id' ? 'Keluar' : 'Sign Out'}</span>
              </button>
            </div>
          </div>

          {/* Phone & Tablet Scrollable Nav Pill Bar */}
          <nav
            className="lg:hidden flex items-center gap-1.5 p-1.5 bg-white rounded-2xl border border-slate-200/85 overflow-x-auto no-scrollbar snap-x"
            aria-label={lang === 'id' ? 'Navigasi Dashboard' : 'Dashboard Navigation'}
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.id === activeTab;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`snap-center inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#0066CC] text-white'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-[#0B2D48]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={`text-[10.5px] tabular-nums font-bold px-1.5 rounded ${
                        isActive ? 'bg-white/25 text-white' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Main Tab Content */}
          <div className="min-w-0 space-y-5">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'blue',
}: {
  label: string;
  value: string;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: 'blue' | 'emerald' | 'amber' | 'slate';
}) {
  const toneMap = {
    blue: 'bg-sky-50 text-[#0066CC]',
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    slate: 'bg-slate-100 text-slate-700',
  };

  return (
    <div className="bg-white rounded-2xl p-3.5 sm:p-5 border border-slate-200/85 flex flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-3 min-w-0">
      <div className="flex items-center justify-between gap-2 sm:hidden">
        <p className="text-[11px] font-semibold text-slate-500 leading-tight">{label}</p>
        <span
          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${toneMap[tone]}`}
          aria-hidden="true"
        >
          <Icon className="w-3.5 h-3.5" />
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="hidden sm:block text-xs font-semibold text-slate-500 truncate">{label}</p>
        <p className="sm:mt-1.5 text-[15px] sm:text-2xl font-extrabold text-[#0B2D48] tabular-nums leading-tight break-words sm:truncate">
          {value}
        </p>
        {hint && <p className="mt-1 text-[10.5px] sm:text-[11.5px] text-slate-500 truncate">{hint}</p>}
      </div>
      <span
        className={`hidden sm:flex w-10 h-10 rounded-xl items-center justify-center shrink-0 ${toneMap[tone]}`}
        aria-hidden="true"
      >
        <Icon className="w-5 h-5" />
      </span>
    </div>
  );
}

export function SemanticStatus({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
}) {
  const map = {
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
    warning: 'bg-amber-50 text-amber-700 border-amber-200/70',
    danger: 'bg-rose-50 text-rose-700 border-rose-200/70',
    info: 'bg-sky-50 text-[#0066CC] border-sky-200/70',
    neutral: 'bg-slate-100 text-slate-600 border-slate-200/70',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap ${map[tone]}`}
    >
      {label}
    </span>
  );
}
