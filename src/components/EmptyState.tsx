import { AlertCircle } from "lucide-react";

export function EmptyState({ title, message, icon: Icon = AlertCircle, action }: {
  title: string;
  message: string;
  icon?: typeof AlertCircle;
  action?: React.ReactNode;
}) {
  return (
    <div className="card p-10 text-center animate-fade-in">
      <div className="mx-auto h-12 w-12 rounded-2xl bg-ink-100 grid place-items-center mb-4">
        <Icon className="h-6 w-6 text-ink-400" />
      </div>
      <h3 className="font-display text-base font-semibold text-ink-800">{title}</h3>
      <p className="text-sm text-ink-500 mt-1 max-w-sm mx-auto">{message}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex items-center gap-2 animate-fade-in">
      <AlertCircle className="h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
