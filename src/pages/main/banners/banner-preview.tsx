import { useTranslations } from "@/i18n";
import { ChevronRightIcon } from "@/icons";

interface BannerPreviewProps {
  imageUrl: string | null;
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
  href?: string;
}

/** Real-time minimal hero banner preview mirroring storefront typography and element hiding. */
export default function BannerPreview({ imageUrl, title, subtitle, ctaLabel, href }: BannerPreviewProps) {
  const t = useTranslations("banners");
  const cleanTitle = title?.trim();
  const cleanSubtitle = subtitle?.trim();
  const cleanCta = ctaLabel?.trim();
  const cleanHref = href?.trim();
  const hasOverlay = Boolean(cleanTitle || cleanSubtitle || cleanCta);

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-label-secondary">{t("livePreview")}</p>
      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-separator bg-fill">
        {imageUrl ? (
          <img src={imageUrl} alt="" className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center px-6 text-center text-xs text-label-secondary">
            {t("previewEmpty")}
          </div>
        )}

        {imageUrl && hasOverlay && (
          <div
            className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/40 to-transparent rtl:bg-gradient-to-l"
            aria-hidden="true"
          />
        )}

        {hasOverlay && (
          <div className="absolute inset-0 flex max-w-[78%] flex-col justify-center gap-2 p-5 text-white">
            {cleanTitle && (
              <p className="line-clamp-2 text-lg leading-tight font-semibold tracking-tight">{cleanTitle}</p>
            )}
            {cleanSubtitle && <p className="line-clamp-2 text-xs leading-relaxed text-white/85">{cleanSubtitle}</p>}
            {cleanCta && (
              <div className="pt-1">
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-[11px] font-semibold text-gray-900">
                  {cleanCta}
                  <ChevronRightIcon className="size-3 rtl:rotate-180" aria-hidden="true" />
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {cleanHref && (
        <p className="truncate text-xs text-label-secondary">
          <span className="font-medium text-label">{t("form.href")}:</span> {cleanHref}
        </p>
      )}
    </div>
  );
}
