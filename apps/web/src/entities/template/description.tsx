export function TemplateDescription({
  templateId,
  romantic,
  warmPortrait,
  watercolorRoses,
  fallback,
  className,
}: {
  templateId: string;
  romantic: string;
  warmPortrait: string;
  watercolorRoses: string;
  fallback?: string;
  className?: string;
}) {
  const description =
    templateId === "romantic"
      ? romantic
      : templateId === "watercolor-roses"
        ? watercolorRoses
        : templateId === "warm-portrait"
          ? warmPortrait
          : fallback;
  return description ? <p className={className}>{description}</p> : null;
}
