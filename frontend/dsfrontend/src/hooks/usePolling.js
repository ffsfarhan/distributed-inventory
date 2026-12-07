// src/hooks/usePolling.js
//
// PURPOSE: A reusable hook that calls a fetch function on an interval.
//
// WHY POLLING INSTEAD OF WEBSOCKETS?
// For a course project, polling is simpler and easier to understand.
// WebSockets require socket.io setup on every service.
// Every 5 seconds is fine for a demo — in production you'd use
// Server-Sent Events (SSE) or WebSockets for real-time updates.
//
// HOW IT WORKS:
//   1. Call fetchFn() immediately on mount
//   2. Set up an interval to call it every `intervalMs`
//   3. Clean up the interval when the component unmounts
//      (prevents "can't update state on unmounted component" errors)

import { useState, useEffect, useCallback, useRef } from "react";

const usePolling = (fetchFn, intervalMs = 5000, deps = []) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const isMountedRef = useRef(true);

  const execute = useCallback(async () => {
    try {
      const result = await fetchFn();
      if (isMountedRef.current) {
        setData(result);
        setError(null);
      }
    } catch (err) {
      if (isMountedRef.current) {
        setError(err.response?.data?.error || err.message || "Request failed");
      }
    } finally {
      if (isMountedRef.current) setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    isMountedRef.current = true;

    // Fetch immediately
    execute();

    // Then fetch on interval
    const interval = setInterval(execute, intervalMs);

    // Cleanup: stop interval when component unmounts
    return () => {
      isMountedRef.current = false;
      clearInterval(interval);
    };
  }, [execute, intervalMs]);

  return { data, loading, error, refetch: execute };
};

export default usePolling;
