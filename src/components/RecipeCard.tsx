import React, { useState } from 'react';
import {
  Heart,
  Star,
  MessageCircle,
  ExternalLink,
  BookmarkPlus,
  Clock,
  Share2,
  Trash2,
} from 'lucide-react';
import { Recipe } from '../types/recipe';
import { useRecipes } from '../context/RecipeContext';
import { useAuth } from '../context/AuthContext';
import { getPlatformInfo, CATEGORY_LABELS } from '../utils/platformHelpers';

interface RecipeCardProps {
  recipe: Recipe;
  onOpenDetail: (recipe: Recipe) => void;
  onOpenAddToList: (recipe: Recipe) => void;
}

export const RecipeCard: React.FC<RecipeCardProps> = ({
  recipe,
  onOpenDetail,
  onOpenAddToList,
}) => {
  const { toggleLike, isLikedByUser, rateRecipe, getUserRating, deleteRecipe } = useRecipes();
  const { user } = useAuth();
  const [imageError, setImageError] = useState(false);
  const [isLiking, setIsLiking] = useState(false);

  const platform = getPlatformInfo(recipe.sourcePlatform);
  const isLiked = isLikedByUser(recipe.id);
  const myRating = getUserRating(recipe.id);

  const handleLikeClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsLiking(true);
    await toggleLike(recipe.id);
    setIsLiking(false);
  };

  const handleOpenSource = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (recipe.sourceUrl) {
      window.open(recipe.sourceUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm(`"${recipe.title}" tarifini silmek istediğinize emin misiniz?`)) {
      await deleteRecipe(recipe.id);
    }
  };

  const isOwner = user?.uid === recipe.authorId;

  return (
    <div
      onClick={() => onOpenDetail(recipe)}
      className="group relative flex flex-col bg-white dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800 shadow-xs hover:shadow-md transition-all duration-200 overflow-hidden cursor-pointer"
    >
      {/* Media Image Area */}
      <div className="relative aspect-4/3 w-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
        {!imageError && recipe.imageUrl ? (
          <img
            src={recipe.imageUrl}
            alt={recipe.title}
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-orange-100 to-amber-50 dark:from-stone-800 dark:to-stone-900 text-orange-800 dark:text-orange-300 p-4 text-center">
            <span className="text-3xl mb-1">🍲</span>
            <span className="text-xs font-semibold">{recipe.title}</span>
          </div>
        )}

        {/* Platform Indicator */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md text-white text-xs font-medium shadow-xs">
          <span className={`w-2 h-2 rounded-full ${platform.dotColor}`} />
          <span className="capitalize">{platform.name}</span>
        </div>

        {/* Top-right Direct Link & Delete buttons */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          {isOwner && (
            <button
              onClick={handleDelete}
              className="p-2 rounded-xl bg-black/60 backdrop-blur-md text-white/90 hover:text-red-400 hover:bg-black/80 transition-colors shadow-xs"
              title="Tarifi Sil"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            onClick={handleOpenSource}
            className="p-2 rounded-xl bg-black/60 backdrop-blur-md text-white/90 hover:text-white hover:bg-orange-600 transition-colors shadow-xs"
            title="Orijinal Gönderiye Git"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Creator Handle badge */}
        {recipe.creatorHandle && (
          <div className="absolute bottom-3 left-3 px-2 py-0.5 rounded-md bg-black/50 backdrop-blur-xs text-[11px] text-white/95 font-medium truncate max-w-[200px]">
            {recipe.creatorHandle}
          </div>
        )}
      </div>

      {/* Content Area */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          {/* Unboxed Metadata (Zero-pill discipline: separated by ·) */}
          <div className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400 mb-2 font-medium">
            <span>{CATEGORY_LABELS[recipe.category] || recipe.category}</span>
            {recipe.prepTime && (
              <>
                <span aria-hidden="true">·</span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3 text-stone-400" />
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
          </div>

          {/* Dish Title */}
          <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors line-clamp-1">
            {recipe.title}
          </h3>

          {/* Description Preview */}
          {recipe.description && (
            <p className="mt-1.5 text-xs text-stone-600 dark:text-stone-300 line-clamp-2 leading-relaxed">
              {recipe.description}
            </p>
          )}
        </div>

        {/* Bottom Social Bar: Likes, Ratings, Comments, List Button */}
        <div className="mt-4 pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between gap-2 text-xs">
          {/* Left: Like & Rating */}
          <div className="flex items-center gap-3">
            {/* Like Button */}
            <button
              onClick={handleLikeClick}
              disabled={isLiking}
              className={`flex items-center gap-1 py-1 px-1.5 -ml-1.5 rounded-lg transition-colors cursor-pointer ${
                isLiked ? 'text-rose-600 font-semibold' : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
              title={isLiked ? 'Beğenmekten Vazgeç' : 'Beğen'}
            >
              <Heart
                className={`w-4 h-4 transition-transform ${isLiked ? 'fill-rose-500 text-rose-500 scale-110' : ''}`}
              />
              <span className="tabular-nums">{recipe.likesCount}</span>
            </button>

            {/* Rating Stars */}
            <div
              className="flex items-center gap-1 text-stone-600 dark:text-stone-400"
              title={`Puan: ${recipe.avgRating} (${recipe.ratingCount} oy)`}
            >
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
              <span className="font-semibold text-stone-800 dark:text-stone-200 tabular-nums">
                {recipe.avgRating > 0 ? recipe.avgRating : '-'}
              </span>
              <span className="text-stone-400 dark:text-stone-500 text-[11px] tabular-nums">
                ({recipe.ratingCount})
              </span>
            </div>

            {/* Comments Counter */}
            <div className="flex items-center gap-1 text-stone-500 dark:text-stone-400">
              <MessageCircle className="w-3.5 h-3.5" />
              <span className="tabular-nums">{recipe.commentsCount}</span>
            </div>
          </div>

          {/* Right: Add to List & Open Link Buttons */}
          <div className="flex items-center gap-1">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onOpenAddToList(recipe);
              }}
              className="p-1.5 rounded-lg text-stone-500 dark:text-stone-400 hover:text-orange-600 dark:hover:text-orange-400 hover:bg-orange-50 dark:hover:bg-stone-800 transition cursor-pointer"
              title="Listelerime Ekle"
            >
              <BookmarkPlus className="w-4 h-4" />
            </button>

            <button
              onClick={handleOpenSource}
              className="px-2 py-1 rounded-lg bg-stone-100 dark:bg-stone-800 hover:bg-orange-600 hover:text-white dark:hover:bg-orange-600 text-stone-700 dark:text-stone-300 font-medium text-[11px] transition cursor-pointer flex items-center gap-1"
              title="Sosyal Medya Linkini Aç"
            >
              <span>Tarife Git</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
