
import { useEffect, useState } from "react";
import { AlertCircle, X } from "lucide-react";

type Notification = {
  message: string;
  id: number;
};

export default function GlobalNotifications() {
  const [notification, setNotification] = useState<Notification | null>(null);

  useEffect(() => {
    const handleApiError = (event: Event) => {
      const customEvent = event as CustomEvent<{ message?: string }>;

      setNotification({
        message:
          customEvent.detail?.message ||
          "Something went wrong. Please try again.",
        id: Date.now(),
      });
    };

    window.addEventListener("edunova:api-error", handleApiError);

    return () => {
      window.removeEventListener("edunova:api-error", handleApiError);
    };
  }, []);

  useEffect(() => {
    if (!notification) return;

    const timeout = window.setTimeout(() => {
      setNotification(null);
    }, 8000);

    return () => window.clearTimeout(timeout);
  }, [notification]);

  if (!notification) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed right-4 top-4 z-[9999] flex w-[calc(100%-2rem)] max-w-md items-start gap-3 rounded-xl border border-red-200 bg-white p-4 shadow-xl"
    >
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-red-800">
          Something went wrong
        </p>

        <p className="mt-1 text-sm leading-5 text-slate-600">
          {notification.message}
        </p>
      </div>

      <button
        type="button"
        onClick={() => setNotification(null)}
        aria-label="Dismiss notification"
        className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
      >
        <X size={17} />
      </button>
    </div>
  );
}
