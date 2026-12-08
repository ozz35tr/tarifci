import React from 'react';
import { Compass, LayoutGrid, Table, BookmarkCheck, Plus } from 'lucide-react';

interface BottomNavProps {
  currentTab: 'explore' | 'my-recipes' | 'table-view' | 'lists';
  setCurrentTab: (tab: 'explore' | 'my-recipes' | 'table-view' | 'lists') => void;
  onOpenAddModal: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentTab,
  setCurrentTab,
  onOpenAddModal,
}) => {
  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-stone-900/95 backdrop-blur-md border-t border-stone-200 dark:border-stone-800 px-3 py-1.5 pb-safe shadow-lg transition-colors">
      <div className="grid grid-cols-5 items-center justify-between text-center max-w-md mx-auto">
        {/* Tab 1: Explore */}
        <button
          onClick={() => setCurrentTab('explore')}
          className={`flex flex-col items-center justify-center py-1 transition-colors ${
            currentTab === 'explore' ? 'text-orange-600 dark:text-orange-400 font-semibold' : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
          }`}
        >
          <Compass className="w-5 h-5" />
          <span className="text-[10px] mt-1 tracking-tight">Keşfet</span>
        </button>

        {/* Tab 2: My Recipes */}
        <button
          onClick={() => setCurrentTab('my-recipes')}
          className={`flex flex-col items-center justify-center py-1 transition-colors ${
            currentTab === 'my-recipes' ? 'text-orange-600 dark:text-orange-400 font-semibold' : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
          }`}
        >
          <LayoutGrid className="w-5 h-5" />
          <span className="text-[10px] mt-1 tracking-tight">Defterim</span>
        </button>

        {/* Action: Add Recipe */}
        <div className="flex items-center justify-center">
          <button
            onClick={onOpenAddModal}
            className="w-11 h-11 rounded-2xl bg-orange-600 text-white flex items-center justify-center shadow-md shadow-orange-600/30 active:scale-95 transition-transform cursor-pointer"
            aria-label="Tarif Ekle"
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>

        {/* Tab 3: Table View */}
        <button
          onClick={() => setCurrentTab('table-view')}
          className={`flex flex-col items-center justify-center py-1 transition-colors ${
            currentTab === 'table-view' ? 'text-orange-600 dark:text-orange-400 font-semibold' : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
          }`}
        >
          <Table className="w-5 h-5" />
          <span className="text-[10px] mt-1 tracking-tight">Tablo</span>
        </button>

        {/* Tab 4: Custom Lists */}
        <button
          onClick={() => setCurrentTab('lists')}
          className={`flex flex-col items-center justify-center py-1 transition-colors ${
            currentTab === 'lists' ? 'text-orange-600 dark:text-orange-400 font-semibold' : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
          }`}
        >
          <BookmarkCheck className="w-5 h-5" />
          <span className="text-[10px] mt-1 tracking-tight">Listeler</span>
        </button>
      </div>
    </div>
  );
};
