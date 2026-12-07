import { useState, useRef, useEffect, useMemo } from "react";

const normalize = (t) =>
  String(t)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/**
 * Campo con autocompletado (sustituye a <select>).
 * options: string[] | {value,label}[]
 * allowCustom: permite texto libre (si no, hay que elegir de la lista)
 */
export default function Autocomplete({
  id,
  label,
  value,
  onChange,
  options = [],
  placeholder = "Escribe para buscar…",
  disabled = false,
  loading = false,
  error = "",
  allowCustom = false,
  emptyText = "Sin resultados",
  className = "",
  remoteSearch,
  minChars = 0,
}) {
  const searchRef = useRef(remoteSearch);
  searchRef.current = remoteSearch;
  const [remote, setRemote] = useState([]);
  const [searching, setSearching] = useState(false);
  const items = useMemo(
    () =>
      [...options, ...remote.filter((r) => !options.includes(r))].map((o) =>
        typeof o === "string" ? { value: o, label: o } : o,
      ),
    [options, remote],
  );
  const labelOf = (v) => items.find((i) => i.value === v)?.label ?? v ?? "";

  const [text, setText] = useState(labelOf(value));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrapRef = useRef(null);
  const listRef = useRef(null);

  // Sincroniza el texto cuando el valor cambia desde fuera
  useEffect(() => {
    setText(labelOf(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, items.length]);

  const filtered = useMemo(() => {
    const q = normalize(text.trim());
    const selectedLabel = normalize(labelOf(value));
    // Si el texto es justo el valor elegido, muestra todo el listado
    if (minChars && q.length < minChars) return [];
    if (!q || (!allowCustom && q === selectedLabel)) return items.slice(0, 300);
    const hits = items.filter((i) => normalize(i.label).includes(q));
    // primero los que empiezan por lo escrito
    hits.sort(
      (a, b) =>
        Number(!normalize(a.label).startsWith(q)) -
        Number(!normalize(b.label).startsWith(q)),
    );
    return hits.slice(0, 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, items, value]);

  // Búsqueda remota con debounce mientras se escribe
  useEffect(() => {
    if (!searchRef.current) return;
    const q = text.trim();
    if (q.length < 3 || !open) {
      setRemote([]);
      return;
    }
    const ctrl = new AbortController();
    setSearching(true);
    const t = setTimeout(async () => {
      try {
        setRemote(await searchRef.current(q, ctrl.signal));
      } catch {
        /* cancelado o sin red */
      } finally {
        if (!ctrl.signal.aborted) setSearching(false);
      }
    }, 450);
    return () => {
      clearTimeout(t);
      ctrl.abort();
      setSearching(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, open]);

  useEffect(() => setActive(0), [text, open]);

  useEffect(() => {
    const el = listRef.current?.children[active];
    el?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const commit = (item) => {
    onChange(item.value);
    setText(item.label);
    setOpen(false);
  };

  const handleBlur = () => {
    setOpen(false);
    if (allowCustom) return;
    const exact = items.find((i) => normalize(i.label) === normalize(text.trim()));
    if (exact) {
      if (exact.value !== value) onChange(exact.value);
      setText(exact.label);
    } else {
      // No es una opción válida: vuelve al valor elegido (o vacío)
      setText(labelOf(value));
    }
  };

  const handleKey = (e) => {
    if (disabled) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) setOpen(true);
      else setActive((a) => Math.min(a + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      if (open && filtered[active]) {
        e.preventDefault();
        commit(filtered[active]);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div
      className={`form-field autocomplete${error ? " has-error" : ""} ${className}`}
      ref={wrapRef}
    >
      {label && <label htmlFor={id}>{label}</label>}
      <div className="ac-control">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          autoComplete="off"
          value={text}
          disabled={disabled}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onBlur={handleBlur}
          onKeyDown={handleKey}
          onChange={(e) => {
            const v = e.target.value;
            setText(v);
            setOpen(true);
            if (allowCustom) onChange(v);
            else if (!v) onChange("");
          }}
        />
        <span className="ac-icon" aria-hidden="true">
          {loading || searching ? <i className="ac-spinner" /> : "▾"}
        </span>
        {open && !disabled && (
          <ul className="ac-list" ref={listRef} role="listbox">
            {filtered.length === 0 ? (
              <li className="ac-empty">
                {minChars && text.trim().length < minChars ? `Escribe al menos ${minChars} letras` : loading || searching ? "Buscando…" : allowCustom && text.trim() ? `Usar “${text.trim()}”` : emptyText}
              </li>
            ) : (
              filtered.map((item, i) => (
                <li
                  key={item.value}
                  role="option"
                  aria-selected={item.value === value}
                  className={`ac-item${i === active ? " active" : ""}${item.value === value ? " selected" : ""}`}
                  // onMouseDown evita que el input pierda el foco antes de elegir
                  onMouseDown={(e) => {
                    e.preventDefault();
                    commit(item);
                  }}
                  onMouseEnter={() => setActive(i)}
                >
                  {item.label}
                </li>
              ))
            )}
          </ul>
        )}
      </div>
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}
