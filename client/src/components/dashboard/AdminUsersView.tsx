"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import {
  AdminFoodRequestsPanel,
  AdminFoodsPanel,
} from "@/components/dashboard/AdminFoodsManager";
import { UserAvatar } from "@/components/UserAvatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { SkeletonRegion, SkeletonTable } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCursorPagination } from "@/hooks/useCursorPagination";
import { useAppSelector } from "@/store";
import {
  useGetAdminUsersQuery,
  useLazyGetAdminUsersQuery,
  useUpdateUserStatusMutation,
} from "@/store/api/authApi";
import { Role, UserStatus } from "@/types/enum";

const STATUS_BADGE_MAP: Record<
  UserStatus,
  { label: string; className: string }
> = {
  [UserStatus.ACTIVE]: {
    label: "Active",
    className:
      "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  },
  [UserStatus.PENDING]: {
    label: "Pending (OTP Required)",
    className:
      "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  },
  [UserStatus.BLOCKED]: {
    label: "Blocked",
    className:
      "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
  },
};

export function AdminUsersView() {
  const currentUser = useAppSelector((state) => state.user.user);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlTab = searchParams.get("tab");
  const activeTab =
    urlTab === "foods" || urlTab === "requests" ? urlTab : "users";

  function handleTabChange(nextTab: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", nextTab);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }
  const { data, isLoading, isError, refetch } = useGetAdminUsersQuery({
    limit: 50,
  });
  const [fetchMoreUsers, { isFetching: isLoadingMore }] =
    useLazyGetAdminUsersQuery();
  const {
    items: users,
    nextCursor,
    appendPage,
    reset: resetPagination,
  } = useCursorPagination(data?.users ?? [], data?.nextCursor, "admin-users");
  const [updateStatus] = useUpdateUserStatusMutation();
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  async function handleLoadMore() {
    if (!nextCursor) return;
    try {
      const res = await fetchMoreUsers({ cursor: nextCursor, limit: 50 }).unwrap();
      appendPage(res.users, res.nextCursor);
    } catch {
      toast.error("Could not load more users.");
    }
  }

  async function handleStatusChange(
    userId: string,
    nextStatus: UserStatus,
    name: string,
  ) {
    setUpdatingId(userId);
    try {
      const res = await updateStatus({ userId, status: nextStatus }).unwrap();
      toast.success(
        `${name} is now ${nextStatus}. Deleted ${res.deletedSessions} session(s).`,
      );
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ||
        "Could not update user status.";
      toast.error(msg);
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            Administrator Controls
          </p>
          <h1 className="mt-0.5 flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
            <ShieldCheck className="size-6 text-primary" aria-hidden="true" />
            User Access &amp; Session Management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Changing any user&apos;s status deletes all of their active sessions
            immediately. Pending users must verify via OTP on next login; blocked
            users cannot log in.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            resetPagination();
            refetch();
          }}
        >
          Refresh List
        </Button>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="space-y-4"
      >
        <TabsList>
          <TabsTrigger value="users">Users &amp; Sessions</TabsTrigger>
          <TabsTrigger value="foods">Global Foods</TabsTrigger>
          <TabsTrigger value="requests">Food Requests</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="mt-0">
      <Card className="border-border/70 bg-card shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="size-4 text-primary" aria-hidden="true" />
            Registered Users ({data?.users.length ?? 0})
          </CardTitle>
          <CardDescription>
            Manage account status across Pending, Active, and Blocked states
          </CardDescription>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <SkeletonRegion label="Loading users">
              <SkeletonTable rows={6} columns={6} />
            </SkeletonRegion>
          ) : isError ? (
            <QueryErrorState
              title="Unable to load users"
              message="Failed to load users. Make sure you are signed in as an administrator."
              onRetry={() => void refetch()}
              compact
            />
          ) : (
            <>
            <div className="space-y-3 md:hidden">
              {users.map((u) => {
                const isSelf = currentUser?.id === u.id;
                const busy = updatingId === u.id;
                const badgeMeta = STATUS_BADGE_MAP[u.status];
                return (
                  <div
                    key={u.id}
                    className="space-y-3 rounded-xl border border-border/70 bg-muted/20 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <UserAvatar
                          id={u.id}
                          role={u.role}
                          name={u.name}
                          gender={u.gender}
                          avatar={u.avatar}
                          size="sm"
                          rounded="xl"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {u.name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {u.email}
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline" className={badgeMeta.className}>
                        {badgeMeta.label}
                      </Badge>
                    </div>
                    {!isSelf && u.role !== Role.ADMIN && (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant={u.status === UserStatus.ACTIVE ? "secondary" : "outline"}
                          disabled={busy || u.status === UserStatus.ACTIVE}
                          onClick={() => handleStatusChange(u.id, UserStatus.ACTIVE, u.name)}
                          className="min-h-11 flex-1 gap-1"
                        >
                          <CheckCircle2 className="size-3.5" aria-hidden="true" />
                          Activate
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={u.status === UserStatus.PENDING ? "secondary" : "outline"}
                          disabled={busy || u.status === UserStatus.PENDING}
                          onClick={() => handleStatusChange(u.id, UserStatus.PENDING, u.name)}
                          className="min-h-11 flex-1 gap-1"
                        >
                          <Clock className="size-3.5" aria-hidden="true" />
                          Pending
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={u.status === UserStatus.BLOCKED ? "destructive" : "outline"}
                          disabled={busy || u.status === UserStatus.BLOCKED}
                          onClick={() => handleStatusChange(u.id, UserStatus.BLOCKED, u.name)}
                          className="min-h-11 flex-1 gap-1"
                        >
                          <ShieldAlert className="size-3.5" aria-hidden="true" />
                          Block
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Phone / Metrics</TableHead>
                    <TableHead className="text-right">Sessions</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => {
                    const isSelf = currentUser?.id === u.id;
                    const busy = updatingId === u.id;
                    const badgeMeta = STATUS_BADGE_MAP[u.status];

                    return (
                      <TableRow key={u.id}>
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <UserAvatar
                              id={u.id}
                              role={u.role}
                              name={u.name}
                              gender={u.gender}
                              avatar={u.avatar}
                              size="sm"
                              rounded="xl"
                            />
                            <div>
                              <p className="font-medium text-foreground">
                                {u.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {u.email}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              u.role === Role.ADMIN ? "default" : "secondary"
                            }
                            className="text-[11px]"
                          >
                            {u.role}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={badgeMeta.className}
                          >
                            {badgeMeta.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          <div className="space-y-0.5">
                            <p className="font-mono">
                              {u.phoneNumber || "No phone"}
                            </p>
                            <p>
                              {u.age !== null ? `${u.age} yrs` : "No age"} ·{" "}
                              {u.dailyCalorieGoal.toLocaleString()} kcal
                            </p>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-mono text-sm font-semibold">
                          {u.activeSessionCount} / 3
                        </TableCell>
                        <TableCell className="text-right">
                          {isSelf ? (
                            <span className="text-xs text-muted-foreground">
                              Current Admin
                            </span>
                          ) : (
                            <div className="flex flex-wrap justify-end gap-1.5">
                              <Button
                                type="button"
                                size="xs"
                                variant={
                                  u.status === UserStatus.ACTIVE ? "default" : "outline"
                                }
                                disabled={busy || u.status === UserStatus.ACTIVE}
                                onClick={() =>
                                  handleStatusChange(u.id, UserStatus.ACTIVE, u.name)
                                }
                                className="gap-1"
                              >
                                <CheckCircle2
                                  className="size-3"
                                  aria-hidden="true"
                                />
                                Active
                              </Button>
                              <Button
                                type="button"
                                size="xs"
                                variant={
                                  u.status === UserStatus.PENDING
                                    ? "secondary"
                                    : "outline"
                                }
                                disabled={busy || u.status === UserStatus.PENDING}
                                onClick={() =>
                                  handleStatusChange(u.id, UserStatus.PENDING, u.name)
                                }
                                className="gap-1"
                              >
                                <Clock
                                  className="size-3"
                                  aria-hidden="true"
                                />
                                Pending
                              </Button>
                              <Button
                                type="button"
                                size="xs"
                                variant={
                                  u.status === UserStatus.BLOCKED
                                    ? "destructive"
                                    : "outline"
                                }
                                disabled={busy || u.status === UserStatus.BLOCKED}
                                onClick={() =>
                                  handleStatusChange(u.id, UserStatus.BLOCKED, u.name)
                                }
                                className="gap-1"
                              >
                                <ShieldAlert
                                  className="size-3"
                                  aria-hidden="true"
                                />
                                Block
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
              {nextCursor && (
                <div className="mt-4 flex justify-center">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isLoadingMore}
                    onClick={handleLoadMore}
                    className="min-h-11 sm:min-h-9"
                  >
                    {isLoadingMore && (
                      <Loader2
                        className="mr-2 size-3.5 animate-spin"
                        aria-hidden="true"
                      />
                    )}
                    Load more users
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
        </TabsContent>

        <TabsContent value="foods" className="mt-0">
          <AdminFoodsPanel />
        </TabsContent>

        <TabsContent value="requests" className="mt-0">
          <AdminFoodRequestsPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
