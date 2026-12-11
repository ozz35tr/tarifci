import React, { useState } from 'react';
import {
  Search,
  Filter,
  Sparkles,
  TrendingUp,
  Flame,
  LayoutGrid,
  Table as TableIcon,
  Plus,
  Compass,
  UtensilsCrossed,
  Heart,
  Star,
  Bookmark,
  Share2,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { RecipeProvider, useRecipes } from './context/RecipeContext';
import { ThemeProvider } from './context/ThemeContext';
import { Recipe, RecipeCategory, SocialPlatform } from './types/recipe';
import { Navbar } from './components/Navbar';
import { BottomNav } from './components/BottomNav';
import { RecipeCard } from './components/RecipeCard';
import { RecipeTableView } from './components/RecipeTableView';
import { AddRecipeModal } from './components/AddRecipeModal';
import { RecipeDetailModal } from './components/RecipeDetailModal';
import { AddToListModal } from './components/AddToListModal';
import { CustomListsView } from './components/CustomListsView';
import { AuthModal } from './components/AuthModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { CATEGORY_LABELS } from './utils/platformHelpers';

function MainApp() {
  const { user, redirectFailed } = useAuth();
  const { recipes } = useRecipes();

  // Navigation tab: 'explore' | 'my-recipes' | 'table-view' | 'lists'
  const [currentTab, setCurrentTab] = useState<'explore' | 'my-recipes' | 'table-view' | 'lists'>('explore');

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedPlatform, setSelectedPlatform] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'popular' | 'rating' | 'newest'>('popular');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [detailRecipe, setDetailRecipe] = useState<Recipe | null>(null);
  const [listTargetRecipe, setListTargetRecipe] = useState<Recipe | null>(null);

  React.useEffect(() => {
    if (redirectFailed) {
      setIsAuthModalOpen(true);
    }
  }, [redirectFailed]);

  // Filter recipes according to active tab and filters
  const displayRecipes = recipes.filter((recipe) => {
    // If in "my-recipes", only show recipes created by current user or in wishlist
    if (currentTab === 'my-recipes') {
      if (!user) return true; // show all for guest demonstration or prompt login
      return recipe.authorId === user.uid;
    }

    // Category filter
    if (selectedCategory !== 'all' && recipe.category !== selectedCategory) {
      return false;
    }

    // Platform filter
    if (selectedPlatform !== 'all' && recipe.sourcePlatform !== selectedPlatform) {
      return false;
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = recipe.title.toLowerCase().includes(q);
      const matchCreator = recipe.creatorHandle?.toLowerCase().includes(q);
      const matchDesc = recipe.description?.toLowerCase().includes(q);
      return matchTitle || matchCreator || matchDesc;
    }

    return true;
  });

  // Sort recipes
  const sortedRecipes = [...displayRecipes].sort((a, b) => {
    if (sortBy === 'popular') {
      return b.likesCount - a.likesCount;
    }
    if (sortBy === 'rating') {
      return b.avgRating - a.avgRating;
    }
    // newest
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <div className="min-h-dvh w-full max-w-full overflow-x-hidden bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100 font-sans flex flex-col selection:bg-orange-500 selection:text-white transition-colors">
      {/* Top Navigation */}
      <Navbar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        onOpenAddModal={() => setIsAddModalOpen(true)}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full overflow-x-hidden mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 pb-24 md:pb-12">
        {/* VIEW 1: EXPLORE FEED / POPULAR RECIPES */}
        {currentTab === 'explore' && (
          <div className="space-y-6">
            {/* Hero / Editorial Banner */}
            <div className="relative rounded-3xl bg-gradient-to-r from-orange-600 to-amber-600 text-white p-6 sm:p-8 overflow-hidden shadow-sm">
              <div className="relative z-10 max-w-2xl">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-semibold text-white mb-3">
                  <Flame className="w-3.5 h-3.5 text-amber-200" />
                  <span>Sosyal Medya Lezzet Keşfi</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  Sosyal Medyada Gördüğünüz Tüm Nefis Tarifleri Tek Defterde Toplayın
                </h1>
                <p className="mt-2 text-xs sm:text-sm text-orange-100 leading-relaxed max-w-xl">
                  Instagram, TikTok, YouTube veya Facebook'taki tarif linklerini yapıştırın; fotoğraf, malzeme ve püf noktalarıyla kart veya tablo halinde saklayın.
                </p>

                {/* Hero CTAs */}
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => setIsAddModalOpen(true)}
                    className="px-4 py-2.5 bg-white text-orange-700 font-bold text-xs rounded-xl hover:bg-orange-50 transition shadow-sm cursor-pointer flex items-center gap-2 active:scale-95"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Hemen Tarif Ekle</span>
                  </button>

                  <button
                    onClick={() => setCurrentTab('table-view')}
                    className="px-4 py-2.5 bg-black/20 hover:bg-black/30 backdrop-blur-md text-white font-medium text-xs rounded-xl transition cursor-pointer flex items-center gap-2"
                  >
                    <TableIcon className="w-4 h-4" />
                    <span>Tablo Olarak İncele</span>
                  </button>
                </div>
              </div>

              {/* Decorative culinary glow */}
              <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-15 pointer-events-none hidden md:flex items-center justify-center">
                <UtensilsCrossed className="w-64 h-64 text-white" />
              </div>
            </div>

            {/* Filter and Search Controls Bar */}
            <div className="space-y-4">
              <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                {/* Search Input */}
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tarif adı, şef veya malzeme ara..."
                    className="w-full pl-10 pr-4 py-2.5 text-xs bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-900 dark:text-stone-100 placeholder-stone-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 shadow-xs transition"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 text-xs"
                    >
                      Temizle
                    </button>
                  )}
                </div>

                {/* Platform filter & Sort & View toggle */}
                <div className="flex flex-wrap items-center gap-2.5">
                  {/* Platform Filter */}
                  <select
                    value={selectedPlatform}
                    onChange={(e) => setSelectedPlatform(e.target.value)}
                    className="px-3 py-2 text-xs font-medium bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 text-stone-700 dark:text-stone-200 cursor-pointer shadow-xs"
                  >
                    <option value="all">Tüm Platformlar</option>
                    <option value="instagram">Instagram</option>
                    <option value="tiktok">TikTok</option>
                    <option value="youtube">YouTube</option>
                    <option value="facebook">Facebook</option>
                    <option value="pinterest">Pinterest</option>
                    <option value="web">Web Blog</option>
                  </select>

                  {/* Sort Filter */}
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'popular' | 'rating' | 'newest')}
                    className="px-3 py-2 text-xs font-medium bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 text-stone-700 dark:text-stone-200 cursor-pointer shadow-xs"
                  >
                    <option value="popular">En Popüler (Beğeni)</option>
                    <option value="rating">En Yüksek Puanlılar</option>
                    <option value="newest">En Yeniler</option>
                  </select>

                  {/* View Mode Toggle: Cards / Table */}
                  <div className="flex items-center p-1 bg-stone-200/70 dark:bg-stone-800 rounded-xl">
                    <button
                      onClick={() => setViewMode('cards')}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        viewMode === 'cards' ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs' : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
                      }`}
                      title="Kart Görünümü"
                    >
                      <LayoutGrid className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setViewMode('table')}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        viewMode === 'table' ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs' : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
                      }`}
                      title="Tablo Görünümü"
                    >
                      <TableIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Category Filter Tabs (Interactive Segmented Buttons) */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
                <button
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-orange-600 text-white shadow-xs'
                      : 'bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-800 hover:bg-stone-100 dark:hover:bg-stone-800'
                  }`}
                >
                  Tümü ({recipes.length})
                </button>
                {Object.entries(CATEGORY_LABELS).map(([catKey, catLabel]) => {
                  const catCount = recipes.filter((r) => r.category === catKey).length;
                  return (
                    <button
                      key={catKey}
                      onClick={() => setSelectedCategory(catKey)}
                      className={`px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                        selectedCategory === catKey
                          ? 'bg-orange-600 text-white shadow-xs'
                          : 'bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-800 hover:bg-stone-100 dark:hover:bg-stone-800'
                      }`}
                    >
                      <span>{catLabel}</span>
                      <span className="text-[10px] opacity-75 tabular-nums">({catCount})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Content Display: Cards vs Table */}
            {sortedRecipes.length === 0 ? (
              <div className="text-center py-16 bg-white dark:bg-stone-900 rounded-3xl border border-stone-200 dark:border-stone-800 p-8">
                <UtensilsCrossed className="w-12 h-12 mx-auto text-stone-300 dark:text-stone-600 mb-2" />
                <h3 className="text-base font-bold text-stone-800 dark:text-stone-100">
                  {recipes.length === 0 ? 'Henüz Tarif Eklenmedi' : 'Tarif Bulunamadı'}
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 max-w-sm mx-auto mb-4">
                  {recipes.length === 0
                    ? 'Instagram, TikTok, YouTube veya web üzerindeki favori yemek tariflerinizi hemen ekleyip kendi defterinizi oluşturun.'
                    : 'Arama kriterlerinize uygun tarif bulunamadı. Filtreleri sıfırlayabilir veya sosyal medyadan yeni bir tarif linki ekleyebilirsiniz.'}
                </p>
                {recipes.length === 0 ? (
                  <button
                    onClick={() => setIsAddModalOpen(true)}
                    className="px-5 py-2.5 bg-orange-600 text-white text-xs font-bold rounded-xl hover:bg-orange-700 transition shadow-sm cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>İlk Tarifi Ekle</span>
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('all');
                      setSelectedPlatform('all');
                    }}
                    className="px-4 py-2 bg-stone-900 dark:bg-stone-800 text-white text-xs font-semibold rounded-xl hover:bg-stone-800 dark:hover:bg-stone-700 transition cursor-pointer"
                  >
                    Filtreleri Temizle
                  </button>
                )}
              </div>
            ) : viewMode === 'cards' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {sortedRecipes.map((recipe) => (
                  <RecipeCard
                    key={recipe.id}
                    recipe={recipe}
                    onOpenDetail={setDetailRecipe}
                    onOpenAddToList={setListTargetRecipe}
                  />
                ))}
              </div>
            ) : (
              <RecipeTableView
                recipes={sortedRecipes}
                onOpenDetail={setDetailRecipe}
                onOpenAddToList={setListTargetRecipe}
              />
            )}
          </div>
        )}

        {/* VIEW 2: MY RECIPES (TARİF DEFTERİM) */}
        {currentTab === 'my-recipes' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-stone-200 dark:border-stone-800">
              <div>
                <h1 className="text-xl font-bold text-stone-900 dark:text-stone-100">Tarif Defterim</h1>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  Sosyal medyadan kaydettiğiniz ve kendi eklediğiniz özel tarifleriniz.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsAddModalOpen(true)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-orange-600 text-white text-xs font-semibold rounded-xl hover:bg-orange-700 transition shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Yeni Tarif Ekle</span>
                </button>
              </div>
            </div>

            {sortedRecipes.length === 0 ? (
              <div className="text-center py-20 bg-white dark:bg-stone-900 rounded-3xl border border-stone-200 dark:border-stone-800 p-8">
                <Bookmark className="w-12 h-12 mx-auto text-stone-300 dark:text-stone-600 mb-2" />
                <h3 className="text-base font-bold text-stone-800 dark:text-stone-100">Defterinizde Henüz Tarif Yok</h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 max-w-sm mx-auto mb-4">
                  Instagram veya TikTok'ta gördüğünüz lezzetli tariflerin linkini kopyalayıp hemen ekleyin.
                </p>
                <button
                  onClick={() => setIsAddModalOpen(true)}
                  className="px-5 py-2.5 bg-orange-600 text-white text-xs font-bold rounded-xl hover:bg-orange-700 transition shadow-sm"
                >
                  İlk Tarifinizi Kaydedin
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {sortedRecipes.map((recipe) => (
                  <RecipeCard
                    key={recipe.id}
                    recipe={recipe}
                    onOpenDetail={setDetailRecipe}
                    onOpenAddToList={setListTargetRecipe}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* VIEW 3: DEDICATED TABLE VIEW */}
        {currentTab === 'table-view' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between pb-2">
              <div>
                <h1 className="text-xl font-bold text-stone-900 dark:text-stone-100">Tablo &amp; Bağlantı Listesi</h1>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  Tüm tarifleri bir tabloda inceleyin, yemek ismine veya bağlantı butonuna basarak doğrudan gönderiye ulaşın.
                </p>
              </div>

              <button
                onClick={() => setIsAddModalOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2 bg-orange-600 text-white text-xs font-semibold rounded-xl hover:bg-orange-700 transition shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tarif Ekle</span>
              </button>
            </div>

            <RecipeTableView
              recipes={recipes}
              onOpenDetail={setDetailRecipe}
              onOpenAddToList={setListTargetRecipe}
            />
          </div>
        )}

        {/* VIEW 4: CUSTOM LISTS (ÖZEL LİSTELERİM) */}
        {currentTab === 'lists' && (
          <CustomListsView
            onOpenDetail={setDetailRecipe}
            onOpenAddToList={setListTargetRecipe}
            onOpenAddRecipe={() => setIsAddModalOpen(true)}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-stone-900 border-t border-stone-200 dark:border-stone-800 py-6 text-xs text-stone-500 dark:text-stone-400 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-stone-900 dark:text-stone-100">Tariffci</span>
            <span>·</span>
            <span>Sosyal Medya Yemek Tarifleri Defteri &amp; Keşfet Platformu</span>
          </div>
          <div className="flex items-center gap-4 text-stone-400 dark:text-stone-500">
            <span>Progressive Web App (PWA) Destekli</span>
            <span>·</span>
            <span>Firebase Firestore Güvencesiyle</span>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar (touch ergonomics) */}
      <BottomNav
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        onOpenAddModal={() => setIsAddModalOpen(true)}
      />

      {/* Offline Status Toast */}
      <OfflineIndicator />

      {/* Modals */}
      <AddRecipeModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
      />

      <RecipeDetailModal
        recipe={detailRecipe}
        onClose={() => setDetailRecipe(null)}
        onOpenAddToList={(r) => {
          setDetailRecipe(null);
          setListTargetRecipe(r);
        }}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
      />

      <AddToListModal
        recipe={listTargetRecipe}
        onClose={() => setListTargetRecipe(null)}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <RecipeProvider>
          <MainApp />
        </RecipeProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
