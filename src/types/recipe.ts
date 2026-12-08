export type SocialPlatform = 'instagram' | 'tiktok' | 'youtube' | 'facebook' | 'pinterest' | 'x' | 'web' | 'other';

export type RecipeCategory =
  | 'tatli'
  | 'ana_yemek'
  | 'corba'
  | 'kahvalti'
  | 'salata'
  | 'atistirmalik'
  | 'makarna'
  | 'diger';

export interface Recipe {
  id: string;
  title: string;
  sourceUrl: string;
  sourcePlatform: SocialPlatform;
  creatorHandle?: string;
  imageUrl: string;
  description: string;
  category: RecipeCategory;
  prepTime?: string;
  difficulty?: 'Kolay' | 'Orta' | 'Zor';
  authorId: string;
  authorName: string;
  authorPhoto?: string;
  likesCount: number;
  ratingSum: number;
  ratingCount: number;
  avgRating: number;
  commentsCount: number;
  isPublic: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface UserList {
  id: string;
  userId: string;
  name: string;
  description?: string;
  icon?: string;
  recipeIds: string[];
  createdAt: string;
  updatedAt?: string;
}

export interface RecipeComment {
  id: string;
  recipeId: string;
  userId: string;
  userName: string;
  userPhoto?: string;
  content: string;
  createdAt: string;
}

export interface RecipeRating {
  recipeId: string;
  userId: string;
  userName: string;
  score: number; // 1 to 5
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  photoURL?: string;
  bio?: string;
  createdAt: string;
}
