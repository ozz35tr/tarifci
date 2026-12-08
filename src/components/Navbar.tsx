import React from 'react';
import { Plus, UtensilsCrossed, User as UserIcon, LogIn, LayoutGrid, Table, BookmarkCheck, Compass } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  currentTab: 'explore' | 'my-recipes' | 'table-view' | 'lists';
  setCurrentTab: (tab: 'explore' | 'my-recipes' | 'table-view' | 'lists') => void;
  onOpenAddModal: () => void;
  onOpenAuthModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  setCurrentTab,
  onOpenAddModal,
  onOpenAuthModal,
}) => {
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark (Single text element wordmark) */}
        <button
          onClick={() => setCurrentTab('explore')}
          className="text-xl font-bold tracking-tight text-stone-900 whitespace-nowrap shrink-0 flex items-center gap-2 cursor-pointer"
        >
          <div className="w-8 h-8 rounded-lg bg-orange-600 flex items-center justify-center text-white shadow-xs">
            <UtensilsCrossed className="w-4 h-4" />
          </div>
          <span>Tariffci</span>
        </button>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600">
          <button
            onClick={() => setCurrentTab('explore')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 ${
              currentTab === 'explore' ? 'text-orange-600 font-semibold' : 'hover:text-stone-900'
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>Keşfet</span>
          </button>

          <button
            onClick={() => setCurrentTab('my-recipes')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 ${
              currentTab === 'my-recipes' ? 'text-orange-600 font-semibold' : 'hover:text-stone-900'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            <span>Tarif Defterim</span>
          </button>

          <button
            onClick={() => setCurrentTab('table-view')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 ${
              currentTab === 'table-view' ? 'text-orange-600 font-semibold' : 'hover:text-stone-900'
            }`}
          >
            <Table className="w-4 h-4" />
            <span>Tablo Görünümü</span>
          </button>

          <button
            onClick={() => setCurrentTab('lists')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 ${
              currentTab === 'lists' ? 'text-orange-600 font-semibold' : 'hover:text-stone-900'
            }`}
          >
            <BookmarkCheck className="w-4 h-4" />
            <span>Özel Listelerim</span>
          </button>
        </nav>

        {/* Zone 3: 1 primary action + PWA install + profile */}
        <div className="flex items-center gap-3 shrink-0">
          <PWAInstallButton compact />

          <button
            onClick={onOpenAddModal}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-orange-600 rounded-xl hover:bg-orange-700 transition shadow-xs cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tarif Kaydet</span>
          </button>

          <button
            onClick={onOpenAuthModal}
            className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-stone-200 text-stone-700 hover:bg-stone-50 transition cursor-pointer"
            title={user ? user.displayName : 'Giriş Yap'}
          >
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName}
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-lg object-cover ring-1 ring-stone-200"
              />
            ) : (
              <div className="w-7 h-7 rounded-lg bg-stone-100 flex items-center justify-center text-stone-600">
                <UserIcon className="w-4 h-4" />
              </div>
            )}
            <span className="hidden sm:inline text-xs font-medium max-w-[100px] truncate">
              {user ? user.displayName : 'Giriş Yap'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
