import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  X,
  Link as LinkIcon,
  Upload,
  ChefHat,
  Check,
  AlertCircle,
  LogIn,
  ClipboardPaste,
} from 'lucide-react';
import { useRecipes } from '../context/RecipeContext';
import { useAuth } from '../context/AuthContext';
import { SocialPlatform, RecipeCategory } from '../types/recipe';
import { detectPlatformFromUrl, getPlatformInfo, CATEGORY_LABELS, toTurkishTitleCase } from '../utils/platformHelpers';

interface AddRecipeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenAuthModal?: () => void;
}

const PRESET_IMAGES = [
  { label: 'San Sebastian Cheesecake', path: '/src/assets/images/recipe_san_sebastian_1796743050521.jpg' },
  { label: 'Kremalı Butter Chicken', path: '/src/assets/images/recipe_butter_chicken_1796743050766.jpg' },
  { label: 'Trüflü Mantarlı Makarna', path: '/src/assets/images/recipe_truffle_pasta_1796743051181.jpg' },
  { label: 'Poşe Avokado Tost', path: '/src/assets/images/recipe_avocado_toast_1796743051712.jpg' },
];

function encodeCanvasHighQuality(canvas: HTMLCanvasElement, quality: number): string {
  const webp = canvas.toDataURL('image/webp', quality);
  if (webp.startsWith('data:image/webp')) {
    return webp;
  }
  return canvas.toDataURL('image/jpeg', quality);
}

