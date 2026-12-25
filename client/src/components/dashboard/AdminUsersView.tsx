"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { UserAvatar } from "@/components/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { cn } from "@/lib/utils";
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
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<UserStatus | "ALL">("ALL");
  const [roleFilter, setRoleFilter] = useState<Role | "ALL">("ALL");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const queryParams = {
    limit: 50,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
    ...(roleFilter !== "ALL" ? { role: roleFilter } : {}),
  };

  const { data, isLoading, isFetching, isError, refetch } =
    useGetAdminUsersQuery(queryParams);
  const [fetchMoreUsers, { isFetching: isLoadingMore }] =
    useLazyGetAdminUsersQuery();
  const {
    items: users,
    nextCursor,
    appendPage,
    reset: resetPagination,
  } = useCursorPagination(
    data?.users ?? [],
    data?.nextCursor,
    `admin-users:${debouncedSearch}:${statusFilter}:${roleFilter}`
  );
  const [updateStatus] = useUpdateUserStatusMutation();
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  async function handleLoadMore() {
    if (!nextCursor) return;
    try {
      const res = await fetchMoreUsers({
        ...queryParams,
        cursor: nextCursor,
      }).unwrap();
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
    <div className="kcalio-page-enter w-full min-w-0 space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 sm:items-center">
        <div>
          <p className="inline-flex w-fit items-center rounded-full bg-lime-400/25 px-3 py-1 text-[11px] font-bold tracking-wider text-emerald-800 uppercase dark:bg-lime-400/15 dark:text-lime-300">
            Administrator Controls
          </p>
          <h1 className="mt-0.5 flex items-center gap-2 mt-2 flex-wrap text-2xl font-bold tracking-tight text-balance text-foreground sm:text-3xl">
            <ShieldCheck className="size-8 shrink-0 rounded-2xl bg-lime-400/25 p-1.5 text-emerald-700 dark:text-lime-300" aria-hidden="true" />
            User Access &amp; Session Management
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-pretty text-muted-foreground">
            Changing any user&apos;s status deletes all of their active sessions
            immediately. Pending users must verify via OTP on next login; blocked
            users cannot log in.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={isFetching}
          onClick={() => {
            resetPagination();
            refetch();
          }}
          className="min-h-11 gap-1.5 rounded-full border-border bg-card px-4 text-foreground hover:bg-accent hover:text-accent-foreground"
        >
          <RefreshCw
            className={cn("size-4", isFetching && "animate-spin")}
            aria-hidden="true"
          />
          Refresh List
        </Button>
      </div>

      <Card className="kcalio-card-enter kcalio-hover-lift min-w-0 rounded-3xl border border-border/70 bg-card text-card-foreground shadow-[0_18px_45px_-24px_rgb(6_78_59/0.28)] dark:shadow-[0_18px_45px_-20px_rgb(163_230_53/0.16)]" style={{ animationDelay: "70ms" }}>
        <CardHeader className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="size-5 shrink-0 rounded-lg bg-lime-400/25 p-1 text-emerald-700 dark:text-lime-300" aria-hidden="true" />
                Registered Users ({users.length})
              </CardTitle>
              <CardDescription>
                Search by name, email, or phone and filter across status or role
              </CardDescription>
            </div>
            {(debouncedSearch || statusFilter !== "ALL" || roleFilter !== "ALL") && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchInput("");
                  setDebouncedSearch("");
                  setStatusFilter("ALL");
                  setRoleFilter("ALL");
                }}
                className="min-h-10 gap-1 rounded-full px-3 text-xs"
              >
                <X className="size-3.5" aria-hidden="true" />
                Clear filters
              </Button>
            )}
          </div>

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-sm">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search name, email, username, or phone..."
                aria-label="Search users"
                className="min-h-11 rounded-full border-border bg-background/60 pl-10 focus-visible:ring-lime-400/50"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex max-w-full flex-wrap items-center gap-1 rounded-3xl border border-border/70 bg-accent/70 p-1 sm:rounded-full">
                {(
                  [
                    { value: "ALL", label: "All Status" },
                    { value: UserStatus.ACTIVE, label: "Active" },
                    { value: UserStatus.PENDING, label: "Pending" },
                    { value: UserStatus.BLOCKED, label: "Blocked" },
                  ] as const
                ).map((opt) => (
                  <Button
                    key={opt.value}
                    type="button"
                    size="sm"
                    variant={statusFilter === opt.value ? "default" : "ghost"}
                    onClick={() => setStatusFilter(opt.value)}
                    className={cn(
                      "min-h-10 rounded-full px-3.5 text-xs font-semibold",
                      statusFilter === opt.value &&
                        "bg-lime-400 text-emerald-950 shadow-sm hover:bg-lime-300"
                    )}
                  >
                    {opt.label}
                  </Button>
                ))}
              </div>

              <div className="flex max-w-full flex-wrap items-center gap-1 rounded-3xl border border-border/70 bg-accent/70 p-1 sm:rounded-full">
                {(
                  [
                    { value: "ALL", label: "All Roles" },
                    { value: Role.USER, label: "User" },
                    { value: Role.ADMIN, label: "Admin" },
                  ] as const
                ).map((opt) => (
                  <Button
                    key={opt.value}
                    type="button"
                    size="sm"
                    variant={roleFilter === opt.value ? "default" : "ghost"}
                    onClick={() => setRoleFilter(opt.value)}
                    className={cn(
                      "min-h-10 rounded-full px-3.5 text-xs font-semibold",
                      roleFilter === opt.value &&
                        "bg-lime-400 text-emerald-950 shadow-sm hover:bg-lime-300"
                    )}
                  >
                    {opt.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>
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
          ) : users.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-accent/40 p-8 text-center">
              <Users
                className="mb-2 size-8 text-muted-foreground/60"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-foreground">
                No users match your search or filters
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Try clearing the search query or switching status/role filters.
              </p>
            </div>
          ) : (
            <>
            <div className="space-y-3 md:hidden">
              {users.map((u, index) => {
                const isSelf = currentUser?.id === u.id;
                const busy = updatingId === u.id;
                const badgeMeta = STATUS_BADGE_MAP[u.status];
                return (
                  <div
                    key={u.id}
                    className="kcalio-card-enter kcalio-hover-lift space-y-3 rounded-3xl border border-border/70 bg-accent/40 p-4"
                    style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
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
                      <Badge variant="outline" className={cn("shrink-0 rounded-full", badgeMeta.className)}>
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
                          className="min-h-11 flex-1 gap-1 rounded-full px-3"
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
                          className="min-h-11 flex-1 gap-1 rounded-full px-3"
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
                          className="min-h-11 flex-1 gap-1 rounded-full px-3"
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
            <div className="hidden min-w-0 overflow-x-auto rounded-2xl border border-border/60 md:block">
              <Table className="min-w-[840px]">
                <TableHeader>
                  <TableRow className="bg-accent/60 hover:bg-accent/60">
                    <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">User</TableHead>
                    <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Role</TableHead>
                    <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Status</TableHead>
                    <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Phone / Metrics</TableHead>
                    <TableHead className="text-right text-xs font-semibold tracking-wide text-muted-foreground uppercase">Sessions</TableHead>
                    <TableHead className="text-right text-xs font-semibold tracking-wide text-muted-foreground uppercase">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => {
                    const isSelf = currentUser?.id === u.id;
                    const busy = updatingId === u.id;
                    const badgeMeta = STATUS_BADGE_MAP[u.status];

                    return (
                      <TableRow key={u.id} className="hover:bg-accent/40">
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
                            className={cn(
                              "rounded-full text-[11px]",
                              u.role === Role.ADMIN &&
                                "bg-lime-400 font-bold text-emerald-950 hover:bg-lime-400"
                            )}
                          >
                            {u.role}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn("rounded-full", badgeMeta.className)}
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
                                className={cn(
                                  "min-h-10 gap-1 rounded-full px-3",
                                  u.status === UserStatus.ACTIVE &&
                                    "bg-lime-400 font-semibold text-emerald-950 hover:bg-lime-300"
                                )}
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
                                className={cn(
                                  "min-h-10 gap-1 rounded-full px-3",
                                  u.status === UserStatus.PENDING &&
                                    "bg-lime-400 font-semibold text-emerald-950 hover:bg-lime-300"
                                )}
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
                                className={cn(
                                  "min-h-10 gap-1 rounded-full px-3",
                                  u.status === UserStatus.BLOCKED &&
                                    "bg-lime-400 font-semibold text-emerald-950 hover:bg-lime-300"
                                )}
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
                    className="min-h-11 rounded-full px-5"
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
    </div>
  );
}
