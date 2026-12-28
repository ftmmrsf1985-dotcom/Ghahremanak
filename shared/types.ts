export type OrderStatus =
  | 'submitted'
  | 'pending_review'
  | 'needs_info'
  | 'awaiting_customer_approval'
  | 'approved'
  | 'in_production'
  | 'ready_for_review'
  | 'completed'
  | 'cancelled';

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; description: string; colorClass: string; stepIndex: number }
> = {
  submitted: {
    label: 'ثبت‌شده',
    description: 'درخواست شما در سامانه ثبت شده و در صف بررسی است.',
    colorClass: 'text-[#082972] bg-[#082972]/8',
    stepIndex: 0,
  },
  pending_review: {
    label: 'در انتظار بررسی',
    description: 'تیم قصه‌پردازی قهرمانک در حال بررسی جزئیات سفارش شماست.',
    colorClass: 'text-[#b57400] bg-[#f6b022]/18',
    stepIndex: 1,
  },
  needs_info: {
    label: 'نیازمند تکمیل اطلاعات',
    description: 'برای ادامه، تیم ما برای دریافت جزئیات بیشتر با شما تماس می‌گیرد.',
    colorClass: 'text-[#c93c32] bg-[#ea5449]/12',
    stepIndex: 2,
  },
  awaiting_customer_approval: {
    label: 'در انتظار تأیید مشتری',
    description: 'برآورد هزینه و طرح اولیه آماده است و منتظر تأیید شما هستیم.',
    colorClass: 'text-[#0d7370] bg-[#1fb4b0]/15',
    stepIndex: 3,
  },
  approved: {
    label: 'تأییدشده',
    description: 'سفارش شما تأیید شده و برای ورود به مرحله تولید برنامه‌ریزی شده است.',
    colorClass: 'text-[#0d7370] bg-[#1fb4b0]/15',
    stepIndex: 4,
  },
  in_production: {
    label: 'در حال تولید',
    description: 'تصویرسازی، داستان‌نویسی و تولید اثر اختصاصی فرزند شما آغاز شده است.',
    colorClass: 'text-[#082972] bg-[#082972]/10',
    stepIndex: 5,
  },
  ready_for_review: {
    label: 'آماده بررسی',
    description: 'نسخه پیش‌نمایش آماده است و جهت بررسی با شما هماهنگ می‌شود.',
    colorClass: 'text-[#b57400] bg-[#f6b022]/20',
    stepIndex: 6,
  },
  completed: {
    label: 'تکمیل‌شده',
    description: 'اثر اختصاصی فرزند شما تکمیل و تحویل داده شده است.',
    colorClass: 'text-[#0b6645] bg-[#10b981]/15',
    stepIndex: 7,
  },
  cancelled: {
    label: 'لغوشده',
    description: 'این سفارش لغو شده است. در صورت نیاز می‌توانید دوباره با ما تماس بگیرید.',
    colorClass: 'text-[#6b7280] bg-[#6b7280]/12',
    stepIndex: -1,
  },
};

export type AdminPermission =
  | 'orders'
  | 'products'
  | 'showcase'
  | 'videos'
  | 'content'
  | 'socials'
  | 'messages'
  | 'users';

export const ALL_PERMISSIONS: AdminPermission[] = [
  'orders',
  'products',
  'showcase',
  'videos',
  'content',
  'socials',
  'messages',
  'users',
];

export interface PublicUser {
  id: string;
  username: string;
  displayName: string;
  role: 'admin' | 'operator';
  permissions: AdminPermission[];
  active: boolean;
  createdAt: string;
  lastLoginAt?: string;
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  description: string;
  features: string[];
  productionProcess: string;
  imageUrl: string;
  requiresScenes: boolean;
  active: boolean;
  sortOrder: number;
  updatedAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  scope: 'showcase' | 'world' | 'both';
  sortOrder: number;
}

export interface ShowcaseItem {
  id: string;
  slug: string;
  title: string;
  categoryId: string;
  contentType: 'animation' | 'pdf';
  coverImage: string;
  summary: string;
  description: string;
  moralLesson: string;
  ageRange: string;
  videoUrl?: string;
  pdfUrl?: string;
  pdfPages?: string[];
  galleryImages?: string[];
  durationLabel?: string;
  pageCount?: number;
  published: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface VideoItem {
  id: string;
  title: string;
  description: string;
  coverImage: string;
  sourceType: 'uploaded' | 'external_link';
  videoUrl: string;
  durationLabel?: string;
  published: boolean;
  createdAt: string;
}

export interface WorldPost {
  id: string;
  slug: string;
  title: string;
  categoryId: string;
  excerpt: string;
  body: string;
  coverImage: string;
  ageRange: string;
  published: boolean;
  createdAt: string;
}

export interface OrderFileRecord {
  id: string;
  orderId: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  sizeBytes: number;
  kind: 'child_reference' | 'artwork' | 'attachment';
  uploadedAt: string;
}

export interface OrderStatusHistoryItem {
  id: string;
  orderId: string;
  status: OrderStatus;
  note: string;
  changedBy: string;
  changedAt: string;
  publicVisible: boolean;
}

export interface OrderRecord {
  id: string;
  trackingCode: string;
  productId: string;
  productTitle: string;
  parentName: string;
  phone: string;
  city: string;
  preferredContact: 'eitaa' | 'phone' | 'sms';
  childName: string;
  childAge: string;
  childInterests: string;
  characterTraits: string;
  parentNotes: string;
  storyTopic: string;
  sceneCount: string;
  approxDuration: string;
  storyStyle: string;
  moralMessage: string;
  specialRequests: string;
  needsGuidance: boolean;
  parentalConsentAccepted: boolean;
  parentalConsentAt: string;
  status: OrderStatus;
  proposedPrice: string;
  priceDescription: string;
  priceVisibleToCustomer: boolean;
  internalNotes: string;
  coordinationResult: string;
  importantDates: string;
  files: OrderFileRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface PublicOrderTrackingResult {
  trackingCode: string;
  productTitle: string;
  status: OrderStatus;
  statusLabel: string;
  statusDescription: string;
  proposedPrice?: string;
  priceDescription?: string;
  importantDates?: string;
  createdAt: string;
  updatedAt: string;
  history: Array<{
    status: OrderStatus;
    label: string;
    note: string;
    changedAt: string;
  }>;
}

export interface ContactMessage {
  id: string;
  name: string;
  phone: string;
  subject: string;
  body: string;
  kind: 'contact' | 'deletion_request';
  trackingCode?: string;
  read: boolean;
  createdAt: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  sortOrder: number;
  published: boolean;
}

export interface SocialLink {
  id: 'eitaa' | 'bale' | 'rubika';
  label: string;
  handle: string;
  url: string;
  active: boolean;
}

export interface SiteSettings {
  brandName: string;
  brandNameEn: string;
  slogan: string;
  logoUrl: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroBannerImage: string;
  aboutIntro: string;
  aboutStory: string;
  aboutMission: string;
  aboutValues: string[];
  pricingNotice: string;
  contactPhone: string;
  contactPhoneDisplay: string;
  contactIntro: string;
  announcementBanner: string;
  announcementActive: boolean;
  socials: SocialLink[];
  privacyNoticeShort: string;
  storageNotice: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt: string;
}

export interface BootstrapData {
  settings: SiteSettings;
  products: Product[];
  categories: Category[];
  showcase: ShowcaseItem[];
  worldPosts: WorldPost[];
  videos: VideoItem[];
  faqs: FaqItem[];
}
