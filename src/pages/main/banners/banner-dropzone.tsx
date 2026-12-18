import { Button } from "@/components/ui/button";
import { useTranslations } from "@/i18n";
import { UploadIcon } from "@/icons";
import { cn } from "@/utils";
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_BYTES } from "../catalog/shared/types";

interface BannerDropzoneProps {
  previewUrl: string | null;
  error?: string | null;
  disabled?: boolean;
  onSelect: (file: File, objectUrl: string) => void;
}

/** Drag-and-drop banner image uploader with instant validation and landscape preview. */
export default function BannerDropzone({ previewUrl, error, disabled, onSelect }: BannerDropzoneProps) {
  const t = useTranslations("banners.form");
  const tImg = useTranslations("catalog.form");
  const inputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(
    () => () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    },
    [],
  );

  const acceptFile = (file: File | undefined) => {
    if (!file || disabled) return;
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      setLocalError(tImg("imageType"));
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setLocalError(tImg("imageSize"));
      return;
    }
    setLocalError(null);
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    onSelect(file, url);
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    acceptFile(e.target.files?.[0]);
    e.target.value = "";
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    acceptFile(e.dataTransfer.files?.[0]);
  };

  const visibleError = localError || error;

  return (
    <div className="space-y-2">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (!disabled && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragEnter={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        aria-invalid={Boolean(visibleError)}
        className={cn(
          "group relative overflow-hidden rounded-xl border border-dashed transition-colors focus-visible:ring-2 focus-visible:ring-brand-500/25 focus-visible:outline-hidden",
          previewUrl ? "border-separator bg-fill/40" : "bg-fill/50 px-5 py-7",
          dragging && "border-accent bg-accent-soft/40",
          visibleError && "border-danger bg-danger/5",
          disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:border-accent",
        )}
      >
        {previewUrl ? (
          <div className="relative aspect-[16/7] w-full overflow-hidden">
            <img src={previewUrl} alt={t("imagePreview")} className="size-full object-cover" />
            <div className="absolute inset-0 flex items-end justify-end bg-black/0 p-3 transition-colors group-hover:bg-black/25">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  inputRef.current?.click();
                }}
                className="bg-surface/95 shadow-xs"
              >
                {t("imageReplace")}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-center">
            <span className="grid size-10 place-items-center rounded-full bg-surface text-label-secondary shadow-theme-xs">
              <UploadIcon className="size-5" aria-hidden="true" />
            </span>
            <p className="text-sm font-medium text-label">{t("imageDrop")}</p>
            <p className="text-xs text-label-secondary">{t("imageHint")}</p>
          </div>
        )}
      </div>

      {previewUrl && <p className="text-xs text-label-secondary">{t("imageHint")}</p>}
      {visibleError && (
        <p role="alert" className="text-xs text-danger">
          {visibleError}
        </p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(",")}
        onChange={handleInputChange}
        disabled={disabled}
        className="sr-only"
      />
    </div>
  );
}
