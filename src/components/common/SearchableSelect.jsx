import { useEffect, useMemo, useRef, useState } from "react";
import { SkeletonLine } from "./Skeleton";

export default function SearchableSelect({
  id,
  value = "",
  options = [],
  allOptionLabel = "All",
  searchPlaceholder = "Search...",
  loading = false,
  disabled = false,
  disabledMessage = "Select parent filter first",
  emptyMessage = "No matching results",
  error = "",
  onRetry,
  onChange
}) {
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const selectedOption = useMemo(
    () => options.find((opt) => String(opt.value) === String(value)),
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [];
    if (!q || allOptionLabel.toLowerCase().includes(q)) {
      list.push({ value: "", label: allOptionLabel, isAll: true });
    }
    options.forEach((opt) => {
      if (!q) {
        list.push(opt);
        return;
      }
      const haystack = `${opt.label || ""} ${opt.value || ""} ${opt.keywords || ""}`.toLowerCase();
      if (haystack.includes(q)) {
        list.push(opt);
      }
    });
    return list;
  }, [options, query, allOptionLabel]);

  useEffect(() => {
    if (!open) return;
    setActiveIndex(0);
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    const onDocPointer = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onEsc = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocPointer);
    document.addEventListener("keydown", onEsc);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("mousedown", onDocPointer);
      document.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const handleSelect = (val) => {
    setOpen(false);
    onChange?.(val);
  };

  const handleInputKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => Math.min(filteredOptions.length - 1, prev + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(0, prev - 1));
    } else if (e.key === "Enter" && filteredOptions[activeIndex]) {
      e.preventDefault();
      handleSelect(filteredOptions[activeIndex].value);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const displayLabel = selectedOption ? selectedOption.label : allOptionLabel;

  return (
    <div
      ref={rootRef}
      className={`garud-ss ${open ? "is-open" : ""} ${disabled ? "is-disabled" : ""}`}
    >
      <button
        id={id}
        type="button"
        className="garud-ss-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled && !loading && !error}
        onClick={() => setOpen((prev) => !prev)}
        title={displayLabel}
      >
        <span className="garud-ss-value">
          {loading ? (
            <SkeletonLine width="78%" height="13px" />
          ) : (
            <span className={selectedOption ? "garud-ss-selected" : "garud-ss-placeholder"}>
              {displayLabel}
            </span>
          )}
        </span>

        <span className="garud-ss-icons">
          {!loading && value !== "" && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              className="garud-ss-clear"
              title="Clear selection"
              aria-label={`Clear ${allOptionLabel}`}
              onClick={(e) => {
                e.stopPropagation();
                handleSelect("");
              }}
            >
              <i className="fa-solid fa-xmark" />
            </span>
          )}
          <i className={`fa-solid fa-chevron-down garud-ss-caret ${open ? "rotated" : ""}`} />
        </span>
      </button>

      {open && (
        <div className="garud-ss-menu" role="listbox" aria-labelledby={id}>
          <div className="garud-ss-search">
            <i className="fa-solid fa-magnifying-glass" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              placeholder={searchPlaceholder}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleInputKeyDown}
            />
            {query && (
              <button
                type="button"
                className="garud-ss-search-clear"
                onClick={() => {
                  setQuery("");
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
              >
                <i className="fa-solid fa-xmark" />
              </button>
            )}
          </div>

          <div className="garud-ss-list">
            {loading ? (
              <div className="garud-ss-skeleton-list">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div key={idx} className="garud-ss-skeleton-row">
                    <SkeletonLine width={`${60 + ((idx * 11) % 32)}%`} height="12px" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="garud-ss-empty">
                <span>{error}</span>
                {onRetry && (
                  <button
                    type="button"
                    className="garud-ss-retry"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRetry();
                    }}
                  >
                    <i className="fa-solid fa-rotate-right" /> Retry
                  </button>
                )}
              </div>
            ) : disabled ? (
              <div className="garud-ss-empty">{disabledMessage}</div>
            ) : filteredOptions.length === 0 ? (
              <div className="garud-ss-empty">{emptyMessage}</div>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = String(opt.value) === String(value);
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={`${opt.value}-${opt.label}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`garud-ss-option ${isSelected ? "selected" : ""} ${
                      isActive ? "active" : ""
                    }`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleSelect(opt.value)}
                  >
                    <span className="garud-ss-option-label">{opt.label}</span>
                    {isSelected && <i className="fa-solid fa-check" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
