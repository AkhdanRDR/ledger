import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Plus, Trash2 } from 'lucide-react';
import { db, type Category, type TransactionType } from '../db/ledgerDb';

const CATEGORY_COLORS = [
  '#58A6FF',
  '#5CB88A',
  '#D9534F',
  '#E0A458',
  '#79B8FF',
  '#A8A59D',
  '#E56B67',
];

interface Props {
  type: TransactionType;
  categories: Category[];
  value: number;
  onChange: (categoryId: number) => void;
}

export function CategoryCombobox({ type, categories, value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedCategory = categories.find((c) => c.id === value);

  useEffect(() => {
    if (!open) {
      setQuery(selectedCategory?.name ?? '');
    }
  }, [selectedCategory?.name, open]);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const trimmed = query.trim();
  const matches = trimmed
    ? categories.filter((c) => c.name.toLowerCase().includes(trimmed.toLowerCase()))
    : categories;

  const exactMatch = trimmed
    ? categories.find((c) => c.name.toLowerCase() === trimmed.toLowerCase())
    : undefined;

  async function createCategory(name: string) {
    const color = CATEGORY_COLORS[categories.length % CATEGORY_COLORS.length];
    const id = await db.categories.add({ name, type, color });
    onChange(id);
    setQuery(name);
    setOpen(false);
  }

  async function handleDelete(e: React.MouseEvent, category: Category) {
    e.stopPropagation();
    if (category.id === undefined) return;
    await db.categories.delete(category.id);
    if (category.id === value) {
      const next = categories.find((c) => c.id !== category.id);
      onChange(next?.id ?? 0);
      setQuery(next?.name ?? '');
    }
  }

  async function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      inputRef.current?.blur();
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (!trimmed) {
        setOpen(false);
        return;
      }
      if (exactMatch && exactMatch.id !== undefined) {
        onChange(exactMatch.id);
        setQuery(exactMatch.name);
        setOpen(false);
      } else {
        await createCategory(trimmed);
      }
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => {
            setOpen(true);
            setQuery('');
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={selectedCategory?.name ?? 'Pilih / ketik baru...'}
          className="w-full rounded-[6px] border border-border-default bg-bg-canvas py-2 pr-7 pl-2.5 text-xs text-text-primary outline-none focus:border-accent-blue/60"
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => {
            if (open) {
              setOpen(false);
            } else {
              inputRef.current?.focus();
            }
          }}
          className="absolute right-1.5 flex h-5 w-5 items-center justify-center rounded text-text-muted hover:text-text-primary"
          aria-label="Toggle daftar kategori"
        >
          <ChevronDown size={13} />
        </button>
      </div>

      {open && (
        <div className="absolute right-0 left-0 z-40 mt-1 max-h-48 overflow-y-auto rounded-[8px] border border-border-default bg-bg-elevated p-1 shadow-xl shadow-black/40">
          {matches.map((cat) => {
            const isSelected = cat.id === value;
            return (
              <div
                key={cat.id}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if (cat.id !== undefined) {
                    onChange(cat.id);
                    setQuery(cat.name);
                    setOpen(false);
                  }
                }}
                className={`group flex cursor-pointer items-center justify-between gap-2 rounded-[6px] px-2 py-1.5 text-xs transition ${
                  isSelected
                    ? 'bg-accent-blue/12 text-accent-blue'
                    : 'text-text-secondary hover:bg-bg-interactive hover:text-text-primary'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="truncate">{cat.name}</span>
                  {isSelected && <Check size={12} className="shrink-0 text-accent-blue" />}
                </div>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={(e) => handleDelete(e, cat)}
                  className="rounded p-1 text-text-muted opacity-0 transition group-hover:opacity-100 hover:bg-accent-red/15 hover:text-accent-red focus:opacity-100"
                  title={`Hapus kategori ${cat.name}`}
                  aria-label={`Hapus kategori ${cat.name}`}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            );
          })}

          {trimmed && !exactMatch && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => createCategory(trimmed)}
              className="mt-0.5 flex w-full items-center gap-1.5 rounded-[6px] border-t border-border-subtle px-2 py-1.5 text-left text-xs text-accent-blue hover:bg-accent-blue/12"
            >
              <Plus size={12} />
              <span className="truncate">Tambah "{trimmed}"</span>
            </button>
          )}

          {matches.length === 0 && !trimmed && (
            <p className="px-2 py-2 text-center text-[11px] text-text-muted">
              Ketik nama kategori lalu tekan Enter
            </p>
          )}
        </div>
      )}
    </div>
  );
}
