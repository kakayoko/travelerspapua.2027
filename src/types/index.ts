export type Language = 'id' | 'en';

export type UserRole = 'customer' | 'operator' | 'admin' | 'super_admin';

export type TripType = 'open_trip' | 'private_trip';

export type BookingStatus =
  | 'draft'
  | 'pending_payment'
  | 'payment_review'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'rejected'
  | 'refund_pending'
  | 'refunded';

export type PaymentStatus =
  | 'unpaid'
  | 'proof_uploaded'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'refund_pending'
  | 'refunded';

export type CommissionStatus = 'pending' | 'approved' | 'payable' | 'paid' | 'reversed';

export type OperatorStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export interface BilingualText {
  id: string;
  en: string;
}

export interface User {
  id: number;
  name: string;
  username?: string;
  email: string;
  phone: string;
  role: UserRole;
  operatorId?: number;
  avatarInitials: string;
  passwordHash?: string;
  passwordSalt?: string;
  createdAt: string;
}

export interface PapuaProvince {
  id: string;
  name: string;
  capital: string;
  center: [number, number];
}

export interface Destination {
  id: number;
  slug: string;
  name: string;
  tagline: BilingualText;
  provinceId: string;
  provinceName: string;
  regency: string;
  category: 'marine' | 'highland' | 'culture' | 'wildlife' | 'island';
  durationHint: string;
  priceFrom: number;
  description: BilingualText;
  activities: BilingualText[];
  bestTimeToVisit: BilingualText;
  essentialInfo: BilingualText;
  coordinates: [number, number];
  imageUrl: string | null;
  imageFallbackTheme: 'wamena' | 'ocean' | 'forest' | 'coast';
  gallery: string[];
  featured: boolean;
}

export interface Operator {
  id: number;
  userId?: number;
  name: string;
  slug: string;
  contactName: string;
  email: string;
  phone: string;
  regions: string[];
  description: BilingualText;
  verified: boolean;
  status: OperatorStatus;
  activePackageCount: number;
  rating: number;
  tripsCompleted: number;
  commissionRatePercent: number;
  verificationDocName?: string;
  createdAt: string;
}

export interface PackageSchedule {
  id: number;
  packageId: number;
  departureDate: string;
  returnDate: string;
  priceOverride?: number;
  quotaTotal: number;
  quotaBooked: number;
  status: 'open' | 'almost_full' | 'full' | 'closed';
}

export interface ItineraryDay {
  day: number;
  title: BilingualText;
  description: BilingualText;
}

export interface TourPackage {
  id: number;
  slug: string;
  destinationId: number;
  operatorId: number;
  tripType: TripType;
  title: BilingualText;
  summary: BilingualText;
  durationDays: number;
  durationNights: number;
  pricePerPax: number;
  serviceFeePerPax: number;
  discountPerPax: number;
  minGuests: number;
  maxGuests: number;
  meetingPoint: BilingualText;
  cancellationPolicy: BilingualText;
  itinerary: ItineraryDay[];
  inclusions: BilingualText[];
  exclusions: BilingualText[];
  imageUrl: string | null;
  imageFallbackTheme: 'wamena' | 'ocean' | 'forest' | 'coast';
  featured: boolean;
  published: boolean;
  schedules: PackageSchedule[];
}

export interface BookingPassenger {
  fullName: string;
  idNumber?: string;
  phone?: string;
}

export interface PaymentProof {
  id: number;
  bookingCode: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  previewDataUrl: string;
  uploadedAt: string;
  transferAmount: number;
  bankName: string;
  senderName: string;
  notes?: string;
  reviewNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface CancellationRequest {
  reason: string;
  requestedAt: string;
  refundAmount: number;
  status: 'pending' | 'approved' | 'rejected' | 'refunded';
  processedBy?: string;
  processedAt?: string;
  note?: string;
}

export interface Booking {
  id: number;
  code: string;
  packageId: number;
  scheduleId: number;
  operatorId: number;
  customerId: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  guests: number;
  passengers: BookingPassenger[];
  notes: string;
  subtotal: number;
  serviceFeeTotal: number;
  discountTotal: number;
  grandTotal: number;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
  paymentProof?: PaymentProof;
  cancellation?: CancellationRequest;
  acceptedTerms: boolean;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
}

export interface Commission {
  id: number;
  bookingCode: string;
  operatorId: number;
  baseAmount: number;
  ratePercent: number;
  commissionAmount: number;
  status: CommissionStatus;
  updatedAt: string;
  note?: string;
}

export interface Article {
  id: number;
  slug: string;
  title: BilingualText;
  excerpt: BilingualText;
  content: BilingualText;
  category: BilingualText;
  author: string;
  publishedAt: string;
  readTimeMin: number;
  imageUrl: string | null;
  imageFallbackTheme: 'wamena' | 'ocean' | 'forest' | 'coast';
}

export interface FaqItem {
  id: number;
  category: BilingualText;
  question: BilingualText;
  answer: BilingualText;
}

export interface AuditLog {
  id: number;
  actorName: string;
  actorRole: UserRole | 'system';
  action: string;
  entityType:
    | 'booking'
    | 'payment'
    | 'operator'
    | 'package'
    | 'commission'
    | 'settings'
    | 'destination'
    | 'article'
    | 'faq'
    | 'user'
    | 'cms';
  entityRef: string;
  detail: string;
  createdAt: string;
}

export interface BankAccountSetting {
  id: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  isDemo: boolean;
}

export interface HeroContentSettings {
  kicker: BilingualText;
  titleTop: BilingualText;
  titleHighlight: BilingualText;
  subtitle: BilingualText;
  scriptAccent: BilingualText;
}

export interface CtaBannerSettings {
  script: BilingualText;
  sub: BilingualText;
}

export interface PlatformSettings {
  platformName: string;
  logoUrl?: string | null;
  heroImageUrl?: string | null;
  footerImageUrl?: string | null;
  heroContent?: HeroContentSettings;
  ctaBanner?: CtaBannerSettings;
  whatsappNumber: string;
  supportEmail: string;
  address: string;
  instagramHandle: string;
  defaultCommissionRatePercent: number;
  paymentDeadlineHours: number;
  defaultCancellationPolicy: BilingualText;
  bankAccounts: BankAccountSetting[];
}

export interface ContactSubmission {
  id: number;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
}

export type AppRoute =
  | { page: 'home' }
  | { page: 'destinations'; provinceId?: string; openMap?: boolean }
  | { page: 'destination-detail'; slug: string }
  | { page: 'packages'; tripType?: TripType | 'all'; destinationSlug?: string; date?: string; query?: string }
  | { page: 'package-detail'; slug: string }
  | { page: 'speedboat' }
  | { page: 'about' }
  | { page: 'blog'; slug?: string }
  | { page: 'faq' }
  | { page: 'contact' }
  | { page: 'policies'; tab?: 'terms' | 'privacy' | 'cancellation' }
  | { page: 'dashboard'; tab?: string; bookingCode?: string };
