export function TemplateDescription({
  templateId,
  romantic,
  fallback,
  className,
}: {
  templateId: string;
  romantic: string;
  fallback?: string;
  className?: string;
}) {
  const description = templateId === "romantic" ? romantic : fallback;
  return description ? <p className={className}>{description}</p> : null;
}
