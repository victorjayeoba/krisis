import { useEffect, useState } from "react";
import type { ScanProgress } from "./chain";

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

/** Like useLoad, for a log scan: shows rows after every scan round, not only at the end. */
export function useScan<T>(
  load: (onRows: (rows: T[], progress?: ScanProgress) => void) => Promise<T[]>,
) {
  const [data, setData] = useState<T[]>();
  const [progress, setProgress] = useState<ScanProgress>();
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    load((rows, p) => {
      if (rows.length) setData(rows);
      setProgress(p);
    })
      .then((rows) => {
        setData(rows);
        setDone(true);
      })
      .catch(() => setError("Couldn't reach X Layer. The RPC may be busy, so reload in a moment."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return { data, progress, done, error };
}
