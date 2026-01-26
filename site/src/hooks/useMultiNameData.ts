import { useState, useEffect } from 'react';
import type { NameData } from '../types';

const API_URL = 'https://name-popularity-67ugd5bjtq-uc.a.run.app';

async function fetchName(name: string): Promise<NameData | null> {
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export function useMultiNameData(names: string[]) {
  const [data, setData] = useState<Map<string, NameData>>(new Map());
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    if (names.length === 0) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrors([]);

    Promise.all(names.map(fetchName)).then((results) => {
      const newData = new Map<string, NameData>();
      const newErrors: string[] = [];

      results.forEach((result, i) => {
        if (result) {
          newData.set(names[i], result);
        } else {
          newErrors.push(names[i]);
        }
      });

      setData(newData);
      setErrors(newErrors);
      setLoading(false);
    });
  }, [names.join(',')]);

  return { data, loading, errors };
}
