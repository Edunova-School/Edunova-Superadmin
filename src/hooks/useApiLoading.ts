
import { useEffect, useState } from "react";

type LoadingState = Record<string, number>;

interface RequestEventDetail {
  key: string;
}

export const useApiLoading = () => {
  const [requests, setRequests] = useState<LoadingState>({});

  useEffect(() => {
    const handleRequestStart = (event: Event) => {
      const { key } = (event as CustomEvent<RequestEventDetail>).detail;

      if (!key) return;

      setRequests((previous) => ({
        ...previous,
        [key]: (previous[key] || 0) + 1,
      }));
    };

    const handleRequestEnd = (event: Event) => {
      const { key } = (event as CustomEvent<RequestEventDetail>).detail;

      if (!key) return;

      setRequests((previous) => {
        const count = previous[key] || 0;

        if (count <= 1) {
          const updated = { ...previous };
          delete updated[key];
          return updated;
        }

        return {
          ...previous,
          [key]: count - 1,
        };
      });
    };

    window.addEventListener("edunova:request-start", handleRequestStart);
    window.addEventListener("edunova:request-end", handleRequestEnd);

    return () => {
      window.removeEventListener("edunova:request-start", handleRequestStart);
      window.removeEventListener("edunova:request-end", handleRequestEnd);
    };
  }, []);

 const isLoading = (key: string): boolean => {
  return Object.entries(requests).some(
    ([requestKey, count]) =>
      count > 0 &&
      (requestKey === key || requestKey.startsWith(`${key}?`))
  );
};

  const activeRequestCount = Object.values(requests).reduce(
    (total, count) => total + count,
    0
  );

  return {
    isLoading,
    isAnyLoading: activeRequestCount > 0,
    activeRequestCount,
  };
};
