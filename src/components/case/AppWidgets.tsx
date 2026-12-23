import type { ReactNode } from 'react';
import { FileText, Grid2x2, MonitorPlay, ReceiptText, ShoppingCart, TriangleAlert } from 'lucide-react';

// Parts of the FinTrack interface redrawn in HTML from its screenshots (same design, same
// figures), because the captures are too small to be shown large. Decorative: the text next
// to them says what they show, so they are hidden from assistive technology.

const CARD = 'rounded-2xl bg-white text-[#111827] shadow-[0_24px_50px_rgb(0_0_0/0.45)]';

function CategoryRow({ icon, name, spent, limit, bar, className = '' }: { icon: ReactNode; name: string; spent: number; limit: number; bar: string; className?: string }) {
  const over = spent > limit;
  return (
    <div className={`${CARD} p-4 ${className}`}>
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f3f4f6]">{icon}</span>
        <div className="leading-tight">
          <p className="font-semibold">{name}</p>
          <p className="mt-0.5 text-sm tabular-nums text-[#6b7280]">
            $ {spent} / {limit}
          </p>
        </div>
        {over && (
          <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-[#ef4444] px-2.5 py-1 text-xs font-medium text-white">
            <TriangleAlert className="h-3 w-3" /> Over
          </span>
        )}
      </div>
      <div className="mt-3.5 h-1.5 overflow-hidden rounded-full bg-[#f3f4f6]">
        <div className={`h-full rounded-full ${bar}`} style={{ width: `${Math.min(100, (spent / limit) * 100)}%` }} />
      </div>
    </div>
  );
}

/** Monthly budget with two category limits, one of them exceeded. */
export function BudgetWidget() {
  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-[25rem] select-none">
      <div className="rounded-3xl bg-gradient-to-br from-[#2563eb] to-[#3b82f6] p-6 pb-24 text-white shadow-[0_24px_50px_rgb(0_0_0/0.45)]">
        <div className="flex items-start justify-between">
          <p className="text-white/85">Total Budget</p>
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/20 font-semibold">84%</span>
        </div>
        <p className="mt-1 text-4xl font-semibold tabular-nums">$2 500</p>
        <div className="mt-6 grid grid-cols-2">
          {[
            ['Spent', '$2 100'],
            ['Remaining', '$400'],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-sm text-white/80">{label}</p>
              <p className="text-xl font-semibold tabular-nums">{value}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="-mt-16 space-y-3">
        <CategoryRow className="sm:-ml-8 sm:mr-8" icon={<ShoppingCart className="h-5 w-5 text-[#ef4444]" />} name="Shopping" spent={1200} limit={1000} bar="bg-[#ef4444]" />
        <CategoryRow className="sm:-mr-8 sm:ml-8" icon={<ReceiptText className="h-5 w-5 text-[#9333ea]" />} name="Bills" spent={400} limit={1000} bar="bg-[#9333ea]" />
      </div>
    </div>
  );
}

const SPENDING = [
  { name: 'Shopping', spent: 1200, limit: 1000, Icon: ShoppingCart, color: '#ef4444' },
  { name: 'Subscription', spent: 500, limit: 500, Icon: MonitorPlay, color: '#6d28d9' },
  { name: 'Bills', spent: 400, limit: 1000, Icon: ReceiptText, color: '#9333ea' },
];

/** Spending by category against its limit. */
export function SpendingWidget() {
  return (
    <div aria-hidden="true" className={`${CARD} select-none p-5`}>
      <p className="font-semibold">Spending by Category</p>
      <ul className="mt-5 space-y-5">
        {SPENDING.map(({ name, spent, limit, Icon, color }) => (
          <li key={name}>
            <div className="flex items-center gap-2.5 text-sm">
              <Icon className="h-4 w-4" style={{ color }} />
              <span className="font-medium">{name}</span>
              <span className="ml-auto tabular-nums text-[#6b7280]">
                $ {spent} / {limit}
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#f3f4f6]">
              <div className="h-full rounded-full" style={{ width: `${Math.min(100, (spent / limit) * 100)}%`, background: color }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Report totals and the choice of file format. */
export function ExportWidget() {
  return (
    <div aria-hidden="true" className="grid select-none gap-3 sm:grid-cols-[1.35fr_1fr] sm:gap-4">
      <div className={`${CARD} p-5 text-sm`}>
        <p className="text-base font-semibold">Report Preview</p>
        <dl className="mt-4 space-y-3">
          {[
            ['Period', 'June 2025', ''],
            ['Total Income', '$22 100', 'text-[#16a34a]'],
            ['Total Expenses', '$2 100', 'text-[#dc2626]'],
            ['Net Balance', '+$20 000', 'text-[#16a34a]'],
          ].map(([label, value, tone]) => (
            <div key={label} className="flex justify-between gap-3">
              <dt className="text-[#6b7280]">{label}</dt>
              <dd className={`font-semibold tabular-nums ${tone}`}>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-1 sm:gap-4">
        <div className={`${CARD} flex items-center gap-3 p-4 ring-2 ring-[#2563eb]`}>
          <FileText className="h-7 w-7 text-[#ef4444]" />
          <span className="font-semibold">PDF</span>
        </div>
        <div className={`${CARD} flex items-center gap-3 p-4`}>
          <Grid2x2 className="h-7 w-7 text-[#10b981]" />
          <span className="font-semibold">CSV</span>
        </div>
      </div>
    </div>
  );
}
