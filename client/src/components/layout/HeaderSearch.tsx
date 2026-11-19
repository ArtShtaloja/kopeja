import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bird, CircleAlert, Loader2, Search, SearchX, X } from 'lucide-react';
import { CATEGORY_LABELS, sq, type SearchResultDTO } from '@kopeja/shared';
import { CowIcon } from '@/components/icons';
import { FlockStatusBadge, StatusBadge } from '@/components/shared/badges';
import { PhotoThumb } from '@/components/shared/PhotoThumb';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { useDebounced } from '@/hooks/useDebounced';
import { cowPhotoUrl, flockPhotoUrl, useSearch } from '@/lib/queries';

const t = sq.search;

type SearchItem =
  | { kind: 'cow'; key: string; href: string; data: SearchResultDTO['cows'][number] }
  | { kind: 'flock'; key: string; href: string; data: SearchResultDTO['flocks'][number] };

/** All the state of one search box: text, debounced query, flattened results and the highlighted row. */
function useSearchController(onNavigate: () => void) {
  const [q, setQState] = useState('');
  const [active, setActive] = useState(0);
  /** Enter pressed while the answer for the typed text was still on its way. */
  const enterQueued = useRef(false);
  const setQ = useCallback((value: string) => {
    enterQueued.current = false;
    setQState(value);
  }, []);
  const trimmed = q.trim();
  const debounced = useDebounced(trimmed, 250);
  const query = useSearch(debounced);
  const navigate = useNavigate();

  const items = useMemo<SearchItem[]>(() => {
    if (!debounced || !query.data) return [];
    return [
      ...query.data.cows.map((c): SearchItem => ({ kind: 'cow', key: `c${c.id}`, href: `/lopet/${c.id}`, data: c })),
      ...query.data.flocks.map((f): SearchItem => ({ kind: 'flock', key: `f${f.id}`, href: `/pulat/${f.id}`, data: f })),
    ];
  }, [debounced, query.data]);

  useEffect(() => setActive(0), [items]);

  const reset = useCallback(() => setQ(''), []);
  const go = useCallback(
    (item: SearchItem) => {
      navigate(item.href);
      setQ('');
      onNavigate();
    },
    [navigate, onNavigate],
  );

  /** Pending = the text changed and the answer for it has not arrived yet (old results may still be shown). */
  const pending = trimmed.length > 0 && (trimmed !== debounced || query.isFetching);
  const queueEnter = useCallback(() => {
    enterQueued.current = true;
  }, []);

  // Enter pressed too early opens the first result of the NEW search as soon as it arrives.
  useEffect(() => {
    if (pending || !enterQueued.current) return;
    enterQueued.current = false;
    if (items[0]) go(items[0]);
  }, [pending, items, go]);

  return { q, setQ, trimmed, debounced, query, items, active, setActive, go, reset, pending, queueEnter };
}

type Controller = ReturnType<typeof useSearchController>;

function onKeyNav(e: KeyboardEvent<HTMLInputElement>, c: Controller, close: () => void) {
  const n = c.items.length;
  if (e.key === 'ArrowDown' && n) {
    e.preventDefault();
    c.setActive((i) => (i + 1) % n);
  } else if (e.key === 'ArrowUp' && n) {
    e.preventDefault();
    c.setActive((i) => (i - 1 + n) % n);
  } else if (e.key === 'Enter') {
    if (c.pending) {
      e.preventDefault();
      c.queueEnter();
      return;
    }
    const item = c.items[c.active];
    if (item) {
      e.preventDefault();
      c.go(item);
    }
  } else if (e.key === 'Escape') {
    e.preventDefault();
    close();
  }
}

// ---------------------------------------------------------------- result rows

