import type { Translator } from "@/i18n";
import { z } from "zod";

export const bannerSchema = (t: Translator) =>
  z
    .object({
      title: z.string().trim().max(120),
      subtitle: z.string().trim().max(200),
      ctaLabel: z.string().trim().max(40),
      href: z
        .string()
        .trim()
        .max(300)
        .refine(
          (v) => v === "" || v.startsWith("/") || /^https?:\/\//i.test(v),
          t("validation.href"),
        ),
      isActive: z.boolean(),
      startsAt: z.string(),
      endsAt: z.string(),
    })
    .refine((v) => !v.startsAt || !v.endsAt || v.endsAt > v.startsAt, {
      path: ["endsAt"],
      message: t("validation.endAfterStart"),
    });

export type BannerFormValues = z.infer<ReturnType<typeof bannerSchema>>;

export const toLocalDateTimeInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
