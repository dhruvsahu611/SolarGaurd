import { useState } from 'react';

export function useAsyncAction() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const run = async (asyncFn) => {
    setLoading(true);
    setError('');
    try {
      const result = await asyncFn();
      return { ok: true, data: result };
    } catch (err) {
      const msg = err?.message || 'Something went wrong.';
      setError(msg);
      return { ok: false, error: msg };
    } finally {
      setLoading(false);
    }
  };

  return { loading, error, setError, run };
}