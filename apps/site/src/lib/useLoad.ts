import { useEffect, useState } from "react";

/** Runs an async read once on mount; returns its data, or an error message the page can show. */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  useEffect(() => {
    load()
      .then(setData)
      .catch(() => setError("Couldn't reach X Layer. The RPC may be busy, so reload in a moment."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return { data, error };
}
