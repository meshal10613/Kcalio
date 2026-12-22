"use client";

import { useState, type FormEvent } from "react";
import {
  BookmarkPlus,
  KeyRound,
  Loader2,
  Save,
  Target,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { COOKING_STYLE_META } from "@/lib/utils";
import {
  changePasswordVoluntarySchema,
  createFoodItemSchema,
  updateProfileSchema,
} from "@/lib/validations";
import { useAppSelector } from "@/store";
import {
  useChangePasswordVoluntaryMutation,
  useUpdateProfileMutation,
} from "@/store/api/authApi";
import { useAddFoodMutation, useGetFoodsQuery } from "@/store/api/mealsApi";
import type { CookingStyle } from "@/types/enum";
import type { UserProfile } from "@/types/user";

const CALORIE_GOAL_PRESETS = [
  { label: "Fat Loss (1,600)", value: 1600 },
  { label: "Balanced (2,000)", value: 2000 },
  { label: "Active (2,400)", value: 2400 },
  { label: "Surplus (2,800)", value: 2800 },
];

function ProfileEditorForm({ user }: { user: UserProfile }) {
  const [name, setName] = useState(user.name);
  const [dailyCalorieGoal, setDailyCalorieGoal] = useState(
    user.dailyCalorieGoal
  );
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl ?? "");

  const [updateProfile, { isLoading }] = useUpdateProfileMutation();

  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = updateProfileSchema.safeParse({
      name,
      dailyCalorieGoal,
      avatarUrl,
    });

    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || "Invalid profile details.");
      return;
    }

    try {
      await updateProfile(parsed.data).unwrap();
      toast.success("Profile and daily calorie goal updated!");
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ||
        "Failed to update profile.";
      toast.error(msg);
    }
  }

  return (
    <Card className="border-border/70 bg-card shadow-xs">
      <CardHeader>
        <div className="flex items-center gap-3">
          <Avatar className="size-12 border border-border">
            <AvatarImage src={avatarUrl || undefined} alt={name} />
            <AvatarFallback className="bg-primary/10 font-semibold text-primary">
              {initials || "CF"}
            </AvatarFallback>
          </Avatar>
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              Profile &amp; Daily Calorie Target
              <Badge variant="secondary" className="text-[10px]">
                {user.role}
              </Badge>
            </CardTitle>
            <CardDescription>{user.email}</CardDescription>
          </div>
        </div>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="profile-name">Display Name</Label>
              <Input
                id="profile-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-9"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-avatar">Avatar Image URL (optional)</Label>
              <Input
                id="profile-avatar"
                type="url"
                placeholder="https://..."
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                className="h-9"
              />
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-border/70 bg-muted/30 p-4">
            <div className="flex items-center justify-between">
              <Label
                htmlFor="profile-goal"
                className="flex items-center gap-1.5"
              >
                <Target className="size-4 text-primary" aria-hidden="true" />
                Daily Calorie Goal (kcal)
              </Label>
              <span className="font-mono text-sm font-bold text-primary">
                {dailyCalorieGoal.toLocaleString("en-US")} kcal
              </span>
            </div>

            <Input
              id="profile-goal"
              type="number"
              min={800}
              max={8000}
              step={50}
              required
              value={dailyCalorieGoal}
              onChange={(e) =>
                setDailyCalorieGoal(Math.max(800, Number(e.target.value) || 0))
              }
              className="h-9 font-mono"
            />

            <div className="flex flex-wrap gap-2 pt-1">
              {CALORIE_GOAL_PRESETS.map((preset) => (
                <Button
                  key={preset.value}
                  type="button"
                  size="xs"
                  variant={
                    dailyCalorieGoal === preset.value ? "default" : "outline"
                  }
                  onClick={() => setDailyCalorieGoal(preset.value)}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>

        <CardFooter className="border-t border-border/60 pt-4">
          <Button type="submit" disabled={isLoading} className="gap-1.5">
            {isLoading ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="size-4" aria-hidden="true" />
            )}
            Save Profile Settings
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

export function UserProfileView() {
  const user = useAppSelector((state) => state.user.user);
  const { data: foodsData } = useGetFoodsQuery();
  const [addFood, { isLoading: isAddingFood }] = useAddFoodMutation();
  const [changePasswordVoluntary, { isLoading: isChangingPassword }] =
    useChangePasswordVoluntaryMutation();

  const [foodName, setFoodName] = useState("");
  const [foodCategory, setFoodCategory] = useState("Home-Cooked Meals");
  const [foodKcal, setFoodKcal] = useState(140);
  const [foodStyle, setFoodStyle] = useState<CookingStyle>("STANDARD");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  async function handleAddPreset(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = createFoodItemSchema.safeParse({
      name: foodName,
      category: foodCategory,
      kcalPer100g: foodKcal,
      defaultCookingStyle: foodStyle,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || "Invalid food preset.");
      return;
    }

    try {
      await addFood(parsed.data).unwrap();
      toast.success(`Saved "${parsed.data.name}" to your food library.`);
      setFoodName("");
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ||
        "Failed to save preset.";
      toast.error(msg);
    }
  }

  async function handlePasswordSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = changePasswordVoluntarySchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });

    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || "Check password fields.");
      return;
    }

    try {
      const res = await changePasswordVoluntary(parsed.data).unwrap();
      toast.success(res.message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ||
        "Could not update password.";
      toast.error(msg);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-primary uppercase">
          Account &amp; Nutrition Preferences
        </p>
        <h1 className="mt-0.5 flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
          <UserIcon className="size-6 text-primary" aria-hidden="true" />
          Profile &amp; Settings
        </h1>
      </div>

      {user && <ProfileEditorForm key={user.updatedAt} user={user} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Custom Food Library Card */}
        <Card className="border-border/70 bg-card shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookmarkPlus className="size-4 text-primary" aria-hidden="true" />
              Personal Bangladeshi &amp; Home Food Presets
            </CardTitle>
            <CardDescription>
              Add custom dishes so they appear in your Quick-Add &amp; Simulator
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleAddPreset} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="preset-name">Food Name</Label>
                  <Input
                    id="preset-name"
                    required
                    placeholder="e.g. Chingri Malai Curry"
                    value={foodName}
                    onChange={(e) => setFoodName(e.target.value)}
                    className="h-9"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="preset-cat">Category</Label>
                  <Input
                    id="preset-cat"
                    value={foodCategory}
                    onChange={(e) => setFoodCategory(e.target.value)}
                    className="h-9"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="preset-kcal">kcal per 100g</Label>
                  <Input
                    id="preset-kcal"
                    type="number"
                    min={0}
                    max={1000}
                    required
                    value={foodKcal}
                    onChange={(e) =>
                      setFoodKcal(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="h-9 font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="preset-style">Default Style</Label>
                  <Select
                    value={foodStyle}
                    onValueChange={(v) => setFoodStyle(v as CookingStyle)}
                  >
                    <SelectTrigger id="preset-style" className="h-9 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(COOKING_STYLE_META) as CookingStyle[]).map(
                        (s) => (
                          <SelectItem key={s} value={s}>
                            {COOKING_STYLE_META[s].label}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button
                type="submit"
                size="sm"
                disabled={isAddingFood}
                className="w-full"
              >
                {isAddingFood ? "Saving preset..." : "Save Food Preset"}
              </Button>
            </form>

            <div className="max-h-56 space-y-1.5 overflow-y-auto rounded-lg border border-border/60 p-2.5">
              {(foodsData?.foods ?? []).map((food) => (
                <div
                  key={food.id}
                  className="flex items-center justify-between rounded-md px-2 py-1.5 text-xs hover:bg-muted/50"
                >
                  <div>
                    <p className="font-medium text-foreground">{food.name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {food.category}
                    </p>
                  </div>
                  <Badge variant="outline" className="font-mono text-[11px]">
                    {food.kcalPer100g} kcal/100g
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Voluntary Change Password Card */}
        <Card className="border-border/70 bg-card shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyRound className="size-4 text-primary" aria-hidden="true" />
              Change Account Password
            </CardTitle>
            <CardDescription>
              Updating your password revokes older session tokens across devices.
            </CardDescription>
          </CardHeader>

          <form onSubmit={handlePasswordSubmit}>
            <CardContent className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="vol-current-pw">Current password</Label>
                <Input
                  id="vol-current-pw"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="h-9"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="vol-new-pw">New password</Label>
                <Input
                  id="vol-new-pw"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  placeholder="At least 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="h-9"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="vol-confirm-pw">Confirm new password</Label>
                <Input
                  id="vol-confirm-pw"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="h-9"
                />
              </div>
            </CardContent>

            <CardFooter className="border-t border-border/60 pt-4">
              <Button
                type="submit"
                variant="secondary"
                disabled={isChangingPassword}
              >
                {isChangingPassword ? "Updating..." : "Update Password"}
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}
