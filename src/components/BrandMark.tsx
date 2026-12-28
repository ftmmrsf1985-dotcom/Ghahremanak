import { useState } from 'react';
import { BookOpen } from 'lucide-react';

export const OFFICIAL_LOGO_URL = '/assets/aistudio/IMG_20261227_161431_483_5355f88c.jpg';

/**
 * Displays the exact official logo file unmodified (no recolor, no redesign,
 * exact 1:1 proportions) while cleanly framing out only the excessive outer
 * blank white padding of the 1280×1280 source image so it renders large and crisp.
 */
export function BrandLogo({
  className = 'h-14',
  alt = 'لوگوی رسمی قهرمانک — داستان تو، قهرمانی تو!',
}: {
  className?: string;
  alt?: string;
}) {
  return (
    <span
      className={`relative block shrink-0 overflow-hidden aspect-[1065/842] select-none ${className}`}
    >
      <img
        src={OFFICIAL_LOGO_URL}
        alt={alt}
        loading="eager"
        decoding="sync"
        referrerPolicy="no-referrer"
        className="absolute max-w-none w-[120.2%] h-[152%] -left-[10.1%] -top-[23.6%] mix-blend-multiply pointer-events-none select-none"
      />
    </span>
  );
}

export function SafeImage({
  src,
  alt,
  className = '',
  loading = 'lazy',
}: {
  src?: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#082972]/6 text-[#082972]/60 ${className}`}
        role="img"
        aria-label={alt}
      >
        <BookOpen className="h-8 w-8 mb-2" strokeWidth={1.6} />
        <span className="text-xs px-3 text-center">{alt}</span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

// Four-point storybook star echoed directly from the official logo
export function BrandStar({ className = 'w-4 h-4', color = '#F6B022' }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill={color} className={className} aria-hidden="true">
      <path d="M12 1.5c.6 5.2 5.3 9.9 10.5 10.5-5.2.6-9.9 5.3-10.5 10.5-.6-5.2-5.3-9.9-10.5-10.5C6.7 11.4 11.4 6.7 12 1.5Z" />
    </svg>
  );
}

// Soft layered wave divider matching the storybook sky-to-cloud transition
export function StorybookWave({
  fill = '#F8F9FC',
  flip = false,
  className = '',
}: {
  fill?: string;
  flip?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 1440 84"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`block w-full h-10 sm:h-14 lg:h-[72px] ${flip ? 'rotate-180' : ''} ${className}`}
    >
      <path
        d="M0 44C120 12 240 6 360 22C480 38 600 72 720 68C840 64 960 20 1080 14C1200 8 1320 34 1440 48V84H0V44Z"
        fill={fill}
        fillOpacity="0.35"
      />
      <path
        d="M0 54C160 26 320 66 480 62C640 58 800 18 960 24C1120 30 1280 68 1440 50V84H0V54Z"
        fill={fill}
      />
    </svg>
  );
}

// Delicate twinkling starfield backdrop for dark navy storybook headers
export function StarfieldOverlay() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <BrandStar className="w-5 h-5 absolute top-10 right-[9%] opacity-75 animate-twinkle" color="#F6B022" />
      <BrandStar className="w-3.5 h-3.5 absolute top-24 right-[32%] opacity-60 animate-twinkle-delayed" color="#1FB4B0" />
      <BrandStar className="w-4 h-4 absolute top-14 left-[18%] opacity-70 animate-twinkle" color="#EA5449" />
      <BrandStar className="w-3 h-3 absolute bottom-20 left-[8%] opacity-55 animate-twinkle-delayed" color="#F6B022" />
      <BrandStar className="w-2.5 h-2.5 absolute bottom-28 right-[48%] opacity-50 animate-twinkle" color="#FFFFFF" />
      <span className="absolute top-16 left-[35%] w-1.5 h-1.5 rounded-full bg-white/40" />
      <span className="absolute top-36 right-[20%] w-1.5 h-1.5 rounded-full bg-[#F6B022]/55" />
      <span className="absolute bottom-24 right-[15%] w-2 h-2 rounded-full bg-[#1FB4B0]/45" />
      <span className="absolute top-12 right-[45%] w-1 h-1 rounded-full bg-white/50" />
    </div>
  );
}

// Refined section header band for subpages so the entire site shares one cinematic language
export function StudioPageHero({
  kicker,
  title,
  subtitle,
  children,
}: {
  kicker: string;
  title: string;
  subtitle: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="relative hero-storybook-bg text-white overflow-hidden">
      <StarfieldOverlay />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 sm:pt-16 sm:pb-20">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#F6B022]">
            <BrandStar className="w-3.5 h-3.5" color="#F6B022" />
            <span>{kicker}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-black leading-[1.22] balance-text">
            {title}
          </h1>
          <p className="text-sm sm:text-base lg:text-lg text-white/80 leading-8 max-w-2xl">
            {subtitle}
          </p>
          {children && <div className="pt-2">{children}</div>}
        </div>
      </div>
      <StorybookWave fill="#F8F9FC" />
    </section>
  );
}
