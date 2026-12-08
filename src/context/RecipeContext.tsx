import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from './AuthContext';
import { Recipe, RecipeComment, RecipeRating, UserList, SocialPlatform, RecipeCategory } from '../types/recipe';
import { INITIAL_RECIPES } from '../data/initialRecipes';

interface RecipeContextType {
  recipes: Recipe[];
  userLists: UserList[];
  loading: boolean;
  activeListId: string | null;
  setActiveListId: (listId: string | null) => void;
  addRecipe: (recipeData: Omit<Recipe, 'id' | 'authorId' | 'authorName' | 'likesCount' | 'ratingCount' | 'ratingSum' | 'avgRating' | 'commentsCount' | 'createdAt'>) => Promise<string>;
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

export const RecipeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [recipes, setRecipes] = useState<Recipe[]>(() => {
    const cached = localStorage.getItem(LOCAL_STORAGE_RECIPES);
    return cached ? JSON.parse(cached) : INITIAL_RECIPES;
  });

  const [userLists, setUserLists] = useState<UserList[]>(() => {
    const cached = localStorage.getItem(LOCAL_STORAGE_LISTS);
    if (cached) return JSON.parse(cached);
    return [
      {
        id: 'list-wishlist',
        userId: 'default',
        name: 'Denenmek Üzere (İstek Listesi)',
        description: 'Sosyal medyada görüp ilk fırsatta denemek istediğim tarifler',
        icon: 'Bookmark',
        recipeIds: ['seed-san-sebastian', 'seed-truffle-pasta'],
        createdAt: new Date().toISOString(),
      },
      {
        id: 'list-favorites',
        userId: 'default',
        name: 'Favorilerim & Beğendiklerim',
        description: 'Daha önce yapıp bayıldığım ve puanladığım tarifler',
        icon: 'Heart',
        recipeIds: ['seed-butter-chicken', 'seed-avocado-toast'],
        createdAt: new Date().toISOString(),
      },
    ];
  });

  const [likedRecipeIds, setLikedRecipeIds] = useState<Set<string>>(() => {
    const cached = localStorage.getItem(LOCAL_STORAGE_LIKES);
    return cached ? new Set(JSON.parse(cached)) : new Set(['seed-truffle-pasta']);
  });

  const [userRatings, setUserRatings] = useState<Record<string, number>>(() => {
    const cached = localStorage.getItem(LOCAL_STORAGE_RATINGS);
    return cached ? JSON.parse(cached) : { 'seed-truffle-pasta': 5 };
  });

  const [loading, setLoading] = useState(false);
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

