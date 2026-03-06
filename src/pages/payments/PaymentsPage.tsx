import { useEffect, useState, useCallback } from 'react';
import { PageHeader, Card, StatCard } from '../../components/layout/Common';
import { RefreshCw, Search, CheckCircle2, Download, TrendingUp, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';
import { api, parseAmount, fmtNaira } from '../../lib/api';

const PAGE_SIZE = 25;

const statusColor = (s: string) => {
  const v = (s || '').toUpperCase();
  if (v === 'SUCCESS' || v === 'SUCCESSFUL') return 'bg-emerald-50 text-emerald-700 border-emerald-100';
  if (v === 'FAILED')  return 'bg-rose-50 text-rose-700 border-rose-100';
  return 'bg-amber-50 text-amber-700 border-amber-100';
};

const PaymentsPage = () => {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [total, setTotal]               = useState(0);
  const [loading, setLoading]           = useState(true);
  const [search, setSearch]             = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage]                 = useState(0);

  const load = useCallback((status?: string, pg = 0) => {
    setLoading(true);
    api.getTransactions({ status: status || undefined, limit: PAGE_SIZE, offset: pg * PAGE_SIZE })
      .then(d => { setTransactions(d.transactions || []); setTotal(d.total || 0); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = transactions.filter(t => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (t.transactionReference || t.id || '').toLowerCase().includes(q) ||
      `${t.user?.firstName || ''} ${t.user?.lastName || ''}`.toLowerCase().includes(q);
  });

  const settled      = transactions.filter(t => (t.status || '').toUpperCase() === 'SUCCESS').reduce((s, t) => s + parseAmount(t.amount), 0);
  const successRate  = total ? (transactions.filter(t => (t.status || '').toUpperCase() === 'SUCCESS').length / transactions.length * 100).toFixed(1) : '0';
  const reversals    = transactions.filter(t => (t.status || '').toUpperCase() === 'REVERSED').length;
  const totalPages   = Math.ceil(total / PAGE_SIZE);

  const changePage = (p: number) => {
    setPage(p);
    load(statusFilter || undefined, p);
  };

  const changeFilter = (s: string) => {
    setStatusFilter(s);
    setPage(0);
    load(s || undefined, 0);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <PageHeader
        title="Payments & Transfers"
        description="Settlement engine, real-time transaction auditing, and transaction history."
        actions={
          <button className="flex items-center gap-2 px-5 py-2.5 border border-slate-200 text-slate-600 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-white hover:shadow-sm transition-all bg-slate-50/50">
            <Download size={16} strokeWidth={3} /> Export
          </button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard label="Total Settled"  value={fmtNaira(settled)} icon={TrendingUp}  color="primary" />
        <StatCard label="Success Rate"   value={`${successRate}%`} icon={CheckCircle2} color="green"   />
        <StatCard label="Reversals"      value={String(reversals)} icon={RefreshCw}   color="amber"   />
      </div>

      <Card title="Transaction Monitor" description="All transactions from the application database.">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <div className="relative w-full max-w-sm">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="text" placeholder="Reference or customer name..." value={search} onChange={e => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 focus:bg-white transition-all" />
          </div>
          <div className="flex gap-2 flex-wrap">
            {['', 'SUCCESS', 'FAILED', 'PENDING'].map(s => (
              <button key={s} onClick={() => changeFilter(s)}
                className={cn('px-3 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest border transition-all',
                  statusFilter === s ? 'bg-primary-600 text-white border-primary-600' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                )}>
                {s || 'All'}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16"><Loader2 size={28} className="animate-spin text-primary-500" /></div>
        ) : (
          <>
            <div className="overflow-x-auto -mx-8">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-50/50 border-y border-slate-100 text-slate-400 font-black uppercase text-[10px] tracking-[0.15em]">
                  <tr>
                    <th className="px-8 py-4">Reference</th>
                    <th className="px-8 py-4">Customer</th>
                    <th className="px-8 py-4">Type</th>
                    <th className="px-8 py-4">Amount</th>
                    <th className="px-8 py-4">Date</th>
                    <th className="px-8 py-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filtered.map((t, i) => (
                    <tr key={i} className="hover:bg-slate-50/30 transition-colors">
                      <td className="px-8 py-5">
                        <p className="font-black text-slate-900 leading-none text-xs font-mono">{t.transactionReference || t.id?.slice(0, 12)}</p>
                      </td>
                      <td className="px-8 py-5 font-bold text-slate-700">
                        {t.user ? `${t.user.firstName} ${t.user.lastName}` : '—'}
                      </td>
                      <td className="px-8 py-5">
                        <span className="text-[10px] font-black uppercase text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                          {t.type || t.transactionType || '—'}
                        </span>
                      </td>
                      <td className="px-8 py-5 font-mono font-black text-slate-900 text-xs">{fmtNaira(t.amount)}</td>
                      <td className="px-8 py-5 text-xs text-slate-500 font-bold">
                        {new Date(t.createdAt).toLocaleString('en-NG', { dateStyle: 'short', timeStyle: 'short' })}
                      </td>
                      <td className="px-8 py-5 text-right">
                        <span className={cn('inline-flex px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border', statusColor(t.status))}>
                          {t.status || 'PENDING'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr><td colSpan={6} className="px-8 py-12 text-center text-slate-400 font-bold text-xs uppercase">No transactions found</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
              <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">
                Showing <span className="text-slate-900">{page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)}</span> of <span className="text-slate-900">{total}</span>
              </p>
              <div className="flex items-center gap-2">
                <button onClick={() => changePage(page - 1)} disabled={page === 0}
                  className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all">
                  <ChevronLeft size={16} />
                </button>
                <span className="text-xs font-black text-slate-600 px-2">Page {page + 1} / {totalPages || 1}</span>
                <button onClick={() => changePage(page + 1)} disabled={page >= totalPages - 1}
                  className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all">
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </Card>
    </div>
  );
};

export default PaymentsPage;
