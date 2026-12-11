import { SocialPlatform } from '../types/recipe';

export function detectPlatformFromUrl(url: string): SocialPlatform {
  const lower = url.toLowerCase();
  if (lower.includes('instagram.com')) return 'instagram';
  if (lower.includes('tiktok.com')) return 'tiktok';
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'youtube';
  if (lower.includes('facebook.com') || lower.includes('fb.watch')) return 'facebook';
  if (lower.includes('pinterest.com') || lower.includes('pin.it')) return 'pinterest';
  if (lower.includes('twitter.com') || lower.includes('x.com')) return 'x';
  if (url.startsWith('http')) return 'web';
  return 'other';
}

export function getPlatformInfo(platform: SocialPlatform) {
  switch (platform) {
    case 'instagram':
      return {
        name: 'Instagram',
        badgeBg: 'bg-rose-50 text-rose-700 border-rose-200',
        color: '#E1306C',
        dotColor: 'bg-rose-500',
      };
    case 'tiktok':
      return {
        name: 'TikTok',
        badgeBg: 'bg-neutral-900 text-white border-neutral-700',
        color: '#000000',
        dotColor: 'bg-neutral-900',
      };
    case 'youtube':
      return {
        name: 'YouTube',
        badgeBg: 'bg-red-50 text-red-700 border-red-200',
        color: '#FF0000',
        dotColor: 'bg-red-600',
      };
    case 'facebook':
      return {
        name: 'Facebook',
        badgeBg: 'bg-blue-50 text-blue-700 border-blue-200',
        color: '#1877F2',
        dotColor: 'bg-blue-600',
      };
    case 'pinterest':
      return {
        name: 'Pinterest',
        badgeBg: 'bg-red-50 text-red-800 border-red-200',
        color: '#BD081C',
        dotColor: 'bg-red-700',
      };
    case 'x':
      return {
        name: 'X (Twitter)',
        badgeBg: 'bg-stone-100 text-stone-800 border-stone-300',
        color: '#14171A',
        dotColor: 'bg-stone-800',
      };
    case 'web':
    default:
      return {
        name: 'Web / Blog',
        badgeBg: 'bg-amber-50 text-amber-800 border-amber-200',
        color: '#ea580c',
        dotColor: 'bg-amber-600',
      };
  }
}

export const CATEGORY_LABELS: Record<string, string> = {
  tatli: 'Tatlılar & Pastalar',
  ana_yemek: 'Ana Yemekler',
  corba: 'Çorbalar',
  kahvalti: 'Kahvaltılıklar',
  salata: 'Salata & Meze',
  atistirmalik: 'Atıştırmalık',
  makarna: 'Makarna & Hamurişi',
  diger: 'Diğer Lezzetler',
};

export function normalizeExternalUrl(url?: string): string {
  if (!url) return '#';
  const trimmed = url.trim();
  if (!trimmed) return '#';
  if (/^javascript:/i.test(trimmed) || /^data:/i.test(trimmed) || /^vbscript:/i.test(trimmed)) {
    return '#';
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function isIOSStandalonePWA(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const isIOS =
    /iPad|iPhone|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!isIOS) return false;
  const navWithStandalone = navigator as Navigator & { standalone?: boolean };
  const isStandaloneDisplay =
    typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches;
  return Boolean(navWithStandalone.standalone || isStandaloneDisplay);
}

export function getExternalLinkProps(url?: string): {
  href: string;
  target?: string;
  rel?: string;
} {
  const href = normalizeExternalUrl(url);
  if (href === '#') {
    return { href: '#' };
  }
  if (isIOSStandalonePWA()) {
    return { href };
  }
  return {
    href,
    target: '_blank',
    rel: 'noopener noreferrer',
  };
}

export function toTurkishTitleCase(input: string): string {
  const normalized = input
    .normalize('NFC')
    .replace(/I\u0307/g, 'İ')
    .replace(/i\u0307/g, 'i')
    .trim()
    .replace(/\s+/g, ' ');
  if (!normalized) return '';
  return normalized
    .toLocaleLowerCase('tr-TR')
    .replace(/(^|[\s(\["\/,&+\-])(\p{L})/gu, (_, prefix: string, char: string) => {
      return `${prefix}${char.toLocaleUpperCase('tr-TR')}`;
    });
}
