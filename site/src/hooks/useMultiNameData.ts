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
  const [loading, setLoading] = useState(names.length > 0);
  const [errors, setErrors] = useState<string[]>([]);

  const namesKey = names.join(',');

  useEffect(() => {
    let cancelled = false;
    const currentNames = namesKey ? namesKey.split(',') : [];

    async function load() {
      if (currentNames.length === 0) {
        setData(new Map());
        setErrors([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrors([]);

      const results = await Promise.all(currentNames.map(fetchName));
      if (cancelled) return;

      const newData = new Map<string, NameData>();
      const newErrors: string[] = [];

      results.forEach((result, i) => {
        if (result && (result.male_year.length > 0 || result.female_year.length > 0)) {
          newData.set(currentNames[i], result);
        } else {
          newErrors.push(currentNames[i]);
        }
      });

      setData(newData);
      setErrors(newErrors);
      setLoading(false);
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [namesKey]);

  return { data, loading, errors };
}