async function compressImageFile(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Fotoğraf okunamadı.'));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const targetMaxBytes = 380000;
        const hardMaxBytes = 550000;
        const dimensions = [1280, 1080, 900];
        const qualities = [0.86, 0.78, 0.7];

        let bestResult = dataUrl;

        for (const maxDim of dimensions) {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(dataUrl);
            return;
          }
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);

          for (const q of qualities) {
            const candidate = encodeCanvasHighQuality(canvas, q);
            bestResult = candidate;
            if (candidate.length <= targetMaxBytes) {
              resolve(candidate);
              return;
            }
          }

          if (bestResult.length <= hardMaxBytes) {
            resolve(bestResult);
            return;
          }
        }

        resolve(bestResult);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const AddRecipeModal: React.FC<AddRecipeModalProps> = ({ isOpen, onClose, onOpenAuthModal }) => {
  const { addRecipe, userLists, toggleRecipeInList } = useRecipes();
  const { firebaseUser } = useAuth();

  const [title, setTitle] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [sourcePlatform, setSourcePlatform] = useState<SocialPlatform>('instagram');
  const [creatorHandle, setCreatorHandle] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [category, setCategory] = useState<RecipeCategory>('ana_yemek');
  const [prepTime, setPrepTime] = useState('30 dk');
  const [difficulty, setDifficulty] = useState<'Kolay' | 'Orta' | 'Zor'>('Kolay');
  const [description, setDescription] = useState('');
  const [addToWishlist, setAddToWishlist] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pasteHint, setPasteHint] = useState<string | null>(null);
  const pasteZoneRef = useRef<HTMLDivElement>(null);

  const handlingPasteRef = useRef(false);

  const compressImageElement = useCallback((img: HTMLImageElement): string | null => {
    try {
      const targetMaxBytes = 380000;
      const hardMaxBytes = 550000;
      const dimensions = [1280, 1080, 900];
      const qualities = [0.86, 0.78, 0.7];
      let bestResult: string | null = null;

      for (const maxDim of dimensions) {
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (!width || !height) return null;

        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        for (const q of qualities) {
          const candidate = encodeCanvasHighQuality(canvas, q);
          bestResult = candidate;
          if (candidate.length <= targetMaxBytes) {
            return candidate;
          }
        }

        if (bestResult && bestResult.length <= hardMaxBytes) {
          return bestResult;
        }
      }

      return bestResult;
    } catch {
      return null;
    }
  }, []);

  const applyPastedBlob = useCallback(async (blob: Blob) => {
    setErrorMsg(null);
    setPasteHint('Fotoğraf hazırlanıyor...');
    try {
      const compressed = await compressImageFile(blob);
      setImagePreview(compressed);
      setImageUrl(compressed);
      setPasteHint('Fotoğraf panodan eklendi.');
    } catch {
      setPasteHint(null);
      setErrorMsg('Yapıştırılan fotoğraf işlenemedi.');
    }
  }, []);

  const applyImageSource = useCallback(
    async (rawSrc: string, imgEl?: HTMLImageElement): Promise<boolean> => {
      const src = rawSrc.trim();
      if (!src) return false;
      if (src.startsWith('data:image/') || src.startsWith('blob:') || src.startsWith('webkit-fake-url:')) {
        try {
          if (!src.startsWith('webkit-fake-url:')) {
            const resp = await fetch(src);
            const blob = await resp.blob();
            await applyPastedBlob(blob);
            return true;
          }
        } catch {
          // Fallback to direct image element or data URL below
        }

        if (imgEl) {
          if (!imgEl.complete) {
            await new Promise<void>((res) => {
              imgEl.onload = () => res();
              imgEl.onerror = () => res();
              setTimeout(res, 600);
            });
          }
          const compressed = compressImageElement(imgEl);
          if (compressed) {
            setErrorMsg(null);
            setImagePreview(compressed);
            setImageUrl(compressed);
            setPasteHint('Fotoğraf panodan eklendi.');
            return true;
          }
        }

        if (src.startsWith('data:image/')) {
          setErrorMsg(null);
          setImagePreview(src);
          setImageUrl(src);
          setPasteHint('Fotoğraf panodan eklendi.');
          return true;
        }
        return false;
      }
      if (/^https?:\/\/.+/i.test(src)) {
        setErrorMsg(null);
        setImageUrl(src);
        setImagePreview(src);
        setPasteHint('Görsel bağlantısı panodan eklendi.');
        return true;
      }
      return false;
    },
    [applyPastedBlob, compressImageElement]
  );

  const extractImageSrcFromHtml = useCallback((html: string): string | null => {
    if (!html) return null;
    try {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const img = doc.querySelector('img');
      return img?.getAttribute('src') || null;
    } catch {
      const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
      return match?.[1] || null;
    }
  }, []);

  const hasSyncClipboardImagePayload = useCallback(
    (clipboardData: DataTransfer | null): boolean => {
      if (!clipboardData) return false;
      if (clipboardData.files && Array.from(clipboardData.files).some((f) => f.type.startsWith('image/'))) {
        return true;
      }
      if (clipboardData.items && Array.from(clipboardData.items).some((item) => item.type.startsWith('image/'))) {
        return true;
      }
      const html = clipboardData.getData('text/html');
      if (extractImageSrcFromHtml(html)) {
        return true;
      }
      const uriList = clipboardData.getData('text/uri-list')?.trim() || '';
      const plain = clipboardData.getData('text/plain')?.trim() || '';
      return /^(https?:\/\/|data:image\/)/i.test(uriList) || /^(https?:\/\/|data:image\/)/i.test(plain);
    },
    [extractImageSrcFromHtml]
  );

  const handleClipboardPasteData = useCallback(
    async (clipboardData: DataTransfer | null): Promise<boolean> => {
      if (!clipboardData) return false;

      // 1. Check clipboard items for image blobs
      if (clipboardData.items) {
        for (let i = 0; i < clipboardData.items.length; i += 1) {
          const item = clipboardData.items[i];
          if (item.type.startsWith('image/')) {
            const file = item.getAsFile();
            if (file) {
              await applyPastedBlob(file);
              return true;
            }
          }
        }
      }

      // 2. Fallback: check clipboardData.files
      if (clipboardData.files && clipboardData.files.length > 0) {
        const imageFile = Array.from(clipboardData.files).find((f) => f.type.startsWith('image/'));
        if (imageFile) {
          await applyPastedBlob(imageFile);
          return true;
        }
      }

      // 3. Check HTML payload (Safari / Chrome "Copy Image" often puts <img src="..."> in text/html)
      const html = clipboardData.getData('text/html');
      const htmlImgSrc = extractImageSrcFromHtml(html);
      if (htmlImgSrc && (await applyImageSource(htmlImgSrc))) {
        return true;
      }

      // 4. Check uri-list or plain text (image URL or data:image base64)
      const uriList = clipboardData.getData('text/uri-list')?.trim();
      if (uriList && (await applyImageSource(uriList))) {
        return true;
      }

      const text = clipboardData.getData('text/plain')?.trim();
      if (text && (await applyImageSource(text))) {
        return true;
      }

      return false;
    },
    [applyPastedBlob, applyImageSource, extractImageSrcFromHtml]
  );

  // Support Ctrl+V / Cmd+V anywhere while AddRecipeModal is open
  useEffect(() => {
    if (!isOpen) return;
    const onWindowPaste = async (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-image-paste-box="true"]')) {
        // Handled directly by the contentEditable paste box (including iOS DOM img fallback)
        return;
      }

      const isTextInput =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      const hasImage =
        e.clipboardData?.items &&
        Array.from(e.clipboardData.items).some((item) => item.type.startsWith('image/'));

      if (isTextInput && !hasImage) {
        return;
      }

      if (hasImage) {
        const handled = await handleClipboardPasteData(e.clipboardData);
        if (handled) {
          e.preventDefault();
        }
      }
    };

    window.addEventListener('paste', onWindowPaste);
    return () => window.removeEventListener('paste', onWindowPaste);
  }, [isOpen, handleClipboardPasteData]);

  const handlePasteButtonClick = async () => {
    setErrorMsg(null);
    setPasteHint(null);
    if (!navigator.clipboard || typeof navigator.clipboard.read !== 'function') {
      pasteZoneRef.current?.focus();
      setPasteHint('Aşağıdaki yapıştırma kutusuna dokunup "Yapıştır" seçeneğine basın.');
      return;
    }

    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const imageType = item.types.find(
          (type) => type.startsWith('image/') || type === 'public.jpeg' || type === 'public.png'
        );
        if (imageType) {
          const blob = await item.getType(imageType);
          await applyPastedBlob(blob);
          return;
        }
      }

      for (const item of items) {
        if (item.types.includes('text/html')) {
          const htmlBlob = await item.getType('text/html');
          const html = await htmlBlob.text();
          const imgSrc = extractImageSrcFromHtml(html);
          if (imgSrc && (await applyImageSource(imgSrc))) {
            return;
          }
        }
      }

      for (const item of items) {
        for (const textType of ['text/uri-list', 'text/plain']) {
          if (item.types.includes(textType)) {
            const textBlob = await item.getType(textType);
            const text = (await textBlob.text()).trim();
            if (await applyImageSource(text)) {
              return;
            }
          }
        }
      }

      // iOS Photos app often hides binary image blobs from clipboard.read() in PWAs,
      // but allows pasting directly into the contentEditable box below.
      pasteZoneRef.current?.focus();
      setPasteHint('iPhone/tarayıcı pano kısıtı nedeniyle aşağıdaki kutuya dokunup "Yapıştır" deyin.');
    } catch {
      pasteZoneRef.current?.focus();
      setPasteHint('Aşağıdaki yapıştırma kutusuna dokunup "Yapıştır" (veya Ctrl+V) deyin.');
    }
  };

  if (!isOpen) return null;

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSourceUrl(val);
    const detected = detectPlatformFromUrl(val);
    if (detected !== 'other') {
      setSourcePlatform(detected);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        setErrorMsg(null);
        setPasteHint(null);
        const compressed = await compressImageFile(file);
        setImagePreview(compressed);
        setImageUrl(compressed);
      } catch {
        setErrorMsg('Fotoğraf işlenirken bir hata oluştu.');
      }
    }
  };

  const handleSelectPresetImage = (path: string) => {
    setImageUrl(path);
    setImagePreview(path);
    setPasteHint(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!title.trim() || !sourceUrl.trim()) {
      setErrorMsg('Lütfen yemek adını ve sosyal medya linkini girin.');
      return;
    }

    try {
      setLoading(true);
      const formattedTitle = toTurkishTitleCase(title);
      const recipeId = await addRecipe({
        title: formattedTitle,
        sourceUrl: sourceUrl.trim(),
        sourcePlatform,
        creatorHandle: creatorHandle.trim() || undefined,
        imageUrl: imageUrl || PRESET_IMAGES[0].path,
        description: description.trim(),
        category,
        prepTime,
        difficulty,
        isPublic: true,
      });

      // Optionally add to wishlist list
      if (addToWishlist) {
        const wishlist = userLists.find((l) => l.name.includes('Denenmek') || l.id.startsWith('list-wishlist'));
        if (wishlist) {
          try {
            await toggleRecipeInList(wishlist.id, recipeId);
          } catch (listErr) {
            console.warn('Wishlist sync warning:', listErr);
          }
        }
      }

      onClose();
      // Reset form
      setTitle('');
      setSourceUrl('');
      setCreatorHandle('');
      setImageUrl('');
      setImagePreview('');
      setDescription('');
      setErrorMsg(null);
      setPasteHint(null);
      if (pasteZoneRef.current) {
        pasteZoneRef.current.innerHTML = '';
      }
    } catch (err) {
      console.error('Error saving recipe:', err);
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Tarif buluta kaydedilirken bir sorun oluştu. Bağlantınızı ve giriş durumunuzu kontrol edin.';
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  };

  const platformInfo = getPlatformInfo(sourcePlatform);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-white dark:bg-stone-900 rounded-3xl shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden my-8 max-h-[90vh] flex flex-col text-stone-900 dark:text-stone-100 transition-colors">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/40">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-600 text-white flex items-center justify-center shadow-xs">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">Sosyal Medya Tarifi Ekle</h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">Instagram, TikTok, YouTube veya web linkini kaydedin</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 text-xs text-stone-700 dark:text-stone-300">
          {!firebaseUser && (
            <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-200 flex items-center justify-between gap-3">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <p className="text-[11px] leading-relaxed">
                  Google hesabıyla giriş yapmadığınız için ekleyeceğiniz tarif yalnızca bu cihazda saklanır; diğer cihazlardan görünmesi için giriş yapın.
                </p>
              </div>
              {onOpenAuthModal && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAuthModal();
                  }}
                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-600 text-white font-semibold text-[11px] hover:bg-amber-700 transition cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Giriş Yap</span>
                </button>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/70 text-red-700 dark:text-red-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
              <p className="text-[11px] leading-relaxed">{errorMsg}</p>
            </div>
          )}
          {/* Step 1: Social Media Link & Platform */}
          <div>
            <label className="block text-xs font-semibold text-stone-900 dark:text-stone-100 mb-1.5">
              Tarif Bağlantısı (URL) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <LinkIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="url"
                required
                value={sourceUrl}
                onChange={handleUrlChange}
                placeholder="https://www.instagram.com/reel/... veya tiktok, youtube linki"
                className="w-full pl-9 pr-32 py-2.5 text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-xl focus:bg-white dark:focus:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition placeholder-stone-400"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                <span className={`px-2 py-0.5 rounded-md font-semibold text-[10px] border ${platformInfo.badgeBg}`}>
                  {platformInfo.name}
                </span>
              </div>
            </div>
          </div>

          {/* Platform Manual Select & Creator */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-900 dark:text-stone-100 mb-1.5">Platform</label>
              <select
                value={sourcePlatform}
                onChange={(e) => setSourcePlatform(e.target.value as SocialPlatform)}
                className="w-full px-3 py-2 text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-xl focus:bg-white dark:focus:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              >
                <option value="instagram">Instagram</option>
                <option value="tiktok">TikTok</option>
                <option value="youtube">YouTube (Video / Shorts)</option>
                <option value="facebook">Facebook</option>
                <option value="pinterest">Pinterest</option>
                <option value="x">X (Twitter)</option>
                <option value="web">Web Blog / Web Sitesi</option>
                <option value="other">Diğer</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-900 dark:text-stone-100 mb-1.5">Paylaşan Şef / Hesap (İsteğe Bağlı)</label>
              <input
                type="text"
                value={creatorHandle}
                onChange={(e) => setCreatorHandle(e.target.value)}
                placeholder="@tatliustasi veya Şef Adı"
                className="w-full px-3 py-2 text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-xl focus:bg-white dark:focus:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 placeholder-stone-400"
              />
            </div>
          </div>

          {/* Dish Name */}
          <div>
            <label className="block text-xs font-semibold text-stone-900 dark:text-stone-100 mb-1.5">
              Yemek / Tarif Adı <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: San Sebastian Cheesecake, Fırında Kremalı Tavuk"
              className="w-full px-3 py-2.5 text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-xl focus:bg-white dark:focus:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-medium transition placeholder-stone-400"
            />
          </div>

          {/* Dish Image: File Upload / URL / Presets */}
          <div>
            <label className="block text-xs font-semibold text-stone-900 dark:text-stone-100 mb-1.5">Yemeğin Resmi</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
              {/* File upload + Clipboard Paste */}
              <div className="space-y-2">
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-stone-300 dark:border-stone-700 rounded-2xl p-4 hover:border-orange-500 dark:hover:border-orange-500 hover:bg-orange-50/30 dark:hover:bg-stone-800/40 transition cursor-pointer text-center">
                  <Upload className="w-5 h-5 text-orange-600 mb-1" />
                  <span className="font-semibold text-stone-800 dark:text-stone-200">Cihazdan Fotoğraf Yükle</span>
                  <span className="text-[10px] text-stone-400 mt-0.5">Galeriden veya Kameradan</span>
                  <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                </label>

                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={handlePasteButtonClick}
                    className="w-full py-2 px-3 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 hover:bg-orange-50 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <ClipboardPaste className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                    <span>Panodan Fotoğraf Yapıştır</span>
                  </button>

                  <div className="relative">
                    <div
                      ref={pasteZoneRef}
                      contentEditable
                      suppressContentEditableWarning
                      role="textbox"
                      aria-label="Kopyalanan fotoğrafı buraya yapıştırın"
                      data-image-paste-box="true"
                      onInput={() => {
                        if (handlingPasteRef.current) return;
                        const zone = pasteZoneRef.current;
                        if (!zone) return;
                        const imgEl = zone.querySelector('img');
                        if (imgEl?.src) {
                          handlingPasteRef.current = true;
                          void applyImageSource(imgEl.src, imgEl).finally(() => {
                            if (pasteZoneRef.current) pasteZoneRef.current.innerHTML = '';
                            handlingPasteRef.current = false;
                          });
                          return;
                        }
                        const txt = zone.textContent?.trim() || '';
                        if (txt) {
                          zone.innerHTML = '';
                          void applyImageSource(txt);
                        }
                      }}
                      onPaste={async (e) => {
                        if (hasSyncClipboardImagePayload(e.clipboardData)) {
                          e.preventDefault();
                          handlingPasteRef.current = true;
                          try {
                            const handled = await handleClipboardPasteData(e.clipboardData);
                            if (pasteZoneRef.current) {
                              pasteZoneRef.current.innerHTML = '';
                            }
                            if (!handled) {
                              setErrorMsg('Panoda geçerli bir fotoğraf veya görsel bağlantısı bulunamadı.');
                            }
                          } finally {
                            handlingPasteRef.current = false;
                          }
                          return;
                        }

                        // Allow iOS WebKit to insert <img> into contentEditable, then extract and compress it
                        handlingPasteRef.current = true;
                        setTimeout(async () => {
                          try {
                            const zone = pasteZoneRef.current;
                            if (!zone) return;
                            const imgEl = zone.querySelector('img');
                            const txt = zone.textContent?.trim() || '';
                            if (imgEl?.src) {
                              const ok = await applyImageSource(imgEl.src, imgEl);
                              zone.innerHTML = '';
                              if (ok) return;
                            } else {
                              zone.innerHTML = '';
                            }
                            if (txt && (await applyImageSource(txt))) {
                              return;
                            }
                            setErrorMsg('Panoda geçerli bir fotoğraf veya görsel bağlantısı bulunamadı.');
                          } finally {
                            if (pasteZoneRef.current) {
                              pasteZoneRef.current.innerHTML = '';
                            }
                            handlingPasteRef.current = false;
                          }
                        }, 80);
                      }}
                      className="w-full min-h-[44px] px-3 py-2.5 text-xs bg-stone-50 dark:bg-stone-800 border border-dashed border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 rounded-xl focus:outline-none focus:border-orange-500 text-center empty:before:content-[attr(data-placeholder)] empty:before:text-stone-400 empty:before:pointer-events-none"
                      data-placeholder="Buraya dokunup 'Yapıştır' deyin (Fotoğraf / Link)"
                    />
                  </div>

                  {pasteHint && (
                    <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium text-center leading-relaxed">
                      {pasteHint}
                    </p>
                  )}
                </div>
              </div>

              {/* Or paste image URL */}
              <div>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    setImagePreview(e.target.value);
                  }}
                  placeholder="Veya görsel linkini yapıştırın (https://...)"
                  className="w-full px-3 py-2 text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-xl focus:bg-white dark:focus:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 mb-2 placeholder-stone-400"
                />
                <p className="text-[11px] text-stone-500 dark:text-stone-400">Aşağıdaki hazır nefis fotoğraflardan da seçebilirsiniz:</p>
                <div className="grid grid-cols-4 gap-1.5 mt-1.5">
                  {PRESET_IMAGES.map((preset, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => handleSelectPresetImage(preset.path)}
                      className={`relative aspect-square rounded-lg overflow-hidden border-2 transition cursor-pointer ${
                        imageUrl === preset.path ? 'border-orange-600 ring-2 ring-orange-500/30' : 'border-stone-200 dark:border-stone-700 hover:border-stone-400'
                      }`}
                      title={preset.label}
                    >
                      <img src={preset.path} alt={preset.label} className="w-full h-full object-cover" />
                      {imageUrl === preset.path && (
                        <div className="absolute inset-0 bg-orange-600/30 flex items-center justify-center text-white">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Selected image preview */}
            {imagePreview && (
              <div className="mt-2.5 flex items-center gap-3 p-2 bg-stone-50 dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700">
                <img src={imagePreview} alt="Önizleme" className="w-12 h-12 object-cover rounded-lg" />
                <div className="text-[11px] text-stone-600 dark:text-stone-300 truncate flex-1">Görsel seçildi</div>
                <button
                  type="button"
                  onClick={() => {
                    setImagePreview('');
                    setImageUrl('');
                  }}
                  className="text-stone-400 hover:text-red-500 p-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Category & Prep Time & Difficulty */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-900 dark:text-stone-100 mb-1">Kategori</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RecipeCategory)}
                className="w-full px-3 py-2 text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-xl focus:bg-white dark:focus:bg-stone-800 focus:outline-none"
              >
                {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-900 dark:text-stone-100 mb-1">Hazırlık Süresi</label>
              <input
                type="text"
                value={prepTime}
                onChange={(e) => setPrepTime(e.target.value)}
                placeholder="Örn: 25 dk"
                className="w-full px-3 py-2 text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-xl focus:bg-white dark:focus:bg-stone-800 focus:outline-none placeholder-stone-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-900 dark:text-stone-100 mb-1">Zorluk</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as 'Kolay' | 'Orta' | 'Zor')}
                className="w-full px-3 py-2 text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-xl focus:bg-white dark:focus:bg-stone-800 focus:outline-none"
              >
                <option value="Kolay">Kolay</option>
                <option value="Orta">Orta</option>
                <option value="Zor">Zor</option>
              </select>
            </div>
          </div>

          {/* Description & Notes */}
          <div>
            <label className="block text-xs font-semibold text-stone-900 dark:text-stone-100 mb-1">Tarif Notları / Püf Noktaları</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Önemli malzemeler, pişirme derecesi veya tarifin özel sırları..."
              className="w-full px-3 py-2 text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-xl focus:bg-white dark:focus:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 placeholder-stone-400"
            />
          </div>

          {/* Checkbox: Add to wishlist */}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="wishlist-check"
              checked={addToWishlist}
              onChange={(e) => setAddToWishlist(e.target.checked)}
              className="w-4 h-4 text-orange-600 rounded-md border-stone-300 dark:border-stone-700 focus:ring-orange-500 cursor-pointer"
            />
            <label htmlFor="wishlist-check" className="text-xs text-stone-700 dark:text-stone-300 font-medium cursor-pointer">
              Otomatik olarak <strong>"Denenmek Üzere (İstek Listesi)"</strong> koleksiyonuma da ekle
            </label>
          </div>

          {/* Submit Buttons */}
          <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 transition cursor-pointer font-medium"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-orange-600 text-white font-semibold hover:bg-orange-700 transition shadow-sm cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Kaydediliyor...' : 'Tarifi Defterime Kaydet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