  // Fetch or Seed Recipes from Firestore
  const refreshRecipes = useCallback(async () => {
    try {
      const q = query(collection(db, 'recipes'), limit(60));
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        // Seed initial recipes if firestore collection is clean
        for (const seed of INITIAL_RECIPES) {
          try {
            await setDoc(doc(db, 'recipes', seed.id), {
              ...seed,
              createdAt: seed.createdAt || new Date().toISOString(),
            });
          } catch (seedErr) {
            console.warn('Could not seed Firestore directly (permissions or offline), using local seed:', seedErr);
          }
        }
        setRecipes(INITIAL_RECIPES);
      } else {
        const loaded: Recipe[] = [];
        snapshot.forEach((docSnap) => {
          loaded.push({ id: docSnap.id, ...docSnap.data() } as Recipe);
        });
        setRecipes(loaded);
      }
    } catch (err) {
      console.warn('Firestore getDocs fallback to cache:', err);
    }
  }, []);

  useEffect(() => {
    refreshRecipes();
  }, [refreshRecipes]);

  // Add Recipe
  const addRecipe = async (
    recipeData: Omit<Recipe, 'id' | 'authorId' | 'authorName' | 'likesCount' | 'ratingCount' | 'ratingSum' | 'avgRating' | 'commentsCount' | 'createdAt'>
  ): Promise<string> => {
    const id = 'rec-' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
    const authorId = user?.uid || 'guest-user';
    const authorName = user?.displayName || 'Misafir Kullanıcı';
    const authorPhoto = user?.photoURL;

    const newRecipe: Recipe = {
      ...recipeData,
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
    };

    // Update local state immediately for instant feedback
    setRecipes((prev) => [newRecipe, ...prev]);

    // Persist to Firestore if online
    try {
      await setDoc(doc(db, 'recipes', id), newRecipe);
    } catch (err) {
      console.warn('Failed to sync new recipe to Firestore (saved locally):', err);
    }

    return id;
  };

  // Delete Recipe
  const deleteRecipe = async (recipeId: string) => {
    setRecipes((prev) => prev.filter((r) => r.id !== recipeId));
    // Remove from user lists too
    setUserLists((prev) =>
      prev.map((l) => ({
        ...l,
        recipeIds: l.recipeIds.filter((id) => id !== recipeId),
      }))
    );

    try {
      await deleteDoc(doc(db, 'recipes', recipeId));
    } catch (err) {
      console.warn('Failed to delete from Firestore (deleted locally):', err);
    }
  };

  // Toggle Like
  const toggleLike = async (recipeId: string): Promise<boolean> => {
    const isCurrentlyLiked = likedRecipeIds.has(recipeId);
    const nextState = !isCurrentlyLiked;

    // Update liked set
    setLikedRecipeIds((prev) => {
      const copy = new Set(prev);
      if (nextState) copy.add(recipeId);
      else copy.delete(recipeId);
      return copy;
    });

    // Update recipe like count
    setRecipes((prev) =>
      prev.map((r) => {
        if (r.id === recipeId) {
          const newCount = Math.max(0, r.likesCount + (nextState ? 1 : -1));
          return { ...r, likesCount: newCount };
        }
        return r;
      })
    );

    // If active user, try Firestore update
    if (user?.uid) {
      try {
        const likeRef = doc(db, 'recipes', recipeId, 'likes', user.uid);
        if (nextState) {
          await setDoc(likeRef, { recipeId, userId: user.uid, createdAt: new Date().toISOString() });
        } else {
          await deleteDoc(likeRef);
        }
        // Update recipe doc likes count
        const recRef = doc(db, 'recipes', recipeId);
        const targetRecipe = recipes.find((r) => r.id === recipeId);
        if (targetRecipe) {
          await updateDoc(recRef, {
            likesCount: Math.max(0, targetRecipe.likesCount + (nextState ? 1 : -1)),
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

    setUserRatings((prev) => ({ ...prev, [recipeId]: score }));

    setRecipes((prev) =>
      prev.map((r) => {
        if (r.id === recipeId) {
          let newSum = r.ratingSum;
          let newCount = r.ratingCount;

          if (previousScore !== null) {
            newSum = newSum - previousScore + score;
          } else {
            newSum = newSum + score;
            newCount = newCount + 1;
          }

          const avg = newCount > 0 ? Number((newSum / newCount).toFixed(1)) : 0;
          return {
            ...r,
            ratingSum: newSum,
            ratingCount: newCount,
            avgRating: avg,
          };
        }
        return r;
      })
    );

    if (user?.uid) {
      try {
        const ratingRef = doc(db, 'recipes', recipeId, 'ratings', user.uid);
        await setDoc(ratingRef, {
          recipeId,
          userId: user.uid,
          userName: user.displayName,
          score,
          createdAt: new Date().toISOString(),
        });
      } catch (err) {
        console.warn('Rating sync error:', err);
      }
    }
  };

  const getUserRating = (recipeId: string) => userRatings[recipeId] || null;

  // Comments
  const addComment = async (recipeId: string, content: string) => {
    if (!content.trim()) return;
    const commentId = 'com-' + Date.now().toString(36);
    const newComment: RecipeComment = {
      id: commentId,
      recipeId,
      userId: user?.uid || 'guest-user',
      userName: user?.displayName || 'Misafir Kullanıcı',
      userPhoto: user?.photoURL,
      content: content.trim(),
      createdAt: new Date().toISOString(),
    };

    // Store in local comments cache
    const existingCommentsStr = localStorage.getItem(`${LOCAL_STORAGE_COMMENTS}_${recipeId}`);
    const existingComments: RecipeComment[] = existingCommentsStr ? JSON.parse(existingCommentsStr) : [];
    localStorage.setItem(`${LOCAL_STORAGE_COMMENTS}_${recipeId}`, JSON.stringify([newComment, ...existingComments]));

    // Increment commentsCount in recipe state
    setRecipes((prev) =>
      prev.map((r) => (r.id === recipeId ? { ...r, commentsCount: r.commentsCount + 1 } : r))
    );

    // Try Firestore
    if (user?.uid) {
      try {
        const commentRef = doc(db, 'recipes', recipeId, 'comments', commentId);
        await setDoc(commentRef, newComment);
      } catch (err) {
        console.warn('Comment sync error:', err);
      }
    }
  };

  const getRecipeComments = async (recipeId: string): Promise<RecipeComment[]> => {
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

    // Default mock comments for seeded recipes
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
  };

  // Custom User Lists
  const createCustomList = async (name: string, description?: string, icon?: string): Promise<string> => {
    const listId = 'list-' + Date.now().toString(36);
    const newList: UserList = {
      id: listId,
      userId: user?.uid || 'default',
      name: name.trim(),
      description: description?.trim(),
      icon: icon || 'FolderHeart',
      recipeIds: [],
      createdAt: new Date().toISOString(),
    };

    setUserLists((prev) => [newList, ...prev]);

    if (user?.uid) {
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
    if (user?.uid) {
      try {
        await deleteDoc(doc(db, 'user_lists', listId));
      } catch (err) {
        console.warn('Could not delete user list from Firestore:', err);
      }
    }
  };

  const toggleRecipeInList = async (listId: string, recipeId: string) => {
    setUserLists((prev) =>
      prev.map((l) => {
        if (l.id === listId) {
          const has = l.recipeIds.includes(recipeId);
          const nextIds = has ? l.recipeIds.filter((id) => id !== recipeId) : [...l.recipeIds, recipeId];
          return { ...l, recipeIds: nextIds };
        }
        return l;
      })
    );

    if (user?.uid) {
      try {
        const targetList = userLists.find((l) => l.id === listId);
        if (targetList) {
          const has = targetList.recipeIds.includes(recipeId);
          const nextIds = has
            ? targetList.recipeIds.filter((id) => id !== recipeId)
            : [...targetList.recipeIds, recipeId];
          await updateDoc(doc(db, 'user_lists', listId), {
            recipeIds: nextIds,
            updatedAt: new Date().toISOString(),
          });
        }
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
