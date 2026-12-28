import { AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

interface StatusBannerProps {
  variant: 'error' | 'warning' | 'info';
  title: string;
  message: string;
  hint?: string;
  onDismiss?: () => void;
}

export function StatusBanner({
  variant,
  title,
  message,
  hint,
  onDismiss,
}: StatusBannerProps) {
  const styles = {
    error: {
      container:
        'border-red-200 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-100',
      icon: 'text-red-600 dark:text-red-400',
      hint: 'text-red-800/80 dark:text-red-200/80',
      Icon: AlertCircle,
    },
    warning: {
      container:
        'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/35 dark:text-amber-100',
      icon: 'text-amber-600 dark:text-amber-400',
      hint: 'text-amber-900/80 dark:text-amber-200/80',
      Icon: AlertTriangle,
    },
    info: {
      container:
        'border-teal-200 bg-teal-50 text-teal-950 dark:border-teal-900/60 dark:bg-teal-950/35 dark:text-teal-100',
      icon: 'text-teal-700 dark:text-teal-400',
      hint: 'text-teal-900/80 dark:text-teal-200/80',
      Icon: Info,
    },
  }[variant];

  const IconComponent = styles.Icon;

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`animate-fade-up flex items-start gap-3 rounded-xl border px-4 py-3.5 text-sm ${styles.container}`}
    >
      <IconComponent className={`mt-0.5 h-5 w-5 shrink-0 ${styles.icon}`} />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-semibold leading-snug">{title}</p>
        <p className="leading-relaxed opacity-95">{message}</p>
        {hint && <p className={`text-xs leading-relaxed ${styles.hint}`}>{hint}</p>}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg p-1 opacity-70 transition-opacity hover:opacity-100"
          aria-label="Dismiss notification"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
