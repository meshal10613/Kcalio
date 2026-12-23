import type { Gender, Role, UserStatus } from "@/types/enum";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: UserStatus;
  phoneNumber: string | null;
  dateOfBirth: string | null;
  age: number | null;
  height: number | null;
  weight: number | null;
  gender: Gender | null;
  avatar: string | null;
  dailyCalorieGoal: number;
  mustChangePassword: boolean;
  needsOnboarding?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminUserSummary {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: UserStatus;
  phoneNumber: string | null;
  dateOfBirth: string | null;
  age: number | null;
  height: number | null;
  weight: number | null;
  gender: Gender | null;
  avatar: string | null;
  dailyCalorieGoal: number;
  activeSessionCount: number;
  createdAt?: string;
  updatedAt?: string;
}
