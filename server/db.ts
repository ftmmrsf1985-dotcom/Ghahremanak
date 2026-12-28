import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  AdminPermission,
  AuditLog,
  Category,
  ContactMessage,
  FaqItem,
  OrderRecord,
  OrderStatusHistoryItem,
  Product,
  PublicUser,
  ShowcaseItem,
  SiteSettings,
  VideoItem,
  WorldPost,
} from '../shared/types.ts';

export interface StoredUser extends PublicUser {
  passwordHash: string;
}

export interface StoredSession {
  tokenHash: string;
  userId: string;
  createdAt: number;
  expiresAt: number;
}

export interface DatabaseSchema {
  version: number;
  users: StoredUser[];
  sessions: StoredSession[];
  products: Product[];
  categories: Category[];
  showcase: ShowcaseItem[];
  videos: VideoItem[];
  worldPosts: WorldPost[];
  orders: OrderRecord[];
  orderStatusHistory: OrderStatusHistoryItem[];
  messages: ContactMessage[];
  faqs: FaqItem[];
  settings: SiteSettings;
  auditLogs: AuditLog[];
}

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const DB_PATH = path.resolve(DATA_DIR, 'ghahremanak-db.json');
export const PRIVATE_UPLOADS_DIR = path.resolve(process.cwd(), 'private_uploads');
export const PUBLIC_UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');

