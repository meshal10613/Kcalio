import type { Role } from "@/types/enum";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarUrl: string | null;
  dailyCalorieGoal: number;
  mustChangePassword: boolean;
  createdAt?: string;
  updatedAt?: string;
}
