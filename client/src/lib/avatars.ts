import { Gender, Role } from "@/types/enum";

export interface AvatarOption {
  id: string;
  gender: Gender;
  label: string;
  ageHint: string;
  src: string;
}

export const MAN_AVATAR_OPTIONS: readonly AvatarOption[] = [
  { id: "man-01", gender: Gender.MAN, label: "Slate Hoodie", ageHint: "16 yrs", src: "/avatars/man-01.jpg" },
  { id: "man-02", gender: Gender.MAN, label: "Curly Green", ageHint: "18 yrs", src: "/avatars/man-02.jpg" },
  { id: "man-03", gender: Gender.MAN, label: "Navy Crew", ageHint: "19 yrs", src: "/avatars/man-03.jpg" },
  { id: "man-04", gender: Gender.MAN, label: "Heather Wave", ageHint: "20 yrs", src: "/avatars/man-04.jpg" },
  { id: "man-05", gender: Gender.MAN, label: "Round Glasses", ageHint: "22 yrs", src: "/avatars/man-05.jpg" },
  { id: "man-06", gender: Gender.MAN, label: "Olive Fade", ageHint: "23 yrs", src: "/avatars/man-06.jpg" },
  { id: "man-07", gender: Gender.MAN, label: "Mustard Knit", ageHint: "24 yrs", src: "/avatars/man-07.jpg" },
  { id: "man-08", gender: Gender.MAN, label: "Forest Beard", ageHint: "27 yrs", src: "/avatars/man-08.jpg" },
  { id: "man-09", gender: Gender.MAN, label: "Denim Classic", ageHint: "29 yrs", src: "/avatars/man-09.jpg" },
  { id: "man-10", gender: Gender.MAN, label: "Charcoal Zip", ageHint: "30 yrs", src: "/avatars/man-10.jpg" },
  { id: "man-11", gender: Gender.MAN, label: "Burgundy Hoodie", ageHint: "25 yrs", src: "/avatars/man-11.jpg" },
  { id: "man-12", gender: Gender.MAN, label: "Teal Knit", ageHint: "28 yrs", src: "/avatars/man-12.jpg" },
  { id: "man-13", gender: Gender.MAN, label: "Sky Linen", ageHint: "31 yrs", src: "/avatars/man-13.jpg" },
  { id: "man-14", gender: Gender.MAN, label: "Navy Polo", ageHint: "34 yrs", src: "/avatars/man-14.jpg" },
  { id: "man-15", gender: Gender.MAN, label: "Olive Overshirt", ageHint: "35 yrs", src: "/avatars/man-15.jpg" },
] as const;

export const WOMAN_AVATAR_OPTIONS: readonly AvatarOption[] = [
  { id: "woman-01", gender: Gender.WOMAN, label: "Rose Hoodie", ageHint: "15 yrs", src: "/avatars/woman-01.jpg" },
  { id: "woman-02", gender: Gender.WOMAN, label: "Sky Ponytail", ageHint: "16 yrs", src: "/avatars/woman-02.jpg" },
  { id: "woman-03", gender: Gender.WOMAN, label: "Sage Knit", ageHint: "17 yrs", src: "/avatars/woman-03.jpg" },
  { id: "woman-04", gender: Gender.WOMAN, label: "Cream Cable", ageHint: "19 yrs", src: "/avatars/woman-04.jpg" },
  { id: "woman-05", gender: Gender.WOMAN, label: "Sage Hijab", ageHint: "21 yrs", src: "/avatars/woman-05.jpg" },
  { id: "woman-06", gender: Gender.WOMAN, label: "Coral Puffs", ageHint: "22 yrs", src: "/avatars/woman-06.jpg" },
  { id: "woman-07", gender: Gender.WOMAN, label: "Forest Casual", ageHint: "24 yrs", src: "/avatars/woman-07.jpg" },
  { id: "woman-08", gender: Gender.WOMAN, label: "Lilac Glasses", ageHint: "25 yrs", src: "/avatars/woman-08.jpg" },
  { id: "woman-09", gender: Gender.WOMAN, label: "Olive Wave", ageHint: "28 yrs", src: "/avatars/woman-09.jpg" },
  { id: "woman-10", gender: Gender.WOMAN, label: "Mint Bob", ageHint: "23 yrs", src: "/avatars/woman-10.jpg" },
  { id: "woman-11", gender: Gender.WOMAN, label: "Teal Braid", ageHint: "26 yrs", src: "/avatars/woman-11.jpg" },
  { id: "woman-12", gender: Gender.WOMAN, label: "Mauve Hijab", ageHint: "27 yrs", src: "/avatars/woman-12.jpg" },
] as const;

export const ALL_AVATAR_OPTIONS: readonly AvatarOption[] = [
  ...MAN_AVATAR_OPTIONS,
  ...WOMAN_AVATAR_OPTIONS,
];

export const ALL_AVATAR_IDS = ALL_AVATAR_OPTIONS.map((a) => a.id) as [
  string,
  ...string[],
];

const AVATAR_MAP = new Map<string, AvatarOption>(
  ALL_AVATAR_OPTIONS.map((opt) => [opt.id, opt])
);

export function getAvatarsForGender(
  gender: Gender | null | undefined
): readonly AvatarOption[] {
  if (gender === Gender.WOMAN) return WOMAN_AVATAR_OPTIONS;
  if (gender === Gender.MAN) return MAN_AVATAR_OPTIONS;
  return [];
}

export function getAvatarById(
  id: string | null | undefined
): AvatarOption | null {
  if (!id) return null;
  return AVATAR_MAP.get(id) ?? null;
}

export function isAvatarValidForGender(
  avatarId: string | null | undefined,
  gender: Gender | null | undefined
): boolean {
  if (!avatarId || !gender) return false;
  const opt = AVATAR_MAP.get(avatarId);
  return Boolean(opt && opt.gender === gender);
}

export function getDefaultAvatarIdForGender(gender: Gender): string {
  return gender === Gender.WOMAN ? "woman-01" : "man-01";
}

export function resolveUserAvatarSrc(user: {
  id?: string | null;
  role?: Role | null;
  gender?: Gender | null;
  avatar?: string | null;
}): string | null {
  if (user.role === Role.ADMIN) {
    return "/l.webp";
  }
  if (user.avatar) {
    const selected = AVATAR_MAP.get(user.avatar);
    if (selected && (!user.gender || selected.gender === user.gender)) {
      return selected.src;
    }
  }

  const options = getAvatarsForGender(user.gender);
  if (options.length === 0) return null;

  if (user.id) {
    let hash = 0;
    for (let i = 0; i < user.id.length; i += 1) {
      hash = (hash * 31 + user.id.charCodeAt(i)) >>> 0;
    }
    return options[hash % options.length]?.src ?? options[0]!.src;
  }

  return options[0]!.src;
}
