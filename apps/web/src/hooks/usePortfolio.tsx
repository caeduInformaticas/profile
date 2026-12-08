import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  demoContent,
  toPublishedContent,
  type Locale,
  type PortfolioContent,
} from "@portfolio/content";
import { loadPublished } from "../lib/repository";
import { reportError, startOperation } from "../lib/telemetry";
type ContentState = {
  content: PortfolioContent;
  loading: boolean;
  refreshing: boolean;
  hasContent: boolean;
  demo: boolean;
  error: string;
  refresh: () => void;
  locale: Locale;
};
const Context = createContext<ContentState | undefined>(undefined);
export function PortfolioProvider({
  children,
  locale,
}: {
  children: ReactNode;
  locale: Locale;
}) {
  const [content, setContent] = useState<PortfolioContent>(() =>
    toPublishedContent(demoContent),
  );
  const [loading, setLoading] = useState(true),
    [refreshing, setRefreshing] = useState(false),
    [hasContent, setHasContent] = useState(false);
  const [demo, setDemo] = useState(false),
    [error, setError] = useState(""),
    [counter, setCounter] = useState(0);
  useEffect(() => {
    let active = true;
    if (counter > 0) setRefreshing(true);
    const finish = startOperation("content_load");
    loadPublished()
      .then((result) => {
        if (active) {
          setContent(result.data);
          setDemo(result.demo);
          setHasContent(true);
          setError("");
        }
      })
      .catch((reason) => {
        if (active) reportError(reason, "content_load");
        if (active)
          setError(
            reason instanceof Error ? reason.message : "content/unavailable",
          );
      })
      .finally(() => {
        if (active) finish();
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      });
    return () => {
      active = false;
    };
  }, [counter]);
  const value = useMemo(
    () => ({
      content,
      loading,
      refreshing,
      hasContent,
      demo,
      error,
      locale,
      refresh: () => setCounter((value) => value + 1),
    }),
    [content, loading, refreshing, hasContent, demo, error, locale],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function usePortfolio() {
  const context = useContext(Context);
  if (!context) throw new Error("PortfolioProvider not mounted");
  return context;
}
