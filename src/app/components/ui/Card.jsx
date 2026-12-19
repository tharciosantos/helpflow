export default function Card({ className = '', children, ...props }) {
  return (
    <div
      className={`rounded-xl border border-border-default bg-surface light:shadow-xs ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