for (const dir of [DATA_DIR, PRIVATE_UPLOADS_DIR, PUBLIC_UPLOADS_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

function createInitialData(): DatabaseSchema {
  const now = new Date().toISOString();
  const deerPages = Array.from({ length: 12 }, (_, i) => `/assets/storybooks/deer/page-${String(i + 1).padStart(2, '0')}.jpg`);
  const yaldaPages = Array.from({ length: 9 }, (_, i) => `/assets/storybooks/yalda/page-${String(i + 1).padStart(2, '0')}.jpg`);

  return {
    version: 1,
    users: [],
    sessions: [],
    products: [
      {
        id: 'prod-animation',
        slug: 'custom-animation',
        title: 'انیمیشن اختصاصی',
        shortDescription: 'تولید انیمیشن کودکانه اختصاصی با نام، چهره و دنیای موردعلاقه فرزند شما.',
        description:
          'در این محصول، فرزند شما قهرمان اصلی یک انیمیشن گرم و خیال‌انگیز می‌شود. فیلم‌نامه، طراحی شخصیت، صداگذاری فارسی و موسیقی با توجه به سن، علایق و پیام تربیتی مدنظر والدین ساخته می‌شود.',
        features: [
          'طراحی شخصیت اختصاصی الهام‌گرفته از کودک شما',
          'فیلم‌نامه‌سازی ویژه با محوریت ارزش‌های اخلاقی و تربیتی',
          'صداگذاری فارسی گرم، روان و مناسب گروه سنی کودک',
          'تحویل فایل باکیفیت مناسب نمایش در موبایل و تلویزیون',
        ],
        productionProcess:
          '۱. بررسی فرم سفارش و هماهنگی ایده داستان · ۲. تأیید سناریو و برآورد هزینه · ۳. طراحی فضا و شخصیت‌ها · ۴. تولید انیمیشن، صداگذاری و تحویل نهایی',
        imageUrl: '/assets/aistudio/Screenshot_____-__-__-__-__-__-____ir.eitaa.messenger-edit_e0eac5c1.jpg',
        requiresScenes: true,
        active: true,
        sortOrder: 1,
        updatedAt: now,
      },
      {
        id: 'prod-pdf',
        slug: 'illustrated-pdf',
        title: 'PDF تصویری',
        shortDescription: 'کتابچه داستان تصویری اختصاصی در قالب فایل PDF باکیفیت، مناسب خواندن و چاپ.',
        description:
          'یک کتابچه قصه مصور و ماندگار که فرزند شما را در مرکز یک ماجرای شیرین قرار می‌دهد. هر صفحه با تصویرسازی اختصاصی، متن خوانای فارسی و صفحه فعالیت یا رنگ‌آمیزی طراحی می‌شود.',
        features: [
          'تصویرسازی اختصاصی و هماهنگ با فرهنگ ایرانی',
          'نگارش روان و متناسب با سطح درک کودک',
          'امکان افزودن صفحه پرسش تعاملی یا رنگ‌آمیزی',
          'فایل PDF باکیفیت برای مطالعه در تبلت، موبایل و چاپ',
        ],
        productionProcess:
          '۱. دریافت مشخصات کودک و موضوع دلخواه · ۲. نوشتن متن قصه و تأیید والدین · ۳. تصویرسازی صفحات و صفحه‌آرایی فارسی · ۴. تحویل فایل نهایی PDF',
        imageUrl: '/assets/aistudio/IMG_________________5111b563.jpg',
        requiresScenes: false,
        active: true,
        sortOrder: 2,
        updatedAt: now,
      },
      {
        id: 'prod-bundle',
        slug: 'combined-bundle',
        title: 'بسته ترکیبی',
        shortDescription: 'ترکیب انیمیشن اختصاصی و کتابچه PDF تصویری از یک ماجرای واحد و به‌یادماندنی.',
        description:
          'اگر می‌خواهید فرزندتان هم داستان خودش را تماشا کند و هم کتابچه آن را در کنار شما ورق بزند، بسته ترکیبی بهترین انتخاب است. شخصیت و دنیای داستان در هر دو اثر به‌صورت یکپارچه طراحی می‌شوند.',
        features: [
          'هماهنگی کامل شخصیت‌ها و فضای بصری بین انیمیشن و کتابچه',
          'تولید هم‌زمان ویدئوی انیمیشن اختصاصی و PDF مصور',
          'امکان طراحی هدیه برای تولد، یلدا، نوروز و مناسبت‌های مدرسه',
          'همراهی و مشاوره گام‌به‌گام با والدین تا تأیید نهایی',
        ],
        productionProcess:
          '۱. مشاوره و جمع‌بندی ایده مشترک · ۲. تأیید سناریو و برآورد هزینه · ۳. تصویرسازی کتابچه و تولید انیمیشن به‌صورت هماهنگ · ۴. بررسی و تحویل کامل بسته',
        imageUrl: '/assets/aistudio/IMG_20261227_122713_168_f1cd462c.jpg',
        requiresScenes: true,
        active: true,
        sortOrder: 3,
        updatedAt: now,
      },
    ],
    categories: [
      { id: 'cat-animation', slug: 'animations', name: 'انیمیشن‌های کودکانه', scope: 'both', sortOrder: 1 },
      { id: 'cat-stories', slug: 'stories', name: 'داستان‌های تصویری', scope: 'both', sortOrder: 2 },
      { id: 'cat-moral', slug: 'moral-values', name: 'مفاهیم اخلاقی و تربیتی', scope: 'both', sortOrder: 3 },
      { id: 'cat-characters', slug: 'characters', name: 'شخصیت‌های قهرمانک', scope: 'world', sortOrder: 4 },
      { id: 'cat-cultural', slug: 'cultural', name: 'مناسبت‌ها و فرهنگ ایرانی', scope: 'both', sortOrder: 5 },
    ],
    showcase: [
      {
        id: 'show-fandoghi',
        slug: 'fandoghi-big-mission',
        title: 'ماجرای بزرگ فندوقی',
        categoryId: 'cat-animation',
        contentType: 'animation',
        coverImage: '/assets/aistudio/Screenshot_____-__-__-__-__-__-____ir.eitaa.messenger-edit_e0eac5c1.jpg',
        summary: 'انیمیشن کودکانه درباره فندوقی که می‌خواهد کار بزرگی انجام دهد و در راه به دیگران کمک می‌کند.',
        description:
          'فندوقی از ننه‌جان می‌پرسد چطور می‌تواند یک کار خیلی بزرگ انجام دهد. در مسیرش، با درخت سیب تشنه‌ای روبه‌رو می‌شود و با خلاقیت و کمک‌کردن، یاد می‌گیرد قهرمانی واقعی از کارهای مهربانانه کوچک شروع می‌شود.',
        moralLesson: 'مهربانی، مسئولیت‌پذیری و کمک به دیگران',
        ageRange: '۳ تا ۸ سال',
        videoUrl: '/assets/aistudio/1_32604275262_9b3811a3.mp4',
        durationLabel: '۰۱:۳۲',
        published: true,
        sortOrder: 1,
        createdAt: now,
      },
      {
        id: 'show-deer-story',
        slug: 'deer-and-imam-reza',
        title: 'داستان آهو و امام رضا (ع)',
        categoryId: 'cat-moral',
        contentType: 'pdf',
        coverImage: '/assets/aistudio/IMG_20261227_122713_168_f1cd462c.jpg',
        summary: 'روایت آهو کوچولو برای فاطمه و نرجس همراه با پرسش‌های تعاملی و صفحه رنگ‌آمیزی.',
        description:
          'این کتابچه PDF تصویری ۱۲ صفحه‌ای، داستان مهربانی و ضامن آهو شدن امام رضا (ع) را از زبان یک آهوی کوچولو برای فاطمه و نرجس روایت می‌کند. در پایان داستان نیز بخش «وقت پرسش» و صفحه اختصاصی رنگ‌آمیزی قرار دارد.',
        moralLesson: 'مهربانی با حیوانات و کمک به نیازمندان',
        ageRange: '۳ تا ۹ سال',
        pdfUrl: '/assets/aistudio/1_32398060966__3__725a72f4.pdf',
        pdfPages: deerPages,
        pageCount: 12,
        published: true,
        sortOrder: 2,
        createdAt: now,
      },
      {
        id: 'show-yalda-watermelon',
        slug: 'happy-watermelon-yalda',
        title: 'قهرمانک و هندوانه‌ی خوش‌خنده',
        categoryId: 'cat-cultural',
        contentType: 'pdf',
        coverImage: '/assets/aistudio/IMG_________________5111b563.jpg',
        summary: 'قصه‌ی شیرین فاطمه در شب یلدا درباره راست‌گویی، امانت‌داری و جمع گرم خانواده.',
        description:
          'در غروب شب یلدا، فاطمه به همراه پدرش برای خرید به بازار می‌رود و با هندوانه‌ای بازیگوش و خندان آشنا می‌شود. این کتابچه ۹ صفحه‌ای با فضای صمیمی شب یلدا و کرسی مادربزرگ، ارزش راست‌گویی را به شکلی شیرین و کودکانه آموزش می‌دهد.',
        moralLesson: 'راست‌گویی، امانت‌داری و احترام در خانواده',
        ageRange: '۴ تا ۱۰ سال',
        pdfUrl: '/assets/aistudio/Fatemeh-Yalda-Storybook-Revised__2__545e0a66.pdf',
        pdfPages: yaldaPages,
        pageCount: 9,
        published: true,
        sortOrder: 3,
        createdAt: now,
      },
    ],
    videos: [
      {
        id: 'vid-fandoghi',
        title: 'ماجرای بزرگ فندوقی (نمونه انیمیشن اختصاصی)',
        description: 'قسمت اول از ماجراهای فندوقی در حیاط ایرانی همراه با ننه‌جان، درخت سیب و خرگوش.',
        coverImage: '/assets/aistudio/Screenshot_____-__-__-__-__-__-____ir.eitaa.messenger-edit_e0eac5c1.jpg',
        sourceType: 'uploaded',
        videoUrl: '/assets/aistudio/1_32604275262_9b3811a3.mp4',
        durationLabel: '۰۱:۳۲',
        published: true,
        createdAt: now,
      },
    ],
    worldPosts: [
      {
        id: 'world-fandoghi',
        slug: 'meet-fandoghi',
        title: 'آشنایی با فندوقی؛ پسربچه کنجکاو حیاط ننه‌جان',
        categoryId: 'cat-characters',
        excerpt: 'فندوقی همیشه دنبال یک کار بزرگ است و کم‌کم کشف می‌کند کمک به دیگران بزرگ‌ترین قهرمانی است.',
        body: 'فندوقی یکی از شخصیت‌های محبوب دنیای قهرمانک است؛ پسربچه‌ای شاد، کنجکاو و خوش‌قلب با لباس نارنجی و شال سبز که در یک حیاط باصفای ایرانی در کنار ننه‌جان زندگی می‌کند.\n\nدر داستان‌های فندوقی، کودکان بدون شنیدن نصیحت مستقیم می‌بینند که مسئولیت‌پذیری، دانه دادن به جوجه‌ها، نجات درخت تشنه و کمک به دوستان، همان کارهای بزرگی است که یک قهرمان واقعی انجام می‌دهد.',
        coverImage: '/assets/aistudio/Screenshot_____-__-__-__-__-__-____ir.eitaa.messenger-edit_e0eac5c1.jpg',
        ageRange: '۳ تا ۸ سال',
        published: true,
        createdAt: now,
      },
      {
        id: 'world-honesty-yalda',
        slug: 'honesty-through-stories',
        title: 'چگونه راست‌گویی را با قصه به کودکان آموزش دهیم؟',
        categoryId: 'cat-moral',
        excerpt: 'تجربه‌ی «هندوانه‌ی خوش‌خنده» نشان می‌دهد کودک وقتی خودش در موقعیت انتخاب قرار می‌گیرد، ارزش حقیقت را بهتر حس می‌کند.',
        body: 'وقتی پیام‌های اخلاقی در قالب یک قصه پرهیجان و با حضور شخصیت‌های دوست‌داشتنی روایت شوند، کودک به جای احساس اجبار، با قهرمان داستان همذات‌پنداری می‌کند.\n\nدر کتابچه «قهرمانک و هندوانه‌ی خوش‌خنده»، فاطمه در بازار یلدا با موقعیت واقعیِ باقی‌پول اشتباهی روبه‌رو می‌شود و در کنار هندوانه خندان، انتخابی قهرمانانه انجام می‌دهد. پایان گرم دور کرسی مادربزرگ به کودک یادآوری می‌کند که راست‌گویی دل را سبک و شیرین می‌کند.',
        coverImage: '/assets/aistudio/IMG_________________5111b563.jpg',
        ageRange: '۴ تا ۱۰ سال',
        published: true,
        createdAt: now,
      },
      {
        id: 'world-kindness-deer',
        slug: 'kindness-and-coloring-activity',
        title: 'مهربانی با حیوانات و طبیعت؛ از داستان تا رنگ‌آمیزی',
        categoryId: 'cat-stories',
        excerpt: 'همراه کردن یک صفحه فعالیت و رنگ‌آمیزی با قصه، باعث ماندگاری بیشتر مفهوم مهربانی در ذهن کودک می‌شود.',
        body: 'در کتابچه «داستان آهو و امام رضا (ع)»، آهوی کوچولو ماجرای خود را مستقیماً برای فاطمه و نرجس تعریف می‌کند. پس از پایان روایت، سه پرسش ساده برای گفت‌وگوی والدین با کودک و یک صفحه رنگ‌آمیزی سیاه‌وسفید گنجانده شده است.\n\nاین ترکیبِ قصه‌خوانی، گفت‌وگو و فعالیت هنری به کودکان کمک می‌کند مهربانی و یاری رساندن به دیگران را بهتر به خاطر بسپارند.',
        coverImage: '/assets/aistudio/IMG_20261227_122713_168_f1cd462c.jpg',
        ageRange: '۳ تا ۹ سال',
        published: true,
        createdAt: now,
      },
    ],
    orders: [],
    orderStatusHistory: [],
    messages: [],
    faqs: [
      {
        id: 'faq-1',
        question: 'هزینه تولید انیمیشن یا PDF تصویری اختصاصی چقدر است؟',
        answer:
          'هزینه تولید هر سفارش با توجه به جزئیات پروژه، تعداد سکانس‌های موردنظر و زمان موردنیاز برای تولید محاسبه می‌شود. پس از بررسی درخواست شما، هزینه نهایی به‌صورت شفاف به شما اعلام خواهد شد و هیچ پرداختی بدون تأیید شما انجام نمی‌شود.',
        sortOrder: 1,
        published: true,
      },
      {
        id: 'faq-2',
        question: 'آیا تصاویر فرزند من به‌صورت عمومی در سایت منتشر می‌شوند؟',
        answer:
          'خیر. حریم خصوصی کودکان خط قرمز قهرمانک است. تصاویر مرجع فقط پس از رضایت صریح والد یا سرپرست قانونی دریافت می‌شوند، در فضای خصوصی نگهداری می‌گردند و هرگز در تماشاخانه یا صفحات عمومی سایت نمایش داده نمی‌شوند.',
        sortOrder: 2,
        published: true,
      },
      {
        id: 'faq-3',
        question: 'اگر ایده دقیقی برای داستان نداشته باشم چه کار کنم؟',
        answer:
          'در مرحله ثبت سفارش می‌توانید گزینه «نیاز به راهنمایی دارم» را انتخاب کنید. تیم قصه‌پردازی قهرمانک بر اساس سن، علایق و مفهوم تربیتی دلخواه شما، پیشنهادهای داستان را ارائه خواهد داد.',
        sortOrder: 3,
        published: true,
      },
      {
        id: 'faq-4',
        question: 'آیا نمونه‌کارهای بخش تماشاخانه قابل سفارش مجدد هستند؟',
        answer:
          'خیر. آثار قرارگرفته در تماشاخانه قهرمانک رایگان هستند و صرفاً برای آشنایی والدین با کیفیت و سبک هنری ما نمایش داده می‌شوند. هر سفارش اختصاصی به‌طور مستقل برای فرزند شما خلق می‌شود.',
        sortOrder: 4,
        published: true,
      },
      {
        id: 'faq-5',
        question: 'مدارس و مراکز آموزشی هم می‌توانند سفارش ثبت کنند؟',
        answer:
          'بله. مدارس، پیش‌دبستانی‌ها و مراکز فرهنگی می‌توانند از طریق فرم تماس یا سامانه سفارش اختصاصی برای تولید داستان‌های مناسبتی و تربیتی با قهرمانک هماهنگ کنند.',
        sortOrder: 5,
        published: true,
      },
    ],
    settings: {
      brandName: 'قهرمانک',
      brandNameEn: 'GHAHREMANAK',
      slogan: 'داستان تو، قهرمانی تو!',
      logoUrl: '/assets/aistudio/IMG_20261227_161431_483_5355f88c.jpg',
      heroTitle: 'قهرمان داستان خودت باش!',
      heroSubtitle:
        'در قهرمانک، قصه‌ها فقط برای تماشا کردن نیستند؛ اینجا هر کودک می‌تواند قهرمان یک ماجرای شگفت‌انگیز باشد. ما داستان‌ها و انیمیشن‌های اختصاصی می‌سازیم تا لحظه‌هایی فراموش‌نشدنی برای کودکان خلق کنیم.',
      heroPrimaryCta: 'ساخت داستان اختصاصی فرزندم',
      heroSecondaryCta: 'تماشای نمونه‌کارها',
      heroBannerImage: '/assets/aistudio/IMG_________________5111b563.jpg',
      aboutIntro:
        'قهرمانک یک استودیوی ایرانی تولید داستان، کتابچه مصور و انیمیشن اختصاصی کودکانه است که با عشق به خیال‌پردازی و فرهنگ اصیل ایرانی شکل گرفته است.',
      aboutStory:
        'باور ما در قهرمانک ساده است: وقتی کودک خودش را در مرکز یک قصه گرم و شنیدنی می‌بیند، مفاهیم ارزشمندی مثل مهربانی، راست‌گویی، همکاری و مسئولیت‌پذیری را نه به‌عنوان یک نصیحت، بلکه به‌عنوان تجربه‌ای شیرین و به‌یادماندنی در دل خود جای می‌دهد.',
      aboutMission:
        'آفرینش محتوای تصویری مستقل، خلاقانه و منطبق با ارزش‌های خانواده‌های ایرانی که به والدین و مدارس کمک می‌کند لحظه‌هایی آموزنده و شاد برای کودکان بسازند.',
      aboutValues: [
        'استقلال هویت بصری و الهام از فرهنگ گرم ایرانی',
        'حفظ کامل حریم خصوصی و امنیت داده‌های کودکان',
        'آموزش غیرمستقیم مفاهیم اخلاقی و تربیتی در قالب سرگرمی',
        'همراهی صادقانه و شفاف با والدین از ایده تا تحویل نهایی',
      ],
      pricingNotice:
        'هزینه تولید هر سفارش با توجه به جزئیات پروژه، تعداد سکانس‌های موردنظر و زمان موردنیاز برای تولید محاسبه می‌شود. پس از بررسی درخواست، هزینه نهایی به شما اعلام خواهد شد.',
      contactPhone: '09931124620',
      contactPhoneDisplay: '۰۹۹۳۱۱۲۴۶۲۰',
      contactIntro:
        'برای مشاوره رایگان پیش از ثبت سفارش، هماهنگی پروژه‌های مدارس یا طرح پرسش درباره سفارش‌های ثبت‌شده، می‌توانید از راه‌های زیر با ما در ارتباط باشید.',
      announcementBanner: '',
      announcementActive: false,
      socials: [
        {
          id: 'eitaa',
          label: 'کانال ایتا',
          handle: '@Ghahremanak',
          url: 'https://eitaa.com/Ghahremanak',
          active: true,
        },
        {
          id: 'bale',
          label: 'بله',
          handle: 'به‌زودی',
          url: '',
          active: false,
        },
        {
          id: 'rubika',
          label: 'روبیکا',
          handle: 'به‌زودی',
          url: '',
          active: false,
        },
      ],
      privacyNoticeShort:
        'تصاویر ارسالی کودک فقط پس از رضایت صریح والد یا سرپرست قانونی دریافت می‌شوند، در فضای محافظت‌شده نگهداری می‌گردند و هیچ‌گاه به‌صورت عمومی منتشر نخواهند شد.',
      storageNotice:
        'ذخیره‌سازی اطلاعات در فایل محلی سرور انجام می‌شود؛ برای نگهداری بلندمدت ویدئوهای حجیم، استفاده از لینک ویدئو در میزبانی رایگان و گرفتن فایل پشتیبان دوره‌ای از پنل مدیریت توصیه می‌شود.',
    },
    auditLogs: [],
  };
}

let memoryDb: DatabaseSchema | null = null;
let writeQueue: Promise<void> = Promise.resolve();

function loadDb(): DatabaseSchema {
  if (memoryDb) return memoryDb;
  if (fs.existsSync(DB_PATH)) {
    try {
      const raw = fs.readFileSync(DB_PATH, 'utf8');
      const parsed = JSON.parse(raw) as DatabaseSchema;
      memoryDb = parsed;
      return memoryDb;
    } catch {
      const backupPath = `${DB_PATH}.corrupt-${Date.now()}`;
      try {
        fs.copyFileSync(DB_PATH, backupPath);
      } catch {
        // Ignore backup error on recovery
      }
    }
  }
  const initial = createInitialData();
  saveDbSync(initial);
  memoryDb = initial;
  return memoryDb;
}

function saveDbSync(data: DatabaseSchema): void {
  const tmpPath = `${DB_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function getDb(): DatabaseSchema {
  return loadDb();
}

export async function mutateDb<T>(mutator: (db: DatabaseSchema) => T | Promise<T>): Promise<T> {
  let result!: T;
  const run = async () => {
    const db = loadDb();
    result = await mutator(db);
    saveDbSync(db);
  };
  writeQueue = writeQueue.then(run, run);
  await writeQueue;
  return result;
}

export function toPublicUser(user: StoredUser): PublicUser {
  const { passwordHash: _ignored, ...pub } = user;
  void _ignored;
  return pub;
}

export function addAuditLog(
  db: DatabaseSchema,
  actor: { id: string; displayName: string },
  action: string,
  targetType: string,
  targetId: string,
  summary: string
): void {
  db.auditLogs.unshift({
    id: crypto.randomUUID(),
    actorId: actor.id,
    actorName: actor.displayName,
    action,
    targetType,
    targetId,
    summary,
    createdAt: new Date().toISOString(),
  });
  if (db.auditLogs.length > 300) {
    db.auditLogs = db.auditLogs.slice(0, 300);
  }
}

export function hasPermission(user: PublicUser, perm: AdminPermission): boolean {
  if (user.role === 'admin') return true;
  return user.permissions.includes(perm);
}