function ResultRow({ item, active, id, onSelect, onHover }: { item: SearchItem; active: boolean; id: string; onSelect: () => void; onHover: () => void }) {
  const base =
    'flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 transition-colors ' + (active ? 'bg-forest-50 ring-1 ring-forest-200' : 'hover:bg-muted/60');

  if (item.kind === 'cow') {
    const c = item.data;
    const archived = c.status !== 'ACTIVE';
    return (
      <div
        role="option"
        id={id}
        aria-selected={active}
        className={base}
        // mousedown would blur the input and close the list before the click arrives
        onMouseDown={(e) => e.preventDefault()}
        onClick={onSelect}
        onMouseMove={onHover}
      >
        <PhotoThumb
          src={c.photoId ? cowPhotoUrl(c.photoId, true) : null}
          alt=""
          Fallback={CowIcon}
          className={`size-10 rounded-xl ${archived ? 'opacity-60 grayscale' : ''}`}
        />
        <div className="min-w-0 flex-1">
          <p className={`truncate text-sm font-semibold ${archived ? 'text-muted-foreground' : 'text-forest-900'}`}>
            {c.name ? (
              <>
                {c.name} <span className="font-mono text-xs font-medium text-muted-foreground">· {c.earTag}</span>
              </>
            ) : (
              <span className="font-mono">{c.earTag}</span>
            )}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            {CATEGORY_LABELS[c.category]}
            {c.earTagIsTemporary && (
              <Badge variant="outline" className="rounded-full border-amber-300 bg-amber-50 px-2 py-0 text-[0.7rem] font-semibold text-amber-900">
                {t.noEarTag}
              </Badge>
            )}
          </p>
        </div>
        {archived && <StatusBadge status={c.status} />}
      </div>
    );
  }

  const f = item.data;
  const archived = f.status !== 'ACTIVE';
  return (
    <div
      role="option"
      id={id}
      aria-selected={active}
      className={base}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onSelect}
      onMouseMove={onHover}
    >
      <PhotoThumb
        src={f.photoId ? flockPhotoUrl(f.photoId, true) : null}
        alt=""
        Fallback={Bird}
        className={`size-10 rounded-xl ${archived ? 'opacity-60 grayscale' : ''}`}
      />
      <div className="min-w-0 flex-1">
        <p className={`truncate text-sm font-semibold ${archived ? 'text-muted-foreground' : 'text-forest-900'}`}>{f.name}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{f.currentCount > 0 ? t.hens(f.currentCount) : t.noHens}</p>
      </div>
      {archived && <FlockStatusBadge status={f.status} />}
    </div>
  );
}

/** Hint, loading, error, empty state and the grouped results. */
function ResultsBody({ c, listId }: { c: Controller; listId: string }) {
  const { query, items, debounced, trimmed, pending } = c;
  const cows = items.filter((i) => i.kind === 'cow');
  const flocks = items.filter((i) => i.kind === 'flock');

  if (!trimmed) {
    return <p className="px-4 py-5 text-sm text-muted-foreground">{t.hint}</p>;
  }
  if (query.isError && !pending) {
    return (
      <div className="flex flex-col items-center gap-3 px-4 py-6 text-center">
        <CircleAlert className="size-6 text-destructive" />
        <p className="text-sm font-medium text-destructive">{t.failed}</p>
        <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
          {t.retry}
        </Button>
      </div>
    );
  }
  if (!query.data && pending) {
    return (
      <p className="flex items-center gap-2.5 px-4 py-5 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> {t.searching}
      </p>
    );
  }
  if (query.data && debounced && items.length === 0 && !pending) {
    return (
      <div className="flex flex-col items-center gap-2 px-4 py-7 text-center">
        <SearchX className="size-7 text-muted-foreground" />
        <p className="text-sm font-semibold text-forest-900">{t.noResults}</p>
        <p className="text-sm text-muted-foreground">{t.noResultsFor(debounced)}</p>
      </div>
    );
  }

  const idx = (it: SearchItem) => items.indexOf(it);
  const group = (label: string, list: SearchItem[]) =>
    list.length > 0 && (
      <div role="group" aria-label={label} className="mb-1">
        <p className="px-3 pt-2 pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase" aria-hidden="true">
          {label}
        </p>
        {list.map((it) => (
          <ResultRow
            key={it.key}
            item={it}
            id={`${listId}-opt-${idx(it)}`}
            active={idx(it) === c.active}
            onSelect={() => c.go(it)}
            onHover={() => c.setActive(idx(it))}
          />
        ))}
      </div>
    );

  return (
    <div role="listbox" id={listId} aria-label={t.ariaLabel} className={pending ? 'opacity-70 transition-opacity' : 'transition-opacity'}>
      {group(t.cows, cows)}
      {group(t.flocks, flocks)}
    </div>
  );
}

// ---------------------------------------------------------------- desktop header search

