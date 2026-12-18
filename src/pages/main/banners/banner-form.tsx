import { bannersApi, type Banner, type BannerPlacement } from "@/api/content";
import { FormActions } from "@/components/shared/crud";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useTranslations } from "@/i18n";
import { applyFieldErrors, getApiErrorMessage } from "@/utils/form-errors";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import BannerDropzone from "./banner-dropzone";
import BannerPreview from "./banner-preview";
import { bannerSchema, toLocalDateTimeInput, type BannerFormValues } from "./schema";

interface BannerFormProps {
  banner: Banner | null;
  placement: BannerPlacement;
  onSaved: (created: boolean) => void;
}

export default function BannerForm({ banner, placement, onSaved }: BannerFormProps) {
  const t = useTranslations("banners");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(banner?.image ?? null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [showSchedule, setShowSchedule] = useState(Boolean(banner?.startsAt || banner?.endsAt));

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BannerFormValues>({
    resolver: zodResolver(bannerSchema(t)),
    defaultValues: {
      title: banner?.title ?? "",
      subtitle: banner?.subtitle ?? "",
      ctaLabel: banner?.ctaLabel ?? "",
      href: banner?.href ?? "",
      isActive: banner?.isActive ?? true,
      startsAt: toLocalDateTimeInput(banner?.startsAt ?? null),
      endsAt: toLocalDateTimeInput(banner?.endsAt ?? null),
    },
  });

  const liveValues = useWatch({ control });

  const onSubmit = async (values: BannerFormValues) => {
    setFormError(null);
    setImageError(null);

    if (!banner && !imageFile) {
      setImageError(t("validation.imageRequired"));
      return;
    }

    const input = {
      title: values.title || null,
      subtitle: values.subtitle || null,
      ctaLabel: values.ctaLabel || null,
      href: values.href || null,
      placement: banner?.placement ?? placement,
      ...(banner ? { orderNo: banner.orderNo } : {}),
      isActive: values.isActive,
      startsAt: values.startsAt ? new Date(values.startsAt).toISOString() : null,
      endsAt: values.endsAt ? new Date(values.endsAt).toISOString() : null,
      image: imageFile,
    };

    try {
      if (banner) {
        await bannersApi.update(banner.id, input);
        onSaved(false);
      } else {
        await bannersApi.create(input);
        onSaved(true);
      }
    } catch (error) {
      const mapped = applyFieldErrors(error, setError, {
        title: "title",
        subtitle: "subtitle",
        href: "href",
        endsAt: "endsAt",
      });
      if (!mapped) {
        setFormError(getApiErrorMessage(error, { network: t("errors.network"), unexpected: t("errors.unexpected") }));
      }
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      {formError && (
        <Alert variant="destructive">
          <AlertTitle>{formError}</AlertTitle>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
        <div className="space-y-4">
          <Field className="gap-1.5">
            <FieldLabel>
              {t("form.image")} <span className="text-danger">*</span>
            </FieldLabel>
            <BannerDropzone
              previewUrl={previewUrl}
              error={imageError}
              disabled={isSubmitting}
              onSelect={(file, url) => {
                setImageFile(file);
                setPreviewUrl(url);
                setImageError(null);
              }}
            />
          </Field>

          <Field data-invalid={Boolean(errors.title)} className="gap-1.5">
            <FieldLabel>
              {t("form.title")}{" "}
              <span className="font-normal text-label-secondary">({t("optional")})</span>
            </FieldLabel>
            <Input
              {...register("title")}
              placeholder={t("form.titlePlaceholder")}
              aria-invalid={errors.title ? "true" : undefined}
            />
            <FieldError errors={[errors.title]} />
          </Field>

          <Field data-invalid={Boolean(errors.subtitle)} className="gap-1.5">
            <FieldLabel>
              {t("form.subtitle")}{" "}
              <span className="font-normal text-label-secondary">({t("optional")})</span>
            </FieldLabel>
            <Input
              {...register("subtitle")}
              placeholder={t("form.subtitlePlaceholder")}
              aria-invalid={errors.subtitle ? "true" : undefined}
            />
            <FieldError errors={[errors.subtitle]} />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field className="gap-1.5">
              <FieldLabel>
                {t("form.ctaLabel")}{" "}
                <span className="font-normal text-label-secondary">({t("optional")})</span>
              </FieldLabel>
              <Input {...register("ctaLabel")} placeholder={t("form.ctaPlaceholder")} />
            </Field>
            <Field data-invalid={Boolean(errors.href)} className="gap-1.5">
              <FieldLabel>
                {t("form.href")}{" "}
                <span className="font-normal text-label-secondary">({t("optional")})</span>
              </FieldLabel>
              <Input
                {...register("href")}
                placeholder={t("form.hrefPlaceholder")}
                aria-invalid={errors.href ? "true" : undefined}
              />
              <FieldError errors={[errors.href]} />
            </Field>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-separator bg-fill/50 px-4 py-3">
            <div>
              <label htmlFor="banner-active" className="block text-sm font-medium text-label">
                {t("form.active")}
              </label>
              <p className="text-xs text-label-secondary">{t("form.activeHint")}</p>
            </div>
            <Controller
              control={control}
              name="isActive"
              render={({ field }) => (
                <Switch
                  id="banner-active"
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(checked)}
                />
              )}
            />
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowSchedule((prev) => !prev)}
              className="text-xs font-medium text-label-secondary underline-offset-4 hover:text-label hover:underline"
            >
              {t("scheduleToggle")}
            </button>
            {showSchedule && (
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field className="gap-1.5">
                  <FieldLabel>{t("form.startsAt")}</FieldLabel>
                  <Input {...register("startsAt")} type="datetime-local" />
                </Field>
                <Field data-invalid={Boolean(errors.endsAt)} className="gap-1.5">
                  <FieldLabel>{t("form.endsAt")}</FieldLabel>
                  <Input {...register("endsAt")} type="datetime-local" />
                  <FieldError errors={[errors.endsAt]} />
                </Field>
              </div>
            )}
          </div>
        </div>

        <div className="lg:sticky lg:top-2">
          <BannerPreview
            imageUrl={previewUrl}
            title={liveValues.title}
            subtitle={liveValues.subtitle}
            ctaLabel={liveValues.ctaLabel}
            href={liveValues.href}
          />
        </div>
      </div>

      <FormActions busy={isSubmitting} submitLabel={banner ? t("form.save") : t("form.create")} />
    </form>
  );
}
