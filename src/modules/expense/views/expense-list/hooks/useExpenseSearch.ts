import { useEffect, useEffectEvent, useRef, useState } from "react";

type Params = {
  search: (query: string) => Promise<void>;
  dateRangeStart: string;
  dateRangeEnd: string;
};

export function useExpenseSearch({
  dateRangeStart,
  dateRangeEnd,
  search,
}: Params) {
  const [searchQuery, setSearchQuery] = useState("");
  const lastSearchQueryRef = useRef("");

  const syncSearchResults = useEffectEvent((query: string) => {
    if (!query) {
      void search("");
      return;
    }

    lastSearchQueryRef.current = query;
    void search(query);
  });

  useEffect(() => {
    const query = searchQuery.trim();

    if (!query) {
      if (lastSearchQueryRef.current) {
        lastSearchQueryRef.current = "";
        syncSearchResults("");
      }

      return;
    }

    const handler = setTimeout(() => {
      syncSearchResults(query);
    }, 300);

    return () => clearTimeout(handler);

    // useEffectEvent intentionally tidak dimasukkan ke dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateRangeStart, dateRangeEnd, searchQuery]);

  return {
    searchQuery,
    setSearchQuery,
  };
}
