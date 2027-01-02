import { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr',
  'Mei', 'Jun', 'Jul', 'Agu',
  'Sep', 'Okt', 'Nov', 'Des',
];

interface Props {
  value: string; // YYYY-MM
  onChange: (value: string) => void;
}

export function MonthYearPicker({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const [yearStr, monthStr] = value.split('-');
  const selectedYear = Number(yearStr) || new Date().getFullYear();
  const selectedMonth = Number(monthStr) || new Date().getMonth() + 1;

  const [viewYear, setViewYear] = useState(selectedYear);

  useEffect(() => {
    setViewYear(selectedYear);
  }, [selectedYear, open]);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  function selectMonth(monthIndex: number) {
    const mm = String(monthIndex + 1).padStart(2, '0');
    onChange(`${viewYear}-${mm}`);
    setOpen(false);
  }

  function shiftMonth(delta: number) {
    const date = new Date(selectedYear, selectedMonth - 1 + delta, 1);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    onChange(`${y}-${m}`);
  }

  const displayLabel = `${MONTHS[selectedMonth - 1] ?? 'Jan'} ${selectedYear}`;

  return (
    <div ref={containerRef} className="relative flex items-center gap-1">
      <button
        type="button"
        onClick={() => shiftMonth(-1)}
        className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-border-default bg-bg-elevated text-text-secondary transition hover:border-border-strong hover:text-text-primary"
        aria-label="Bulan sebelumnya"
      >
        <ChevronLeft size={14} />
      </button>

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="telemetry-value flex h-8 items-center gap-2 rounded-[6px] border border-border-default bg-bg-elevated px-3 text-xs text-text-primary transition hover:border-accent-blue/60 focus:border-accent-blue/60 focus:outline-none"
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <Calendar size={13} className="text-text-muted" />
        <span>{displayLabel}</span>
      </button>

      <button
        type="button"
        onClick={() => shiftMonth(1)}
        className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-border-default bg-bg-elevated text-text-secondary transition hover:border-border-strong hover:text-text-primary"
        aria-label="Bulan berikutnya"
      >
        <ChevronRight size={14} />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Pilih bulan dan tahun"
          className="absolute top-10 right-0 z-30 w-60 rounded-[10px] border border-border-default bg-bg-elevated p-3 shadow-xl shadow-black/40"
        >
          <div className="mb-3 flex items-center justify-between border-b border-border-subtle pb-2">
            <button
              type="button"
              onClick={() => setViewYear((y) => y - 1)}
              className="flex h-7 w-7 items-center justify-center rounded-[6px] text-text-secondary hover:bg-bg-interactive hover:text-text-primary"
              aria-label="Tahun sebelumnya"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="telemetry-value text-sm font-medium text-text-primary">
              {viewYear}
            </span>
            <button
              type="button"
              onClick={() => setViewYear((y) => y + 1)}
              className="flex h-7 w-7 items-center justify-center rounded-[6px] text-text-secondary hover:bg-bg-interactive hover:text-text-primary"
              aria-label="Tahun berikutnya"
            >
              <ChevronRight size={14} />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {MONTHS.map((label, idx) => {
              const isSelected = viewYear === selectedYear && idx + 1 === selectedMonth;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => selectMonth(idx)}
                  className={`rounded-[6px] py-1.5 text-xs font-medium transition ${
                    isSelected
                      ? 'border border-accent-blue/50 bg-accent-blue/15 text-accent-blue'
                      : 'border border-transparent text-text-secondary hover:bg-bg-interactive hover:text-text-primary'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
