import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  increment,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from './AuthContext';
import { Recipe, RecipeComment, UserList } from '../types/recipe';
import { INITIAL_RECIPES } from '../data/initialRecipes';
import { toTurkishTitleCase } from '../utils/platformHelpers';

interface RecipeContextType {
  recipes: Recipe[];
  userLists: UserList[];
  loading: boolean;
  activeListId: string | null;
  setActiveListId: (listId: string | null) => void;
  addRecipe: (
    recipeData: Omit<
      Recipe,
      | 'id'
      | 'authorId'
      | 'authorName'
      | 'likesCount'
      | 'ratingCount'
      | 'ratingSum'
      | 'avgRating'
      | 'commentsCount'
      | 'createdAt'
    >
  ) => Promise<string>;
  deleteRecipe: (recipeId: string) => Promise<void>;
  toggleLike: (recipeId: string) => Promise<boolean>;
  isLikedByUser: (recipeId: string) => boolean;
  rateRecipe: (recipeId: string, score: number) => Promise<void>;
  getUserRating: (recipeId: string) => number | null;
  addComment: (recipeId: string, content: string) => Promise<void>;
  getRecipeComments: (recipeId: string) => Promise<RecipeComment[]>;
  createCustomList: (name: string, description?: string, icon?: string) => Promise<string>;
  deleteCustomList: (listId: string) => Promise<void>;
  toggleRecipeInList: (listId: string, recipeId: string) => Promise<void>;
  isRecipeInList: (listId: string, recipeId: string) => boolean;
  refreshRecipes: () => Promise<void>;
}

const RecipeContext = createContext<RecipeContextType | undefined>(undefined);

const LOCAL_STORAGE_RECIPES = 'tarifbox_recipes_cache';
const LOCAL_STORAGE_LISTS = 'tarifbox_lists_cache';
const LOCAL_STORAGE_LIKES = 'tarifbox_user_likes';
const LOCAL_STORAGE_RATINGS = 'tarifbox_user_ratings';
const LOCAL_STORAGE_COMMENTS = 'tarifbox_recipe_comments';

function stripUndefined<T extends object>(obj: T): T {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned as T;
}

function buildDefaultLists(ownerId: string): UserList[] {
  const suffix = ownerId === 'default' ? '' : `-${ownerId.slice(0, 12)}`;
  const now = new Date().toISOString();
  return [
    {
      id: `list-wishlist${suffix}`,
      userId: ownerId,
      name: 'Denenmek Üzere (İstek Listesi)',
      description: 'Sosyal medyada görüp ilk fırsatta denemek istediğim tarifler',
      icon: 'Bookmark',
      recipeIds: ['seed-san-sebastian', 'seed-truffle-pasta'],
      createdAt: now,
    },
    {
      id: `list-favorites${suffix}`,
      userId: ownerId,
      name: 'Favorilerim & Beğendiklerim',
      description: 'Daha önce yapıp bayıldığım ve puanladığım tarifler',
      icon: 'Heart',
      recipeIds: ['seed-butter-chicken', 'seed-avocado-toast'],
      createdAt: now,
    },
  ];
}