/** Search box for the desktop header: results drop down under it, "/" focuses it from anywhere. */
export function HeaderSearch() {
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const c = useSearchController(() => {
    setFocused(false);
    inputRef.current?.blur();
  });
  const { pathname } = useLocation();

  // Close when the page changes
  useEffect(() => {
    setFocused(false);
  }, [pathname]);

  // "/" focuses the search unless the user is already typing somewhere
  useEffect(() => {
    function onKey(e: globalThis.KeyboardEvent) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
      if (!window.matchMedia('(min-width: 1024px)').matches) return;
      e.preventDefault();
      inputRef.current?.focus();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // Click outside closes the list
  useEffect(() => {
    function onDown(e: PointerEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setFocused(false);
    }
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, []);

  const open = focused;
  const showList = open && c.trimmed.length > 0 && c.items.length > 0;
  return (
    <div ref={wrapRef} className="relative w-full max-w-xl">
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label={t.ariaLabel}
        aria-expanded={open}
        aria-controls={showList ? listId : undefined}
        aria-activedescendant={showList ? `${listId}-opt-${c.active}` : undefined}
        aria-autocomplete="list"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        placeholder={t.placeholder}
        value={c.q}
        onChange={(e) => {
          c.setQ(e.target.value);
          setFocused(true);
        }}
        onFocus={() => setFocused(true)}
        onKeyDown={(e) => onKeyNav(e, c, () => (c.q ? c.reset() : (setFocused(false), inputRef.current?.blur())))}
        className="h-11 w-full rounded-2xl border border-input bg-card pr-14 pl-11 text-sm shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      />
      <span className="absolute top-1/2 right-3 flex -translate-y-1/2 items-center gap-2">
        {c.pending && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden="true" />}
        {c.q ? (
          <button
            type="button"
            aria-label={t.clear}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              c.reset();
              inputRef.current?.focus();
            }}
            className="grid size-7 place-items-center rounded-full text-muted-foreground hover:bg-muted"
          >
            <X className="size-4" />
          </button>
        ) : (
          <kbd aria-label={t.shortcutAria} className="hidden rounded-md border bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground xl:inline">
            {t.shortcutHint}
          </kbd>
        )}
      </span>

      {open && (
        <div className="absolute top-full left-0 z-40 mt-2 max-h-[70vh] w-full min-w-[28rem] overflow-y-auto rounded-3xl border bg-popover p-2 shadow-lift">
          <ResultsBody c={c} listId={listId} />
        </div>
      )}
      <span className="sr-only" role="status" aria-live="polite">
        {showList ? t.resultsCount(c.items.length) : ''}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------- phone search

/** Search icon for the phone top bar; opens a full-screen search sheet. */
export function MobileSearchButton() {
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const c = useSearchController(() => setOpen(false));
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) c.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const showList = c.trimmed.length > 0 && c.items.length > 0;
  return (
    <>
      <button
        type="button"
        aria-label={t.openSearch}
        onClick={() => setOpen(true)}
        className="grid size-11 place-items-center rounded-full text-forest-800 transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Search className="size-5.5" />
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="top"
          showCloseButton={false}
          className="h-dvh gap-0 rounded-none p-0 data-[side=top]:h-dvh"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            inputRef.current?.focus();
          }}
        >
          <SheetTitle className="sr-only">{t.mobileTitle}</SheetTitle>
          <SheetDescription className="sr-only">{t.hint}</SheetDescription>
          <div className="flex items-center gap-2 border-b px-3 py-2.5 pt-safe">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                ref={inputRef}
                type="search"
                role="combobox"
                aria-label={t.ariaLabel}
                aria-expanded
                aria-controls={showList ? listId : undefined}
                aria-activedescendant={showList ? `${listId}-opt-${c.active}` : undefined}
                aria-autocomplete="list"
                enterKeyHint="search"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                placeholder={t.placeholder}
                value={c.q}
                onChange={(e) => c.setQ(e.target.value)}
                onKeyDown={(e) => onKeyNav(e, c, () => (c.q ? c.reset() : setOpen(false)))}
                className="h-12 w-full rounded-2xl border border-input bg-card pr-11 pl-11 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
              />
              {c.pending ? (
                <Loader2 className="absolute top-1/2 right-3.5 size-4 -translate-y-1/2 animate-spin text-muted-foreground" aria-hidden="true" />
              ) : (
                c.q && (
                  <button
                    type="button"
                    aria-label={t.clear}
                    onClick={() => {
                      c.reset();
                      inputRef.current?.focus();
                    }}
                    className="absolute top-1/2 right-1.5 grid size-10 -translate-y-1/2 place-items-center rounded-full text-muted-foreground"
                  >
                    <X className="size-4" />
                  </button>
                )
              )}
            </div>
            <Button variant="ghost" onClick={() => setOpen(false)} aria-label={t.close}>
              {t.closeShort}
            </Button>
          </div>
          <div className="flex-1 overflow-y-auto p-2 pb-safe">
            <ResultsBody c={c} listId={listId} />
          </div>
          <span className="sr-only" role="status" aria-live="polite">
            {showList ? t.resultsCount(c.items.length) : ''}
          </span>
        </SheetContent>
      </Sheet>
    </>
  );
}

