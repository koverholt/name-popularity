import { useState, useEffect } from 'react';
import type { NameData } from '../types';

const API_URL = 'https://name-popularity-67ugd5bjtq-uc.a.run.app';

export function useNameData(name: string) {
  const [data, setData] = useState<NameData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!name) return;

    setLoading(true);
    setError(null);

    fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch');
        return res.json();
      })
      .then((data: NameData) => {
        setData(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [name]);

  return { data, loading, error };
}
