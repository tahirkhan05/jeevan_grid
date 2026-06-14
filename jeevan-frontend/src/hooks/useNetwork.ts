import { useEffect, useState } from "react";

async function checkConnectivity(): Promise<boolean> {
  try {
    // Fetch a tiny resource with a cache-bust to avoid cached responses
    const res = await fetch(`https://www.google.com/favicon.ico?_=${Date.now()}`, {
      method: "HEAD",
      mode: "no-cors",
      cache: "no-store",
    });
    // no-cors mode always returns opaque response — if it doesn't throw, we're online
    return true;
  } catch {
    return false;
  }
}

export function useNetwork() {
  const [isOnline, setIsOnline] = useState(true); // optimistic default

  useEffect(() => {
    let cancelled = false;

    async function probe() {
      const online = await checkConnectivity();
      if (!cancelled) setIsOnline(online);
    }

    // Check immediately on mount
    probe();

    // Re-check when browser fires online/offline events
    const handleOnline = () => probe();
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Periodic probe every 30s to catch silent disconnects
    const interval = setInterval(probe, 30_000);

    return () => {
      cancelled = true;
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      clearInterval(interval);
    };
  }, []);

  return { isOnline, isOffline: !isOnline };
}
