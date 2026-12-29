const VARIANTS = {
  error:
    'border-error-border bg-error-soft text-error',
  success:
    'border-success-border bg-success-soft text-success',
  warning:
    'border-warning-border bg-warning-soft text-warning',
  info:
    'border-border-default bg-subtle text-text-subtle',
};

export default function Alert({
  variant = 'info',
  role,
  className = '',
  children,
  ...props
}) {
  const computedRole = role ?? (variant === 'error' ? 'alert' : 'status');
  return (
    <div
      role={computedRole}
      className={`rounded-lg border px-3.5 py-2.5 text-sm ${VARIANTS[variant] ?? VARIANTS.info} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
