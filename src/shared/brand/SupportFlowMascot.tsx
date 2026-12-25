interface SupportFlowMascotProps {
  className?: string;
  decorative?: boolean;
}

export function SupportFlowMascot({ className, decorative = false }: SupportFlowMascotProps) {
  const baseUrl = (import.meta as ImportMeta & { readonly env: { readonly BASE_URL: string } }).env.BASE_URL;

  return (
    <img
      className={className ? `sf-mascot ${className}` : 'sf-mascot'}
      src={`${baseUrl}supportflow-mascot.svg`}
      alt={decorative ? '' : 'Mèo hỗ trợ IT đeo tai nghe, trực bên laptop trên cuốn sách mở.'}
      width={360}
      height={256}
      decoding="async"
    />
  );
}