export const RecipeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, firebaseUser, authReady } = useAuth();

  const [recipes, setRecipes] = useState<Recipe[]>(() => {
    const cached = localStorage.getItem(LOCAL_STORAGE_RECIPES);
    if (!cached) return INITIAL_RECIPES;
    try {
      const parsed = JSON.parse(cached) as Recipe[];
      return parsed.map((item) => ({
        ...item,
        title: toTurkishTitleCase(item.title || ''),
      }));
    } catch {
      return INITIAL_RECIPES;
    }
  });

  const [userLists, setUserLists] = useState<UserList[]>(() => {
    const cached = localStorage.getItem(LOCAL_STORAGE_LISTS);
    if (cached) return JSON.parse(cached);
    return buildDefaultLists('default');
  });

  const [likedRecipeIds, setLikedRecipeIds] = useState<Set<string>>(() => {
    const cached = localStorage.getItem(LOCAL_STORAGE_LIKES);
    return cached ? new Set(JSON.parse(cached)) : new Set(['seed-truffle-pasta']);
  });

  const [userRatings, setUserRatings] = useState<Record<string, number>>(() => {
    const cached = localStorage.getItem(LOCAL_STORAGE_RATINGS);
    return cached ? JSON.parse(cached) : { 'seed-truffle-pasta': 5 };
  });

  const [loading] = useState(false);
  const [activeListId, setActiveListId] = useState<string | null>(null);

  // Sync state to local storage for offline PWA resilience
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_RECIPES, JSON.stringify(recipes));
  }, [recipes]);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_LISTS, JSON.stringify(userLists));
  }, [userLists]);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_LIKES, JSON.stringify(Array.from(likedRecipeIds)));
  }, [likedRecipeIds]);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_RATINGS, JSON.stringify(userRatings));
  }, [userRatings]);

  // Helper: Check if a real authenticated Firebase user is active
  const activeFirebaseUid = firebaseUser?.uid || null;

  // Fetch Recipes from Firestore (combine with starter recipes so feed is never empty)
  const refreshRecipes = useCallback(async () => {
    try {
      const q = query(collection(db, 'recipes'), orderBy('createdAt', 'desc'), limit(80));
      const snapshot = await getDocs(q);

      if (!snapshot.empty) {
        const loaded: Recipe[] = [];
        const loadedIds = new Set<string>();
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as Omit<Recipe, 'id'>;
          loaded.push({
            ...data,
            id: docSnap.id,
            title: toTurkishTitleCase(data.title || ''),
          } as Recipe);
          loadedIds.add(docSnap.id);
        });
        // Include starter recipes that haven't been persisted yet
        const missingSeeds = INITIAL_RECIPES.filter((seed) => !loadedIds.has(seed.id));
        setRecipes([...loaded, ...missingSeeds]);
      }
    } catch (err) {
      console.warn('Firestore getDocs fallback to cache:', err);
    }
  }, []);

  useEffect(() => {
    refreshRecipes();
  }, [refreshRecipes, activeFirebaseUid]);

  // Refresh recipes when returning to app/tab so cross-device additions appear automatically
  useEffect(() => {
    let lastFetch = Date.now();
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastFetch > 15000) {
        lastFetch = Date.now();
        refreshRecipes();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [refreshRecipes]);

  // Load or initialize the authenticated Google user's custom lists from Firestore
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const uid = firebaseUser.uid;
    let active = true;

    const loadUserLists = async () => {
      try {
        const q = query(collection(db, 'user_lists'), where('userId', '==', uid), limit(50));
        const snapshot = await getDocs(q);
        if (!active) return;

        if (snapshot.empty) {
          const defaults = buildDefaultLists(uid);
          setUserLists(defaults);
          for (const list of defaults) {
            await setDoc(doc(db, 'user_lists', list.id), stripUndefined(list));
          }
        } else {
          const fetched: UserList[] = [];
          snapshot.forEach((d) => fetched.push({ id: d.id, ...d.data() } as UserList));
          setUserLists(fetched);
        }
      } catch (err) {
        console.warn('Could not load user_lists from Firestore, using cached lists:', err);
      }
    };

    loadUserLists();
    return () => {
      active = false;
    };
  }, [authReady, firebaseUser]);

  // Add Recipe
  const addRecipe = async (
    recipeData: Omit<
      Recipe,
      | 'id'
      | 'authorId'
      | 'authorName'
      | 'likesCount'
      | 'ratingCount'
      | 'ratingSum'
      | 'avgRating'
      | 'commentsCount'
      | 'createdAt'
    >
  ): Promise<string> => {
    const id = 'rec-' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
    const authorId = activeFirebaseUid || user?.uid || 'guest-user';
    const authorName = (user?.displayName || firebaseUser?.displayName || 'Misafir Kullanıcı').slice(0, 100);
    const authorPhoto = user?.photoURL || firebaseUser?.photoURL || undefined;

    const newRecipe: Recipe = stripUndefined({
      ...recipeData,
      title: toTurkishTitleCase(recipeData.title).slice(0, 120),
      sourceUrl: recipeData.sourceUrl.slice(0, 500),
      creatorHandle: recipeData.creatorHandle?.trim() ? recipeData.creatorHandle.trim().slice(0, 80) : undefined,
      description: (recipeData.description || '').slice(0, 2000),
      id,
      authorId,
      authorName,
      authorPhoto,
      likesCount: 0,
      ratingSum: 0,
      ratingCount: 0,
      avgRating: 0,
      commentsCount: 0,
      createdAt: new Date().toISOString(),
    });

    // Persist to Firestore when authenticated with Google / Firebase Auth
    if (activeFirebaseUid) {
      if (newRecipe.imageUrl && newRecipe.imageUrl.length > 750000) {
        throw new Error('Seçtiğiniz görsel boyutu çok büyük. Lütfen daha küçük bir fotoğraf seçin.');
      }
      try {
        await setDoc(doc(db, 'recipes', id), newRecipe);
      } catch (err: unknown) {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code)
            : '';
        if (code === 'permission-denied') {
          throw new Error(
            'Firestore yazma izni reddedildi. Firebase Console → Firestore Database → Rules kurallarının yayınlandığından emin olun.'
          );
        }
        throw new Error(
          err instanceof Error && err.message
            ? `Buluta kaydedilemedi: ${err.message}`
            : 'Tarif buluta kaydedilirken bir hata oluştu.'
        );
      }
    }

    // Update local state after cloud write succeeds (or immediately in local/demo mode)
    setRecipes((prev) => [newRecipe, ...prev]);

    return id;
  };

  // Delete Recipe
  const deleteRecipe = async (recipeId: string) => {
    setRecipes((prev) => prev.filter((r) => r.id !== recipeId));
    setUserLists((prev) =>
      prev.map((l) => ({
        ...l,
        recipeIds: l.recipeIds.filter((id) => id !== recipeId),
      }))
    );

    if (activeFirebaseUid) {
      try {
        await deleteDoc(doc(db, 'recipes', recipeId));
      } catch (err) {
        console.warn('Failed to delete from Firestore (deleted locally):', err);
      }
    }
  };

  // Toggle Like
  const toggleLike = async (recipeId: string): Promise<boolean> => {
    const isCurrentlyLiked = likedRecipeIds.has(recipeId);
    const nextState = !isCurrentlyLiked;

    setLikedRecipeIds((prev) => {
      const copy = new Set(prev);
      if (nextState) copy.add(recipeId);
      else copy.delete(recipeId);
      return copy;
    });

    setRecipes((prev) =>
      prev.map((r) => {
        if (r.id === recipeId) {
          const newCount = Math.max(0, r.likesCount + (nextState ? 1 : -1));
          return { ...r, likesCount: newCount };
        }
        return r;
      })
    );

    if (activeFirebaseUid) {
      try {
        const likeRef = doc(db, 'recipes', recipeId, 'likes', activeFirebaseUid);
        if (nextState) {
          await setDoc(likeRef, {
            recipeId,
            userId: activeFirebaseUid,
            createdAt: new Date().toISOString(),
          });
        } else {
          await deleteDoc(likeRef);
        }

        if (!recipeId.startsWith('seed-')) {
          await updateDoc(doc(db, 'recipes', recipeId), {
            likesCount: increment(nextState ? 1 : -1),
            updatedAt: new Date().toISOString(),
          });
        }
      } catch (err) {
        console.warn('Like sync error:', err);
      }
    }

    return nextState;
  };

  const isLikedByUser = (recipeId: string) => likedRecipeIds.has(recipeId);

  // Rate Recipe
  const rateRecipe = async (recipeId: string, score: number) => {
    const previousScore = userRatings[recipeId] || null;
    const target = recipes.find((r) => r.id === recipeId);

    let computedUpdate: { ratingSum: number; ratingCount: number; avgRating: number } | null = null;
    if (target) {
      let newSum = target.ratingSum;
      let newCount = target.ratingCount;
      if (previousScore !== null) {
        newSum = newSum - previousScore + score;
      } else {
        newSum = newSum + score;
        newCount = newCount + 1;
      }
      const avg = newCount > 0 ? Number((newSum / newCount).toFixed(1)) : 0;
      computedUpdate = { ratingSum: newSum, ratingCount: newCount, avgRating: avg };
    }

    setUserRatings((prev) => ({ ...prev, [recipeId]: score }));

    if (computedUpdate) {
      const nextRating = computedUpdate;
      setRecipes((prev) =>
        prev.map((r) => (r.id === recipeId ? { ...r, ...nextRating } : r))
      );
    }

    if (activeFirebaseUid) {
      try {
        const ratingRef = doc(db, 'recipes', recipeId, 'ratings', activeFirebaseUid);
        await setDoc(ratingRef, {
          recipeId,
          userId: activeFirebaseUid,
          userName: (user?.displayName || firebaseUser?.displayName || 'Kullanıcı').slice(0, 100),
          score,
          createdAt: new Date().toISOString(),
        });

        if (!recipeId.startsWith('seed-') && computedUpdate) {
          await updateDoc(doc(db, 'recipes', recipeId), {
            ratingSum: computedUpdate.ratingSum,
            ratingCount: computedUpdate.ratingCount,
            avgRating: computedUpdate.avgRating,
            updatedAt: new Date().toISOString(),
          });
        }
      } catch (err) {
        console.warn('Rating sync error:', err);
      }
    }
  };

  const getUserRating = (recipeId: string) => userRatings[recipeId] || null;

  // Comments
  const addComment = async (recipeId: string, content: string) => {
    const trimmed = content.trim().slice(0, 500);
    if (!trimmed) return;
    const commentId = 'com-' + Date.now().toString(36);
    const newComment: RecipeComment = stripUndefined({
      id: commentId,
      recipeId,
      userId: activeFirebaseUid || user?.uid || 'guest-user',
      userName: (user?.displayName || firebaseUser?.displayName || 'Misafir Kullanıcı').slice(0, 100),
      userPhoto: user?.photoURL || firebaseUser?.photoURL || undefined,
      content: trimmed,
      createdAt: new Date().toISOString(),
    });

    const existingCommentsStr = localStorage.getItem(`${LOCAL_STORAGE_COMMENTS}_${recipeId}`);
    const existingComments: RecipeComment[] = existingCommentsStr ? JSON.parse(existingCommentsStr) : [];
    localStorage.setItem(`${LOCAL_STORAGE_COMMENTS}_${recipeId}`, JSON.stringify([newComment, ...existingComments]));

    setRecipes((prev) =>
      prev.map((r) => (r.id === recipeId ? { ...r, commentsCount: r.commentsCount + 1 } : r))
    );

    if (activeFirebaseUid) {
      try {
        const commentRef = doc(db, 'recipes', recipeId, 'comments', commentId);
        await setDoc(commentRef, newComment);

        if (!recipeId.startsWith('seed-')) {
          await updateDoc(doc(db, 'recipes', recipeId), {
            commentsCount: increment(1),
            updatedAt: new Date().toISOString(),
          });
        }
      } catch (err) {
        console.warn('Comment sync error:', err);
      }
    }
  };

  const getRecipeComments = useCallback(async (recipeId: string): Promise<RecipeComment[]> => {
    try {
      const q = query(collection(db, 'recipes', recipeId, 'comments'), limit(50));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const result: RecipeComment[] = [];
        snap.forEach((d) => result.push({ id: d.id, ...d.data() } as RecipeComment));
        return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      }
    } catch {
      // fallback to local cache
    }

    const cached = localStorage.getItem(`${LOCAL_STORAGE_COMMENTS}_${recipeId}`);
    if (cached) {
      return JSON.parse(cached);
    }

    if (recipeId === 'seed-san-sebastian') {
      return [
        {
          id: 'c1',
          recipeId,
          userId: 'u1',
          userName: 'Melis Demir',
          content: 'Dün akşam denedim, fırından çıkarınca biraz sallanması tam kıvamı demekmiş. Harika oldu!',
          createdAt: '2026-11-28T19:30:00Z',
        },
        {
          id: 'c2',
          recipeId,
          userId: 'u2',
          userName: 'Canberk Y.',
          content: 'Kullandığınız peynir markası nedir? Pınar Beyaz ve mascarpone karışımı süper sonuç veriyor.',
          createdAt: '2026-11-30T14:10:00Z',
        },
      ];
    } else if (recipeId === 'seed-truffle-pasta') {
      return [
        {
          id: 'c3',
          recipeId,
          userId: 'u3',
          userName: 'Derya Aydın',
          content: 'Sosun kıvamı restorandakilerden farksız oldu. TikTok videosundaki gibi makarnanın haşlama suyundan 1 kepçe eklemek şart!',
          createdAt: '2026-12-03T11:45:00Z',
        },
      ];
    }
    return [];
  }, []);

  // Custom User Lists
  const createCustomList = async (name: string, description?: string, icon?: string): Promise<string> => {
    const listId = 'list-' + Date.now().toString(36);
    const ownerId = activeFirebaseUid || user?.uid || 'default';
    const newList: UserList = stripUndefined({
      id: listId,
      userId: ownerId,
      name: name.trim().slice(0, 60),
      description: description?.trim() ? description.trim().slice(0, 200) : undefined,
      icon: (icon || 'FolderHeart').slice(0, 30),
      recipeIds: [],
      createdAt: new Date().toISOString(),
    });

    setUserLists((prev) => [newList, ...prev]);

    if (activeFirebaseUid) {
      try {
        await setDoc(doc(db, 'user_lists', listId), newList);
      } catch (err) {
        console.warn('Could not sync user list to Firestore:', err);
      }
    }

    return listId;
  };

  const deleteCustomList = async (listId: string) => {
    setUserLists((prev) => prev.filter((l) => l.id !== listId));
    if (activeListId === listId) {
      setActiveListId(null);
    }
    if (activeFirebaseUid) {
      try {
        await deleteDoc(doc(db, 'user_lists', listId));
      } catch (err) {
        console.warn('Could not delete user list from Firestore:', err);
      }
    }
  };

  const toggleRecipeInList = async (listId: string, recipeId: string) => {
    const targetList = userLists.find((l) => l.id === listId);
    const has = targetList ? targetList.recipeIds.includes(recipeId) : false;
    const nextIds = targetList
      ? has
        ? targetList.recipeIds.filter((id) => id !== recipeId)
        : [...targetList.recipeIds, recipeId]
      : [recipeId];

    setUserLists((prev) =>
      prev.map((l) => {
        if (l.id === listId) {
          return { ...l, recipeIds: nextIds };
        }
        return l;
      })
    );

    if (activeFirebaseUid && targetList) {
      try {
        await setDoc(
          doc(db, 'user_lists', listId),
          stripUndefined({
            ...targetList,
            userId: activeFirebaseUid,
            recipeIds: nextIds,
            updatedAt: new Date().toISOString(),
          }),
          { merge: true }
        );
      } catch (err) {
        console.warn('Error toggling recipe in list in Firestore:', err);
      }
    }
  };

  const isRecipeInList = (listId: string, recipeId: string) => {
    const target = userLists.find((l) => l.id === listId);
    return target ? target.recipeIds.includes(recipeId) : false;
  };

  return (
    <RecipeContext.Provider
      value={{
        recipes,
        userLists,
        loading,
        activeListId,
        setActiveListId,
        addRecipe,
        deleteRecipe,
        toggleLike,
        isLikedByUser,
        rateRecipe,
        getUserRating,
        addComment,
        getRecipeComments,
        createCustomList,
        deleteCustomList,
        toggleRecipeInList,
        isRecipeInList,
        refreshRecipes,
      }}
    >
      {children}
    </RecipeContext.Provider>
  );
};

export const useRecipes = () => {
  const context = useContext(RecipeContext);
  if (!context) {
    throw new Error('useRecipes must be used within a RecipeProvider');
  }
  return context;
};
