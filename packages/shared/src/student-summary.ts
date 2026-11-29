import type { ModuleDetail } from './map-types';

export interface CatalogBadge {
  id: number;
  name: string;
  imagePath: string;
  moduleCode: string | null;
  moduleColor: string | null;
  earnedAt: string | null;
}

export interface RewardsData {
  coins: number;
  xp: number;
  badges: CatalogBadge[];
  stars: { moduleCode: string; title: string; quiz: number | null; exam: number | null }[];
  recent: { key: string; xp: number; coins: number; createdAt: string }[];
}

export interface ProfileData {
  fullName: string;
  avatarColor: string;
  section: { code: string; grade: string };
  coins: number;
  xp: number;
  badges: { id: number; name: string }[];
  modules: ModuleDetail[];
}
