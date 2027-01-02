interface SupportFlowBrandProps {
  compact?: boolean;
}

export function SupportFlowBrand({ compact = false }: SupportFlowBrandProps) {
  return (
    <span className="sf-brand">
      <svg className="sf-brand__mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <path d="M5 13 13 5h14l-5 5h-7l-3 3H5Zm0 7 5-5h10l3-3h4l-8 8H5Zm0 7 5-5h8l-5 5H5Z" />
      </svg>
      <span className={compact ? 'sf-brand__name--hidden' : undefined}>SupportFlow</span>
    </span>
  );
}
