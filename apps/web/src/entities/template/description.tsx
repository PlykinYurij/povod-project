export function TemplateDescription({
  templateId,
  romantic,
  watercolorRoses,
  fallback,
  className,
}: {
  templateId: string;
  romantic: string;
  watercolorRoses: string;
  fallback?: string;
  className?: string;
}) {
  const description =
    templateId === "romantic"
      ? romantic
      : templateId === "watercolor-roses"
        ? watercolorRoses
        : fallback;
  return description ? <p className={className}>{description}</p> : null;
}
