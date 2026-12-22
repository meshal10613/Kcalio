import type { z } from "zod";
import type { IssuedDualTokens } from "../auth/auth.interface";
import type {
  adminUpdateStatusBodySchema,
  adminUserIdParamsSchema,
  adminUserItemSchema,
  changePasswordBodySchema,
  changePasswordVoluntaryBodySchema,
  updateProfileBodySchema,
} from "./users.validation";

export type UpdateProfileBody = z.infer<typeof updateProfileBodySchema>;
export type ChangePasswordBody = z.infer<typeof changePasswordBodySchema>;
export type ChangePasswordVoluntaryBody = z.infer<
  typeof changePasswordVoluntaryBodySchema
>;
export type AdminUserIdParams = z.infer<typeof adminUserIdParamsSchema>;
export type AdminUpdateStatusBody = z.infer<typeof adminUpdateStatusBodySchema>;
export type AdminUserSummaryDTO = z.infer<typeof adminUserItemSchema>;

export interface PasswordUpdateResult {
  message: string;
  tokens: IssuedDualTokens;
}
