
import { useEffect, useState } from "react";
import { Wifi, WifiOff } from "lucide-react";

export default function ConnectionStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showRestored, setShowRestored] = useState(false);

  useEffect(() => {
    const handleOffline = () => {
      setIsOnline(false);
      setShowRestored(false);
    };

    const handleOnline = () => {
      setIsOnline(true);
      setShowRestored(true);
    };

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);

    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, []);

  useEffect(() => {
    if (!showRestored) return;

    const timeout = window.setTimeout(() => {
      setShowRestored(false);
    }, 4000);

    return () => window.clearTimeout(timeout);
  }, [showRestored]);

  if (isOnline && !showRestored) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed left-1/2 top-4 z-[100] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium shadow-lg ${
        isOnline
          ? "border border-green-200 bg-green-50 text-green-800"
          : "border border-red-200 bg-red-50 text-red-800"
      }`}
    >
      {isOnline ? (
        <Wifi className="h-5 w-5 shrink-0" />
      ) : (
        <WifiOff className="h-5 w-5 shrink-0" />
      )}

      <div>
        <p className="font-semibold">
          {isOnline ? "Connection restored" : "You're offline"}
        </p>

        <p className="mt-0.5 text-xs font-normal">
          {isOnline
            ? "Your internet connection is back. You can continue using EduNova."
            : "Check your internet connection to continue using EduNova."}
        </p>
      </div>
    </div>
  );
}
