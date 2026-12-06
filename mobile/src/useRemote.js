import { useEffect, useState } from 'react';

const loading = { loading: true, response: null, error: '', status: 0 };

export function useRemote(load, enabled = true) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    setResult(null);
    load().then((response) => {
      if (active) setResult({ load, revision, loading: false, response, error: '', status: 0 });
    }).catch((error) => {
      if (active) setResult({ load, revision, loading: false, response: null, error: error.message, status: error.status });
    });
    return () => { active = false; };
  }, [load, enabled, revision]);

  const current = enabled && result?.load === load && result.revision === revision ? result : loading;
  return { ...current, reload: () => setRevision((value) => value + 1) };
}
