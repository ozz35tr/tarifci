import React, { useState, useEffect } from 'react';
import {
  X,
  ExternalLink,
  Heart,
  Star,
  MessageCircle,
  BookmarkPlus,
  Clock,
  Send,
  User,
  Share2,
  Calendar,
} from 'lucide-react';
import { Recipe, RecipeComment } from '../types/recipe';
import { useRecipes } from '../context/RecipeContext';
import { useAuth } from '../context/AuthContext';
import { getPlatformInfo, CATEGORY_LABELS } from '../utils/platformHelpers';

interface RecipeDetailModalProps {
  recipe: Recipe | null;
  onClose: () => void;
  onOpenAddToList: (recipe: Recipe) => void;
  onOpenAuthModal: () => void;
}

export const RecipeDetailModal: React.FC<RecipeDetailModalProps> = ({
  recipe,
  onClose,
  onOpenAddToList,
  onOpenAuthModal,
}) => {
  const { toggleLike, isLikedByUser, rateRecipe, getUserRating, addComment, getRecipeComments } = useRecipes();
  const { user } = useAuth();

  const [comments, setComments] = useState<RecipeComment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [submittingComment, setSubmittingComment] = useState(false);

  useEffect(() => {
    if (recipe) {
      getRecipeComments(recipe.id).then(setComments);
    }
  }, [recipe, getRecipeComments]);

  if (!recipe) return null;

  const platform = getPlatformInfo(recipe.sourcePlatform);
  const isLiked = isLikedByUser(recipe.id);
  const currentRating = getUserRating(recipe.id);

  const handleRating = async (score: number) => {
    if (!user) {
      onOpenAuthModal();
      return;
    }
    await rateRecipe(recipe.id, score);
  };

  const handleLike = async () => {
    if (!user) {
      onOpenAuthModal();
      return;
    }
    await toggleLike(recipe.id);
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    if (!user) {
      onOpenAuthModal();
      return;
    }

    try {
      setSubmittingComment(true);
      await addComment(recipe.id, newComment);
      const updated = await getRecipeComments(recipe.id);
      setComments(updated);
      setNewComment('');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleOpenSource = () => {
    if (recipe.sourceUrl) {
      window.open(recipe.sourceUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs px-3 sm:px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl bg-white dark:bg-stone-900 rounded-3xl shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden my-4 max-h-[92vh] flex flex-col text-stone-900 dark:text-stone-100 transition-colors">
        {/* Top Floating Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 rounded-full bg-black/50 text-white hover:bg-black/80 transition-colors shadow-md cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1">
          {/* Hero Image Section */}
          <div className="relative aspect-16/9 sm:aspect-21/9 w-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
            <img
              src={recipe.imageUrl}
              alt={recipe.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            {/* Scrim Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

            {/* Platform & Source Link Overlay */}
            <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4 text-white">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${platform.badgeBg}`}>
                    {platform.name}
                  </span>
                  {recipe.creatorHandle && (
                    <span className="text-xs text-white/90 font-medium bg-black/40 px-2 py-0.5 rounded-md backdrop-blur-xs">
                      {recipe.creatorHandle}
                    </span>
                  )}
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-white drop-shadow-sm line-clamp-2">
                  {recipe.title}
                </h1>
              </div>

              {/* Big CTA: Open Original Social Media Post */}
              <button
                onClick={handleOpenSource}
                className="shrink-0 px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-xs flex items-center gap-2 shadow-lg transition active:scale-95 cursor-pointer"
              >
                <ExternalLink className="w-4 h-4" />
                <span className="hidden sm:inline">Orijinal Gönderiyi Aç</span>
                <span className="sm:hidden">Bağlantıyı Aç</span>
              </button>
            </div>
          </div>

          {/* Main Body */}
          <div className="p-5 sm:p-7 space-y-6">
            {/* Meta Strip */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-stone-200 dark:border-stone-800">
              {/* Unboxed Metadata */}
              <div className="flex items-center gap-2 text-xs font-medium text-stone-600 dark:text-stone-400">
                <span className="font-semibold text-stone-800 dark:text-stone-200">{CATEGORY_LABELS[recipe.category] || recipe.category}</span>
                {recipe.prepTime && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-stone-400" />
                      {recipe.prepTime}
                    </span>
                  </>
                )}
                {recipe.difficulty && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{recipe.difficulty}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="text-stone-400 dark:text-stone-500">Ekleyen: {recipe.authorName}</span>
              </div>

              {/* Action Buttons: Like & Add to List */}
              <div className="flex items-center gap-2">
                <button
                  onClick={handleLike}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                    isLiked
                      ? 'border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400'
                      : 'border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
                  <span className="tabular-nums">{recipe.likesCount} Beğeni</span>
                </button>

                <button
                  onClick={() => onOpenAddToList(recipe)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-orange-50 dark:hover:bg-orange-950/30 hover:text-orange-600 dark:hover:text-orange-400 transition text-xs font-semibold cursor-pointer"
                >
                  <BookmarkPlus className="w-4 h-4" />
                  <span>Listeye Ekle</span>
                </button>
              </div>
            </div>

            {/* Description / Recipe Notes */}
            {recipe.description && (
              <div>
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 mb-2">Tarif Notları &amp; Detaylar</h3>
                <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed bg-stone-50 dark:bg-stone-800/60 p-4 rounded-2xl border border-stone-100 dark:border-stone-800 whitespace-pre-wrap">
                  {recipe.description}
                </p>
              </div>
            )}

            {/* Star Rating Section */}
            <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/70 dark:bg-stone-800/70 border border-amber-200/80 dark:border-stone-700 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-stone-900 dark:text-stone-100">Bu Tarifi Puanlayın</h4>
                  <span className="text-xs text-amber-800 dark:text-amber-400 font-medium">
                    (Ortalama: {recipe.avgRating > 0 ? recipe.avgRating : '-'} / 5 · {recipe.ratingCount} değerlendirme)
                  </span>
                </div>
                <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                  {currentRating ? `Verdiğiniz puan: ${currentRating} yıldız` : 'Deneyimlediğiniz lezzete 1-5 arası yıldız verin.'}
                </p>
              </div>

              {/* Star Picker */}
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = (hoverRating !== null ? hoverRating >= star : (currentRating || 0) >= star);
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(null)}
                      onClick={() => handleRating(star)}
                      className="p-1 rounded-lg hover:scale-115 transition-transform cursor-pointer"
                      title={`${star} Yıldız`}
                    >
                      <Star
                        className={`w-6 h-6 transition-colors ${
                          active ? 'fill-amber-400 text-amber-500' : 'text-stone-300 dark:text-stone-600'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Comments & Reviews Section */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                  <span>Kullanıcı Yorumları &amp; Deneyimler ({comments.length})</span>
                </h3>
              </div>

              {/* Comment Input */}
              <form onSubmit={handleCommentSubmit} className="mb-6">
                <div className="relative">
                  <textarea
                    rows={2}
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder={user ? 'Bu tarifi denediniz mi? Püf noktalarını ve yorumunuzu paylaşın...' : 'Yorum yapmak için giriş yapmalısınız...'}
                    disabled={!user || submittingComment}
                    className="w-full p-3.5 pr-20 text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-2xl focus:bg-white dark:focus:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition resize-none disabled:bg-stone-100 dark:disabled:bg-stone-900 placeholder-stone-400"
                  />
                  <div className="absolute right-2.5 bottom-2.5">
                    {user ? (
                      <button
                        type="submit"
                        disabled={submittingComment || !newComment.trim()}
                        className="px-3.5 py-1.5 bg-orange-600 text-white rounded-xl text-xs font-semibold hover:bg-orange-700 transition disabled:opacity-40 cursor-pointer flex items-center gap-1 shadow-xs"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Gönder</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onOpenAuthModal}
                        className="px-3 py-1.5 bg-stone-800 dark:bg-stone-700 text-white rounded-xl text-xs font-medium hover:bg-stone-900 dark:hover:bg-stone-600 transition cursor-pointer"
                      >
                        Giriş Yap
                      </button>
                    )}
                  </div>
                </div>
              </form>

              {/* Comment Feed */}
              <div className="space-y-3.5 divide-y divide-stone-100 dark:divide-stone-800">
                {comments.length === 0 ? (
                  <p className="text-xs text-stone-400 dark:text-stone-500 py-4 text-center">
                    Henüz yorum yapılmamış. İlk yorumu siz yazın!
                  </p>
                ) : (
                  comments.map((comment) => (
                    <div key={comment.id} className="pt-3.5 first:pt-0 flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-orange-100 dark:bg-stone-800 text-orange-700 dark:text-orange-400 flex items-center justify-center shrink-0 font-bold text-xs ring-1 ring-orange-200 dark:ring-stone-700">
                        {comment.userName.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-stone-900 dark:text-stone-100">{comment.userName}</span>
                          <span className="text-[10px] text-stone-400 dark:text-stone-500">
                            {new Date(comment.createdAt).toLocaleDateString('tr-TR', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="text-xs text-stone-700 dark:text-stone-300 mt-1 leading-relaxed">{comment.content}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

