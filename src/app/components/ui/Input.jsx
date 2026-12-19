'use client';

const FIELD_BASE =
  'w-full rounded-lg border border-border-strong bg-subtle px-3 py-2 text-sm text-text-primary placeholder:text-text-muted transition-colors focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-60';

export function Input({ className = '', ...props }) {
  return <input className={`h-10 ${FIELD_BASE} ${className}`} {...props} />;
}

export function Textarea({ className = '', ...props }) {
  return <textarea className={`leading-relaxed ${FIELD_BASE} ${className}`} {...props} />;
}

// Importante: nunca aplicar classe `block` em <select> para evitar quebra da seta nativa.
export function Select({ className = '', children, ...props }) {
  return (
    <select className={`${FIELD_BASE} ${className}`} {...props}>
      {children}
    </select>
  );
}
