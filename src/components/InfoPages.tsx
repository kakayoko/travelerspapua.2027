import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  X,
} from 'lucide-react';
import type { Article, FaqItem, Language, PlatformSettings } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { buildWhatsAppUrl } from '../utils/booking';
import { ResilientImage } from './Icons';

export function AboutPage({ lang }: { lang: Language }) {
  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div>
        <p className="text-xs font-extrabold tracking-[0.14em] text-[#0066CC]">
          {lang === 'id' ? 'TENTANG KAMI' : 'ABOUT US'}
        </p>
        <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold text-[#0B2D48]">
          {lang === 'id'
            ? 'Menghubungkan Wisatawan dengan Operator Lokal Papua'
            : 'Connecting Travelers with Local Papua Operators'}
        </h1>
        <p className="mt-4 text-slate-700 leading-relaxed">
          {lang === 'id'
            ? 'TravelersPapua adalah marketplace perjalanan dan open trip untuk seluruh wilayah 6 provinsi di Tanah Papua. Kami percaya pariwisata terbaik lahir dari informasi yang jelas, operator lokal yang terkelola, proses booking yang mudah, dan dampak ekonomi nyata bagi masyarakat setempat.'
            : 'TravelersPapua is a travel and open-trip marketplace spanning all 6 provinces of Papua. We connect travelers with verified local operators through clear information, straightforward booking, and meaningful community impact.'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          {
            title: lang === 'id' ? 'Model Bisnis Hybrid' : 'Hybrid Marketplace',
            desc:
              lang === 'id'
                ? 'Platform mengelola paket pilihan sekaligus membuka ruang bagi operator dan agen lokal terverifikasi.'
                : 'Curated platform packages alongside verified independent local operators and agents.',
          },
          {
            title: lang === 'id' ? 'Cakupan 6 Provinsi' : '6 Papua Provinces',
            desc:
              lang === 'id'
                ? 'Prioritas awal Raja Ampat & Sorong, berkembang ke Biak, Wamena, Nabire, Kaimana, Jayapura, dan Merauke.'
                : 'Starting from Raja Ampat & Sorong, expanding across Biak, Wamena, Nabire, Kaimana, Jayapura, and Merauke.',
          },
          {
            title: lang === 'id' ? 'Siap cPanel & PHP Native' : 'cPanel PHP Native Ready',
            desc:
              lang === 'id'
                ? 'Frontend React ringan ini dirancang terpisah dari REST API PHP Native + MySQL untuk hosting cPanel Flaz Cloud.'
                : 'Lightweight React frontend decoupled for PHP Native REST API + MySQL deployment on Flaz Cloud cPanel.',
          },
        ].map((item) => (
          <div key={item.title} className="bg-white rounded-2xl p-6 border border-sky-100 shadow-sm">
            <h2 className="text-base font-extrabold text-[#0B2D48]">{item.title}</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BlogPage({
  lang,
  articles,
  initialSlug,
}: {
  lang: Language;
  articles: Article[];
  initialSlug?: string;
}) {
  const [selected, setSelected] = useState<Article | null>(() =>
    initialSlug ? (articles.find((a) => a.slug === initialSlug) ?? null) : null
  );

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <p className="text-xs font-extrabold tracking-[0.14em] text-[#0066CC]">BLOG & TIPS</p>
        <h1 className="mt-1.5 text-3xl sm:text-4xl font-extrabold text-[#0B2D48]">
          {lang === 'id' ? 'Panduan & Cerita Perjalanan Papua' : 'Papua Travel Guides & Stories'}
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {articles.map((article) => (
          <article
            key={article.id}
            className="bg-white rounded-2xl overflow-hidden border border-sky-100 shadow-sm flex flex-col"
          >
            <div className="h-48 overflow-hidden">
              <ResilientImage
                src={article.imageUrl}
                alt={article.title[lang]}
                fallbackTheme={article.imageFallbackTheme}
              />
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <p className="text-xs text-slate-500">
                <span className="font-semibold text-[#0066CC]">{article.category[lang]}</span> ·{' '}
                {article.publishedAt} · {article.readTimeMin} min
              </p>
              <h2 className="mt-2 text-lg font-extrabold text-[#0B2D48] leading-snug">
                {article.title[lang]}
              </h2>
              <p className="mt-2 text-sm text-slate-600 line-clamp-3 flex-1">
                {article.excerpt[lang]}
              </p>
              <button
                type="button"
                onClick={() => setSelected(article)}
                className="mt-4 self-start text-sm font-bold text-[#0066CC] hover:text-[#004A99] cursor-pointer"
              >
                {lang === 'id' ? 'Baca Artikel' : 'Read Article'} →
              </button>
            </div>
          </article>
        ))}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-[#0B2D48]/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-2xl">
            <div className="relative h-56">
              <ResilientImage
                src={selected.imageUrl}
                alt={selected.title[lang]}
                fallbackTheme={selected.imageFallbackTheme}
              />
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white text-[#0B2D48] flex items-center justify-center shadow"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 sm:p-8">
              <p className="text-xs text-slate-500">
                {selected.category[lang]} · {selected.author} · {selected.publishedAt}
              </p>
              <h2 className="mt-2 text-2xl font-extrabold text-[#0B2D48]">
                {selected.title[lang]}
              </h2>
              <p className="mt-4 text-slate-700 leading-relaxed whitespace-pre-line">
                {selected.content[lang]}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function FaqPage({ lang, faqs }: { lang: Language; faqs: FaqItem[] }) {
  const [openId, setOpenId] = useState<number | null>(faqs[0]?.id ?? null);

  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-8">
        <p className="text-xs font-extrabold tracking-[0.14em] text-[#0066CC]">FAQ</p>
        <h1 className="mt-1.5 text-3xl sm:text-4xl font-extrabold text-[#0B2D48]">
          {lang === 'id' ? 'Pertanyaan yang Sering Diajukan' : 'Frequently Asked Questions'}
        </h1>
      </div>

      <div className="space-y-3">
        {faqs.map((faq) => {
          const isOpen = openId === faq.id;
          return (
            <div key={faq.id} className="bg-white rounded-2xl border border-sky-100 shadow-sm overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : faq.id)}
                className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                aria-expanded={isOpen}
              >
                <div>
                  <span className="block text-[11px] font-bold text-[#0066CC] mb-0.5">
                    {faq.category[lang]}
                  </span>
                  <span className="text-sm sm:text-base font-bold text-[#0B2D48]">
                    {faq.question[lang]}
                  </span>
                </div>
                <ChevronDown
                  className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-5 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                  {faq.answer[lang]}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ContactPage({
  lang,
  settings,
  onSubmitContact,
}: {
  lang: Language;
  settings: PlatformSettings;
  onSubmitContact: (payload: {
    name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
  }) => void;
}) {
  const t = TRANSLATIONS[lang];
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    onSubmitContact({ name, email, phone, subject, message });
    setSent(true);
    setName('');
    setEmail('');
    setPhone('');
    setSubject('');
    setMessage('');
  };

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-5 space-y-5">
        <p className="text-xs font-extrabold tracking-[0.14em] text-[#0066CC]">
          {t.nav.contact.toUpperCase()}
        </p>
        <h1 className="text-3xl font-extrabold text-[#0B2D48]">
          {lang === 'id' ? 'Hubungi Tim TravelersPapua' : 'Contact TravelersPapua'}
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          {lang === 'id'
            ? 'Tim dukungan kami siap membantu pertanyaan paket open trip, private charter, hingga kemitraan operator lokal.'
            : 'Our support team is ready to assist with open trips, private charters, and local operator partnerships.'}
        </p>

        <div className="space-y-3 text-sm text-slate-700 pt-2">
          <p className="flex items-center gap-3">
            <Phone className="w-4 h-4 text-[#0066CC] shrink-0" />
            <a
              href={buildWhatsAppUrl(settings.whatsappNumber, 'Halo TravelersPapua.')}
              target="_blank"
              rel="noreferrer"
              className="tabular-nums hover:text-[#0066CC]"
            >
              {settings.whatsappNumber}
            </a>
          </p>
          <p className="flex items-center gap-3">
            <Mail className="w-4 h-4 text-[#0066CC] shrink-0" />
            <a href={`mailto:${settings.supportEmail}`} className="hover:text-[#0066CC]">
              {settings.supportEmail}
            </a>
          </p>
          <p className="flex items-start gap-3">
            <MapPin className="w-4 h-4 text-[#0066CC] shrink-0 mt-0.5" />
            <span>{settings.address}</span>
          </p>
          <p className="flex items-center gap-3">
            <Instagram className="w-4 h-4 text-[#0066CC] shrink-0" />
            <a
              href={`https://instagram.com/${settings.instagramHandle}`}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#0066CC]"
            >
              @{settings.instagramHandle}
            </a>
          </p>
        </div>

        <a
          href={buildWhatsAppUrl(settings.whatsappNumber, 'Halo TravelersPapua, saya butuh bantuan.')}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#00796B] hover:bg-[#00695C] text-white text-sm font-bold"
        >
          <MessageCircle className="w-4 h-4" />
          <span>{t.ctaBanner.buttonLabel}</span>
        </a>
      </div>

      <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-sky-100 shadow-sm">
        {sent ? (
          <div className="py-10 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <h2 className="text-xl font-extrabold text-[#0B2D48]">
              {lang === 'id' ? 'Pesan Terkirim' : 'Message Sent'}
            </h2>
            <p className="text-sm text-slate-600">
              {lang === 'id'
                ? 'Terima kasih telah menghubungi kami. Pesan tersimpan di pratinjau lokal.'
                : 'Thank you for reaching out. Your message has been recorded locally.'}
            </p>
            <button
              type="button"
              onClick={() => setSent(false)}
              className="px-5 py-2 rounded-full bg-[#0066CC] text-white text-sm font-bold cursor-pointer"
            >
              {lang === 'id' ? 'Kirim Pesan Lain' : 'Send Another'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">WhatsApp</span>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'id' ? 'Subjek' : 'Subject'}
                </span>
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                />
              </label>
            </div>
            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'id' ? 'Pesan' : 'Message'}
              </span>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 text-sm resize-none"
              />
            </label>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full bg-[#0066CC] hover:bg-[#0052A3] text-white text-sm font-bold cursor-pointer"
            >
              {t.common.submit}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function PoliciesPage({
  lang,
  initialTab = 'terms',
  settings,
}: {
  lang: Language;
  initialTab?: 'terms' | 'privacy' | 'cancellation';
  settings: PlatformSettings;
}) {
  const t = TRANSLATIONS[lang];
  const [tab, setTab] = useState<'terms' | 'privacy' | 'cancellation'>(initialTab);

  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="inline-flex items-center p-1 bg-white rounded-full border border-sky-100 shadow-sm mb-6">
        {(
          [
            ['terms', t.footer.terms],
            ['privacy', t.footer.privacy],
            ['cancellation', t.footer.cancellation],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer whitespace-nowrap ${
              tab === key ? 'bg-[#0066CC] text-white' : 'text-slate-600 hover:text-[#0B2D48]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-sky-100 shadow-sm space-y-4 text-sm text-slate-700 leading-relaxed">
        {tab === 'terms' && (
          <>
            <h1 className="text-2xl font-extrabold text-[#0B2D48]">{t.footer.terms}</h1>
            <p>
              {lang === 'id'
                ? 'Setiap pemesanan memiliki kode referensi unik dan batas waktu pembayaran manual. Kuota tidak dianggap terkonfirmasi sebelum server memvalidasi ketersediaan dan pembayaran diverifikasi admin.'
                : 'Every booking receives a unique reference code and manual payment deadline. Seats are only confirmed after server quota validation and admin payment verification.'}
            </p>
            <p>
              {lang === 'id'
                ? `Komisi standar platform untuk mitra operator/agen adalah ${settings.defaultCommissionRatePercent}% dari nilai dasar paket sebelum biaya tambahan dan refund.`
                : `Default platform commission for partner operators/agents is ${settings.defaultCommissionRatePercent}% of base package price prior to additional fees and refunds.`}
            </p>
          </>
        )}
        {tab === 'privacy' && (
          <>
            <h1 className="text-2xl font-extrabold text-[#0B2D48]">{t.footer.privacy}</h1>
            <p>
              {lang === 'id'
                ? 'Platform hanya mengumpulkan data minimum yang diperlukan untuk keperluan pemesanan dan operasional perjalanan. Bukti transfer dan dokumen identitas dibatasi aksesnya hanya untuk petugas berwenang dan tidak dibagikan kepada operator lain.'
                : 'We collect only the minimum data needed to fulfill bookings. Transfer proofs and verification documents are strictly restricted to authorized personnel and never exposed to unrelated operators.'}
            </p>
          </>
        )}
        {tab === 'cancellation' && (
          <>
            <h1 className="text-2xl font-extrabold text-[#0B2D48]">{t.footer.cancellation}</h1>
            <p>{settings.defaultCancellationPolicy[lang]}</p>
            <p>
              {lang === 'id'
                ? 'Setiap pembatalan atau refund akan otomatis membalikkan status komisi terkait dan tercatat dalam audit log sistem.'
                : 'Every cancellation or refund automatically reverses the associated commission record and logs an audit entry.'}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
