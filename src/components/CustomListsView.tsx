import React, { useState } from 'react';
import { FolderHeart, Plus, Trash2, ArrowLeft, BookmarkCheck, Utensils } from 'lucide-react';
import { useRecipes } from '../context/RecipeContext';
import { Recipe } from '../types/recipe';
import { RecipeCard } from './RecipeCard';

interface CustomListsViewProps {
  onOpenDetail: (recipe: Recipe) => void;
  onOpenAddToList: (recipe: Recipe) => void;
  onOpenAddRecipe: () => void;
}

export const CustomListsView: React.FC<CustomListsViewProps> = ({
  onOpenDetail,
  onOpenAddToList,
  onOpenAddRecipe,
}) => {
  const { userLists, recipes, createCustomList, deleteCustomList } = useRecipes();
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [newListName, setNewListName] = useState('');
  const [newListDesc, setNewListDesc] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  const selectedList = userLists.find((l) => l.id === selectedListId) || null;
  const listRecipes = selectedList
    ? recipes.filter((r) => selectedList.recipeIds.includes(r.id))
    : [];

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    const newId = await createCustomList(newListName.trim(), newListDesc.trim());
    setNewListName('');
    setNewListDesc('');
    setShowCreateModal(false);
    setSelectedListId(newId);
  };

  const handleDelete = async (listId: string, name: string) => {
    if (confirm(`"${name}" listesini silmek istediğinize emin misiniz?`)) {
      await deleteCustomList(listId);
      if (selectedListId === listId) {
        setSelectedListId(null);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* If viewing a specific list */}
      {selectedList ? (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-stone-200">
            <button
              onClick={() => setSelectedListId(null)}
              className="flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900 transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Tüm Listelerime Dön</span>
            </button>

            {selectedList.id !== 'list-wishlist' && selectedList.id !== 'list-favorites' && (
              <button
                onClick={() => handleDelete(selectedList.id, selectedList.name)}
                className="flex items-center gap-1 text-xs text-stone-400 hover:text-red-600 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Listeyi Sil</span>
              </button>
            )}
          </div>

          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-orange-600 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                <FolderHeart className="w-4 h-4" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-stone-900">{selectedList.name}</h1>
                <p className="text-xs text-stone-500 mt-0.5">
                  {selectedList.description || `${listRecipes.length} tarif bu listede kayıtlı`}
                </p>
              </div>
            </div>
          </div>

          {/* Recipes in this list */}
          {listRecipes.length === 0 ? (
            <div className="py-16 text-center bg-white rounded-3xl border border-stone-200 p-8">
              <Utensils className="w-10 h-10 mx-auto text-stone-300 mb-2" />
              <h3 className="text-base font-semibold text-stone-800">Bu listede henüz tarif yok</h3>
              <p className="text-xs text-stone-500 max-w-sm mx-auto mt-1 mb-4">
                Keşfet sayfasından beğendiğiniz tarifleri veya yeni ekleyeceğiniz linkleri bu listeye kaydedebilirsiniz.
              </p>
              <button
                onClick={onOpenAddRecipe}
                className="px-4 py-2 bg-orange-600 text-white rounded-xl text-xs font-semibold hover:bg-orange-700 transition"
              >
                + Yeni Tarif Ekle
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {listRecipes.map((recipe) => (
                <RecipeCard
                  key={recipe.id}
                  recipe={recipe}
                  onOpenDetail={onOpenDetail}
                  onOpenAddToList={onOpenAddToList}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Overview of all lists */
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-stone-900">Özel Tarif Listelerim</h1>
              <p className="text-xs text-stone-500 mt-0.5">
                Tariflerinizi isteklerinize, menülerinize ve damak zevkinize göre ayrı listelerde organize edin.
              </p>
            </div>

            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-orange-600 text-white rounded-xl text-xs font-semibold hover:bg-orange-700 transition shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Yeni Liste Oluştur</span>
            </button>
          </div>

          {/* Lists Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {userLists.map((list) => {
              const count = list.recipeIds.length;
              return (
                <div
                  key={list.id}
                  onClick={() => setSelectedListId(list.id)}
                  className="group p-5 bg-white rounded-2xl border border-stone-200 shadow-xs hover:shadow-md hover:border-orange-300 transition-all cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 group-hover:bg-orange-600 group-hover:text-white transition-colors flex items-center justify-center">
                        <FolderHeart className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-bold text-stone-400 tabular-nums">
                        {count} Tarif
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-stone-900 group-hover:text-orange-600 transition-colors">
                      {list.name}
                    </h3>
                    {list.description && (
                      <p className="text-xs text-stone-500 mt-1 line-clamp-2 leading-relaxed">
                        {list.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-orange-600 font-semibold">
                    <span>Tarifleri Görüntüle</span>
                    <span>&rarr;</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Modal: Create List */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-stone-200">
            <h3 className="text-base font-bold text-stone-900 mb-1">Yeni Tarif Listesi Oluştur</h3>
            <p className="text-xs text-stone-500 mb-4">Örn: "Diyet Menüsü", "Misafir Yemekleri", "Hızlı Tatlılar"</p>

            <form onSubmit={handleCreateList} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-800 mb-1">Liste Adı</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  placeholder="Liste adı..."
                  className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-800 mb-1">Açıklama (İsteğe Bağlı)</label>
                <input
                  type="text"
                  value={newListDesc}
                  onChange={(e) => setNewListDesc(e.target.value)}
                  placeholder="Bu listenin amacı..."
                  className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs text-stone-600 hover:text-stone-900 font-medium"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={!newListName.trim()}
                  className="px-4 py-2 text-xs bg-orange-600 text-white font-semibold rounded-xl hover:bg-orange-700 disabled:opacity-40"
                >
                  Listeyi Oluştur
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
