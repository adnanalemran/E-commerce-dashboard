import { bannersApi, type Banner, type BannerPlacement } from "@/api/content";
import { queryKeys } from "@/api/query-client";
import { ConfirmDeleteDialog, FormDialog, ListCard, ListState } from "@/components/shared/crud";
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import { PageMeta } from "@/components/shared/page-meta";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useLocale, useTranslations } from "@/i18n";
import { ArrowDownIcon, ArrowUpIcon, CheckCircleIcon, PencilIcon, PlusIcon, TrashBinIcon } from "@/icons";
import { cn } from "@/utils";
import { getApiErrorMessage } from "@/utils/form-errors";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import BannerForm from "./banner-form";

const PLACEMENT_TABS = ["HERO", "PROMO"] as const;
type VisiblePlacement = (typeof PLACEMENT_TABS)[number];

export default function BannersPage() {
  const t = useTranslations("banners");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: queryKeys.banners, queryFn: ({ signal }) => bannersApi.list(signal) });

  const [tab, setTab] = useState<VisiblePlacement>("HERO");
  const [editing, setEditing] = useState<Banner | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<Banner | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const banners = query.data ?? [];
  const list = banners.filter((b) => b.placement === tab);
  const hasPromo = banners.some((b) => b.placement === "PROMO");
  const dateFmt = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });

  const refresh = () => void queryClient.invalidateQueries({ queryKey: queryKeys.banners });

  const notifySuccess = (msg: string) => {
    setActionError(null);
    setFeedback(msg);
  };

  const handleToggle = async (banner: Banner, nextActive: boolean) => {
    setTogglingId(banner.id);
    setActionError(null);
    try {
      const updated = await bannersApi.toggle(banner.id, nextActive);
      queryClient.setQueryData<Banner[]>(queryKeys.banners, (prev) =>
        prev?.map((item) => (item.id === banner.id ? updated : item)),
      );
      notifySuccess(nextActive ? t("feedback.toggledOn") : t("feedback.toggledOff"));
    } catch (error) {
      setActionError(getApiErrorMessage(error, { network: t("errors.network"), unexpected: t("errors.unexpected") }));
    } finally {
      setTogglingId(null);
    }
  };

  const commitReorder = async (nextGroup: Banner[], placement: BannerPlacement) => {
    const previous = queryClient.getQueryData<Banner[]>(queryKeys.banners);
    const optimistic = (previous ?? []).map((item) => {
      if (item.placement !== placement) return item;
      const idx = nextGroup.findIndex((g) => g.id === item.id);
      return idx === -1 ? item : { ...item, orderNo: idx };
    });
    optimistic.sort((a, b) => a.placement.localeCompare(b.placement) || a.orderNo - b.orderNo);
    queryClient.setQueryData<Banner[]>(queryKeys.banners, optimistic);

    setReordering(true);
    setActionError(null);
    try {
      const updatedAll = await bannersApi.reorder(nextGroup.map((b) => b.id));
      queryClient.setQueryData<Banner[]>(queryKeys.banners, updatedAll);
      notifySuccess(t("feedback.reordered"));
    } catch (error) {
      if (previous) queryClient.setQueryData(queryKeys.banners, previous);
      setActionError(getApiErrorMessage(error, { network: t("errors.network"), unexpected: t("errors.unexpected") }));
    } finally {
      setReordering(false);
    }
  };

  const moveByIndex = (fromIdx: number, toIdx: number) => {
    if (reordering || fromIdx === toIdx || toIdx < 0 || toIdx >= list.length) return;
    const copy = [...list];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    void commitReorder(copy, tab);
  };

  const handleDrop = (targetId: string) => {
    const sourceId = dragId;
    setDragId(null);
    setOverId(null);
    if (!sourceId || sourceId === targetId) return;
    const fromIdx = list.findIndex((b) => b.id === sourceId);
    const toIdx = list.findIndex((b) => b.id === targetId);
    moveByIndex(fromIdx, toIdx);
  };

  return (
    <div className="space-y-4">
      <PageMeta title={t("metaTitle")} description={t("description")} />
      <PageBreadcrumb pageTitle={t("title")} />

      {feedback && (
        <Alert variant="success" className="px-4 py-3">
          <CheckCircleIcon aria-hidden="true" />
          <AlertTitle className="text-sm font-medium">{feedback}</AlertTitle>
        </Alert>
      )}

      {actionError && (
        <Alert variant="destructive" className="px-4 py-3">
          <AlertTitle className="text-sm font-medium">{actionError}</AlertTitle>
        </Alert>
      )}

      <ListCard
        title={t("listTitle")}
        description={t("description")}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            {(hasPromo || tab === "PROMO") && (
              <div className="inline-flex rounded-full border border-separator bg-fill/60 p-1">
                {PLACEMENT_TABS.map((key) => {
                  const active = tab === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setTab(key)}
                      className={cn(
                        "rounded-full px-3.5 py-1 text-xs font-medium transition-colors",
                        active ? "bg-surface text-label shadow-theme-xs" : "text-label-secondary hover:text-label",
                      )}
                    >
                      {t(`tabs.${key}`)}
                    </button>
                  );
                })}
              </div>
            )}
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <PlusIcon className="size-4" aria-hidden="true" />
              {t("create")}
            </Button>
          </div>
        }
      >
        <ListState
          isLoading={query.isPending}
          error={query.error}
          isEmpty={list.length === 0}
          emptyTitle={t("empty")}
          emptyHint={t("emptyHint")}
          onRetry={() => void query.refetch()}
        >
          {list.length > 1 && (
            <div className="border-t border-separator bg-fill/35 px-5 py-2 text-xs text-label-secondary sm:px-6">
              {t("dragHint")}
            </div>
          )}
          <ul className="divide-y divide-separator border-t border-separator">
            {list.map((b, idx) => {
              const displayTitle = b.title?.trim() || t("untitled");
              const isDragging = dragId === b.id;
              const isDropTarget = overId === b.id && dragId !== b.id;

              return (
                <li
                  key={b.id}
                  draggable={!reordering}
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", b.id);
                    setDragId(b.id);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragId && dragId !== b.id) setOverId(b.id);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDrop(b.id);
                  }}
                  onDragEnd={() => {
                    setDragId(null);
                    setOverId(null);
                  }}
                  className={cn(
                    "flex flex-col gap-4 px-5 py-4 transition-colors sm:flex-row sm:items-center sm:px-6",
                    isDragging && "opacity-50",
                    isDropTarget && "bg-accent-soft/35",
                  )}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3.5 sm:gap-4">
                    <span
                      title={t("dragHandle")}
                      aria-hidden="true"
                      className="hidden cursor-grab text-label-tertiary select-none hover:text-label-secondary sm:grid sm:place-items-center"
                    >
                      <svg className="size-4" viewBox="0 0 16 16" fill="currentColor">
                        <circle cx="5.5" cy="3.5" r="1.2" />
                        <circle cx="10.5" cy="3.5" r="1.2" />
                        <circle cx="5.5" cy="8" r="1.2" />
                        <circle cx="10.5" cy="8" r="1.2" />
                        <circle cx="5.5" cy="12.5" r="1.2" />
                        <circle cx="10.5" cy="12.5" r="1.2" />
                      </svg>
                    </span>

                    <span className="hidden w-7 shrink-0 text-center text-xs font-semibold text-label-secondary tabular-nums sm:inline-block">
                      {t("orderNumber", { number: idx + 1 })}
                    </span>

                    <div className="aspect-[16/7] w-28 shrink-0 overflow-hidden rounded-xl border border-separator bg-fill sm:w-36">
                      {b.image && <img src={b.image} alt="" className="size-full object-cover" />}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            "truncate text-sm font-semibold",
                            b.title ? "text-label" : "italic text-label-secondary",
                          )}
                        >
                          {displayTitle}
                        </span>
                        <Badge variant="light" color={b.isActive ? "success" : "gray"} size="sm">
                          {b.isActive ? t("active") : t("hidden")}
                        </Badge>
                      </div>
                      {b.subtitle && <p className="truncate text-xs text-label-secondary">{b.subtitle}</p>}
                      <p className="truncate text-xs text-label-secondary">
                        {b.ctaLabel && (
                          <span className="me-2 inline-block rounded bg-fill px-1.5 py-0.5 text-[11px] font-medium text-label">
                            {b.ctaLabel}
                          </span>
                        )}
                        <span>{b.href ?? t("noLink")}</span>
                        {" · "}
                        <span>{t("updatedAt", { date: dateFmt.format(new Date(b.updatedAt)) })}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 sm:justify-end">
                    <div className="flex items-center gap-2">
                      <Switch
                        size="sm"
                        checked={b.isActive}
                        disabled={togglingId === b.id}
                        aria-label={t("toggleStatus", { title: displayTitle })}
                        onCheckedChange={(checked) => void handleToggle(b, checked)}
                      />
                    </div>

                    <div className="flex items-center gap-1">
                      {list.length > 1 && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            disabled={idx === 0 || reordering}
                            aria-label={t("moveUp")}
                            onClick={() => moveByIndex(idx, idx - 1)}
                          >
                            <ArrowUpIcon className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            disabled={idx === list.length - 1 || reordering}
                            aria-label={t("moveDown")}
                            onClick={() => moveByIndex(idx, idx + 1)}
                          >
                            <ArrowDownIcon className="size-4" />
                          </Button>
                        </>
                      )}
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("edit", { title: displayTitle })}
                        onClick={() => {
                          setEditing(b);
                          setFormOpen(true);
                        }}
                      >
                        <PencilIcon className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("delete", { title: displayTitle })}
                        onClick={() => setDeleting(b)}
                      >
                        <TrashBinIcon className="size-4" />
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </ListState>
      </ListCard>

      <FormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editing ? t("editTitle") : t("createTitle")}
        description={t("formHint")}
        wide
      >
        <BannerForm
          banner={editing}
          placement={tab}
          onSaved={(created) => {
            setFormOpen(false);
            refresh();
            notifySuccess(created ? t("feedback.created") : t("feedback.updated"));
          }}
        />
      </FormDialog>

      <ConfirmDeleteDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={deleting?.title?.trim() ? t("deleteNamedTitle", { title: deleting.title }) : t("deleteTitle")}
        description={t("deleteDescription")}
        onConfirm={async () => {
          if (!deleting) return;
          await bannersApi.remove(deleting.id);
          refresh();
          notifySuccess(t("feedback.deleted"));
        }}
      />
    </div>
  );
}
