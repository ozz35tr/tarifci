import React, { useState } from 'react';
import { X, Check, Plus, FolderHeart, Bookmark } from 'lucide-react';
import { Recipe } from '../types/recipe';
import { useRecipes } from '../context/RecipeContext';

interface AddToListModalProps {
  recipe: Recipe | null;
  onClose: () => void;
}

export const AddToListModal: React.FC<AddToListModalProps> = ({ recipe, onClose }) => {
  const { userLists, toggleRecipeInList, isRecipeInList, createCustomList } = useRecipes();
  const [newListName, setNewListName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  if (!recipe) return null;

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    const listId = await createCustomList(newListName.trim());
    await toggleRecipeInList(listId, recipe.id);
    setNewListName('');
    setIsCreating(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] overflow-y-auto animate-in fade-in duration-150">
      <div className="relative w-full max-w-md bg-white dark:bg-stone-900 rounded-3xl shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden text-stone-900 dark:text-stone-100">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-stone-100 dark:border-stone-800 bg-stone-50 dark:bg-stone-900/80">
          <div>
            <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">Listeye Kaydet</h3>
            <p className="text-xs text-stone-500 dark:text-stone-400 truncate max-w-[260px]">{recipe.title}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-200/50 dark:hover:bg-stone-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Existing Lists */}
        <div className="p-5 space-y-2 max-h-72 overflow-y-auto">
          {userLists.map((list) => {
            const inList = isRecipeInList(list.id, recipe.id);
            return (
              <button
                key={list.id}
                onClick={() => toggleRecipeInList(list.id, recipe.id)}
                className={`w-full flex items-center justify-between p-3 rounded-2xl border transition text-left cursor-pointer ${
                  inList
                    ? 'border-orange-500 bg-orange-50/60 dark:bg-orange-950/30 text-orange-900 dark:text-orange-200'
                    : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800/50 text-stone-800 dark:text-stone-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      inList ? 'bg-orange-600 text-white' : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300'
                    }`}
                  >
                    <FolderHeart className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-stone-900 dark:text-stone-100">{list.name}</div>
                    <div className="text-[11px] text-stone-500 dark:text-stone-400">
                      {list.recipeIds.length} tarif
                    </div>
                  </div>
                </div>

                <div
                  className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                    inList
                      ? 'bg-orange-600 border-orange-600 text-white'
                      : 'border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800'
                  }`}
                >
                  {inList && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* Create New List toggle */}
        <div className="p-4 border-t border-stone-100 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/60">
          {!isCreating ? (
            <button
              onClick={() => setIsCreating(true)}
              className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-orange-700 dark:text-orange-400 hover:text-orange-800 dark:hover:text-orange-300 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Yeni Liste Oluştur</span>
            </button>
          ) : (
            <form onSubmit={handleCreateList} className="space-y-2">
              <input
                type="text"
                autoFocus
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                placeholder="Liste adı (örn: Pratik Kahvaltılıklar)"
                className="w-full px-3 py-2 text-xs bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder-stone-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="px-3 py-1.5 text-xs text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 transition cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={!newListName.trim()}
                  className="px-3 py-1.5 text-xs bg-orange-600 text-white font-semibold rounded-lg hover:bg-orange-700 disabled:opacity-40 transition cursor-pointer"
                >
                  Oluştur &amp; Ekle
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Footer Done */}
        <div className="p-3 border-t border-stone-100 dark:border-stone-800 bg-white dark:bg-stone-900 text-center">
          <button
            onClick={onClose}
            className="w-full py-2 bg-stone-900 hover:bg-stone-800 dark:bg-stone-800 dark:hover:bg-stone-700 text-white font-semibold text-xs rounded-xl transition cursor-pointer"
          >
            Tamam
          </button>
        </div>
      </div>
    </div>
  );
};
