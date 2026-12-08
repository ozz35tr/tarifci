import React, { useState } from 'react';
import {
  ExternalLink,
  Star,
  Heart,
  MessageCircle,
  BookmarkPlus,
  Trash2,
  Clock,
  ArrowUpDown,
  Search,
  Filter,
} from 'lucide-react';
import { Recipe } from '../types/recipe';
import { useRecipes } from '../context/RecipeContext';
import { useAuth } from '../context/AuthContext';
import { getPlatformInfo, CATEGORY_LABELS } from '../utils/platformHelpers';

interface RecipeTableViewProps {
  recipes: Recipe[];
  onOpenDetail: (recipe: Recipe) => void;
  onOpenAddToList: (recipe: Recipe) => void;
}

export const RecipeTableView: React.FC<RecipeTableViewProps> = ({
  recipes,
  onOpenDetail,
  onOpenAddToList,
}) => {
  const { toggleLike, isLikedByUser, deleteRecipe } = useRecipes();
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'title' | 'likes' | 'rating' | 'date'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Filter & Search
  const filteredRecipes = recipes
    .filter((recipe) => {
      const query = searchTerm.toLowerCase();
      return (
        recipe.title.toLowerCase().includes(query) ||
        recipe.sourcePlatform.toLowerCase().includes(query) ||
        (recipe.creatorHandle && recipe.creatorHandle.toLowerCase().includes(query)) ||
        (recipe.description && recipe.description.toLowerCase().includes(query))
      );
    })
    .sort((a, b) => {
      if (sortBy === 'title') {
        return sortOrder === 'asc' ? a.title.localeCompare(b.title) : b.title.localeCompare(a.title);
      }
      if (sortBy === 'likes') {
        return sortOrder === 'asc' ? a.likesCount - b.likesCount : b.likesCount - a.likesCount;
      }
      if (sortBy === 'rating') {
        return sortOrder === 'asc' ? a.avgRating - b.avgRating : b.avgRating - a.avgRating;
      }
      // date
      return sortOrder === 'asc'
        ? new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const toggleSort = (type: 'title' | 'likes' | 'rating' | 'date') => {
    if (sortBy === type) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(type);
      setSortOrder('desc');
    }
  };

  const handleOpenLink = (url: string, e: React.MouseEvent) => {
    e.stopPropagation();
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDelete = async (recipe: Recipe, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm(`"${recipe.title}" tarifini silmek istediğinize emin misiniz?`)) {
      await deleteRecipe(recipe.id);
    }
  };

  return (
    <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-xs overflow-hidden transition-colors">
      {/* Table Header Controls */}
      <div className="p-4 sm:p-5 border-b border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row items-center justify-between gap-4 bg-stone-50/50 dark:bg-stone-800/40">
        <div className="w-full sm:w-auto">
          <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">Tarif Veritabanı &amp; Tablo Listesi</h2>
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
            Kaydedilen tüm sosyal medya tarifleri. Yemek adına veya link butonuna tıklayarak doğrudan tarife ulaşabilirsiniz.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Yemek adı, platform veya şef ara..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition placeholder-stone-400"
          />
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-stone-200 dark:border-stone-800 bg-stone-100/60 dark:bg-stone-800/70 text-stone-600 dark:text-stone-300 font-semibold uppercase tracking-wider text-[11px]">
              <th className="py-3 px-4 w-14">Görsel</th>
              <th
                onClick={() => toggleSort('title')}
                className="py-3 px-4 cursor-pointer hover:text-stone-900 dark:hover:text-stone-100 transition-colors"
              >
                <div className="flex items-center gap-1.5">
                  <span>Yemek Adı</span>
                  <ArrowUpDown className="w-3.5 h-3.5 text-stone-400" />
                </div>
              </th>
              <th className="py-3 px-4">Kaynak Platform</th>
              <th className="py-3 px-4">Kategori</th>
              <th className="py-3 px-4">Süre</th>
              <th
                onClick={() => toggleSort('rating')}
                className="py-3 px-4 cursor-pointer hover:text-stone-900 dark:hover:text-stone-100 transition-colors"
              >
                <div className="flex items-center gap-1.5">
                  <span>Puan</span>
                  <ArrowUpDown className="w-3.5 h-3.5 text-stone-400" />
                </div>
              </th>
              <th
                onClick={() => toggleSort('likes')}
                className="py-3 px-4 cursor-pointer hover:text-stone-900 dark:hover:text-stone-100 transition-colors"
              >
                <div className="flex items-center gap-1.5">
                  <span>Beğeni</span>
                  <ArrowUpDown className="w-3.5 h-3.5 text-stone-400" />
                </div>
              </th>
              <th className="py-3 px-4">Ekleyen</th>
              <th className="py-3 px-4 text-right">İşlemler / Bağlantı</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 dark:divide-stone-800 font-medium text-stone-700 dark:text-stone-200">
            {filteredRecipes.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center text-stone-400 dark:text-stone-500">
                  Aramanızla eşleşen herhangi bir tarif bulunamadı.
                </td>
              </tr>
            ) : (
              filteredRecipes.map((recipe) => {
                const platform = getPlatformInfo(recipe.sourcePlatform);
                const isLiked = isLikedByUser(recipe.id);
                const isOwner = user?.uid === recipe.authorId;

                return (
                  <tr
                    key={recipe.id}
                    onClick={() => onOpenDetail(recipe)}
                    className="hover:bg-orange-50/40 dark:hover:bg-stone-800/50 transition-colors cursor-pointer group"
                  >
                    {/* Thumbnail */}
                    <td className="py-2.5 px-4">
                      <div className="w-11 h-11 rounded-lg overflow-hidden bg-stone-100 dark:bg-stone-800 shrink-0 border border-stone-200 dark:border-stone-700">
                        {recipe.imageUrl ? (
                          <img
                            src={recipe.imageUrl}
                            alt={recipe.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-lg">🍲</div>
                        )}
                      </div>
                    </td>

                    {/* Dish Name (Clickable link to recipe or details) */}
                    <td className="py-2.5 px-4 font-semibold text-stone-900 dark:text-stone-100 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                      <div className="flex items-center gap-1.5">
                        <span className="line-clamp-1">{recipe.title}</span>
                        {recipe.creatorHandle && (
                          <span className="text-[11px] font-normal text-stone-400 dark:text-stone-500">({recipe.creatorHandle})</span>
                        )}
                      </div>
                    </td>

                    {/* Platform */}
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span
                        onClick={(e) => handleOpenLink(recipe.sourceUrl, e)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border ${platform.badgeBg} hover:opacity-80 transition cursor-pointer`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${platform.dotColor}`} />
                        <span>{platform.name}</span>
                        <ExternalLink className="w-3 h-3 ml-0.5 opacity-60" />
                      </span>
                    </td>

                    {/* Category */}
                    <td className="py-2.5 px-4 whitespace-nowrap text-stone-600 dark:text-stone-300">
                      {CATEGORY_LABELS[recipe.category] || recipe.category}
                    </td>

                    {/* Prep Time */}
                    <td className="py-2.5 px-4 whitespace-nowrap text-stone-500 dark:text-stone-400">
                      {recipe.prepTime ? (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-stone-400" />
                          {recipe.prepTime}
                        </span>
                      ) : (
                        '-'
                      )}
                    </td>

                    {/* Star Rating */}
                    <td className="py-2.5 px-4 whitespace-nowrap tabular-nums">
                      <div className="flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        <span className="font-bold text-stone-800 dark:text-stone-200">
                          {recipe.avgRating > 0 ? recipe.avgRating : '-'}
                        </span>
                        <span className="text-stone-400 dark:text-stone-500 text-[10px]">({recipe.ratingCount})</span>
                      </div>
                    </td>

                    {/* Likes */}
                    <td className="py-2.5 px-4 whitespace-nowrap tabular-nums">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleLike(recipe.id);
                        }}
                        className={`flex items-center gap-1 py-1 px-1.5 rounded-md transition-colors cursor-pointer ${
                          isLiked ? 'text-rose-600 font-bold' : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
                        <span>{recipe.likesCount}</span>
                      </button>
                    </td>

                    {/* Added By */}
                    <td className="py-2.5 px-4 whitespace-nowrap text-stone-500 dark:text-stone-400">
                      <span className="truncate max-w-[120px] inline-block">{recipe.authorName}</span>
                    </td>

                    {/* Actions: Direct Link to Social Post */}
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={(e) => handleOpenLink(recipe.sourceUrl, e)}
                          className="px-2.5 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium text-xs flex items-center gap-1 shadow-xs transition cursor-pointer"
                          title="Sosyal Medya Gönderisini Yeni Sekmede Aç"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Bağlantıyı Aç</span>
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenAddToList(recipe);
                          }}
                          className="p-1.5 rounded-lg border border-stone-200 dark:border-stone-700 text-stone-500 dark:text-stone-400 hover:text-orange-600 dark:hover:text-orange-400 hover:bg-orange-50 dark:hover:bg-stone-800 transition cursor-pointer"
                          title="Listeye Ekle"
                        >
                          <BookmarkPlus className="w-3.5 h-3.5" />
                        </button>

                        {isOwner && (
                          <button
                            onClick={(e) => handleDelete(recipe, e)}
                            className="p-1.5 rounded-lg border border-stone-200 dark:border-stone-700 text-stone-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition cursor-pointer"
                            title="Sil"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Table Footer info */}
      <div className="p-3 bg-stone-50 dark:bg-stone-800/40 border-t border-stone-200 dark:border-stone-800 text-xs text-stone-500 dark:text-stone-400 flex items-center justify-between">
        <span>Toplam {filteredRecipes.length} tarif listeleniyor</span>
        <span>Yemek ismine veya satıra tıklayarak yorumları okuyabilir ve puan verebilirsiniz.</span>
      </div>
    </div>
  );
};
