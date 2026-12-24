import { Gender } from "./nutrition";

export const MAN_AVATAR_IDS = [
  "man-01",
  "man-02",
  "man-03",
  "man-04",
  "man-05",
  "man-06",
  "man-07",
  "man-08",
  "man-09",
  "man-10",
  "man-11",
  "man-12",
  "man-13",
  "man-14",
  "man-15",
] as const;

export const WOMAN_AVATAR_IDS = [
  "woman-01",
  "woman-02",
  "woman-03",
  "woman-04",
  "woman-05",
  "woman-06",
  "woman-07",
  "woman-08",
  "woman-09",
  "woman-10",
  "woman-11",
  "woman-12",
] as const;

export const ALL_AVATAR_IDS = [...MAN_AVATAR_IDS, ...WOMAN_AVATAR_IDS] as const;

export type AvatarId = (typeof ALL_AVATAR_IDS)[number];

const MAN_AVATAR_SET = new Set<string>(MAN_AVATAR_IDS);
const WOMAN_AVATAR_SET = new Set<string>(WOMAN_AVATAR_IDS);

export function getAvatarGender(avatarId: string): Gender | null {
  if (MAN_AVATAR_SET.has(avatarId)) return Gender.MAN;
  if (WOMAN_AVATAR_SET.has(avatarId)) return Gender.WOMAN;
  return null;
}

export function isAvatarValidForGender(
  avatarId: string,
  gender: Gender | null | undefined
): boolean {
  const avatarGender = getAvatarGender(avatarId);
  if (!avatarGender || !gender) return false;
  return avatarGender === gender;
}

export function getDefaultAvatarForGender(gender: Gender): AvatarId {
  return gender === Gender.WOMAN ? "woman-01" : "man-01";
}
