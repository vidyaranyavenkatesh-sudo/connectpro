import { useEffect, useRef, useState, useCallback } from 'react';

export default function useInfiniteScroll(callback, hasMore) {
  const observer = useRef();
  const [loading, setLoading] = useState(false);

  const lastElementRef = useCallback(node => {
    if (loading) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        setLoading(true);
        Promise.resolve(callback()).finally(() => setLoading(false));
      }
    });
    if (node) observer.current.observe(node);
  }, [loading, hasMore, callback]);

  return [lastElementRef, loading];
}