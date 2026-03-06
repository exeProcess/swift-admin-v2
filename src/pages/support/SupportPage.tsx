import { useState, useEffect } from 'react';
import { PageHeader, Card, StatCard } from '../../components/layout/Common';
import { MessageSquare, Search, CheckCircle2, Activity, Smartphone, Clock, Loader2, Unlock, XCircle, Users, Download, RefreshCw } from 'lucide-react';
import { cn } from '../../lib/utils';
import { api } from '../../lib/api';

const SupportPage = () => {
  const [stats, setStats]     = useState<any>(null);
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');
  const [acting, setActing]   = useState('');
  const [unlockingAll, setUnlockingAll] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([api.getSupportStats(), api.getSupportTickets()])
      .then(([s, t]) => { setStats(s); setTickets(t.tickets || []); })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleUnlock = async (id: string) => {
    setActing(id);
    try {
      await api.unlockPin(id);
      setTickets(ts => ts.map(t => t.id === id && t.subject === 'Login PIN Locked' ? { ...t, status: 'Resolved' } : t));
    } catch (e: any) { alert(e.message); }
    setActing('');
  };

  const handleReactivate = async (id: string) => {
    setActing(id);
    try {
      await api.suspendCustomer(id, false);
      setTickets(ts => ts.map(t => t.id === id ? { ...t, status: 'Resolved' } : t));
    } catch (e: any) { alert(e.message); }
    setActing('');
  };

  const handleUnlockAll = async () => {
    const locked = tickets.filter(t => t.subject === 'Login PIN Locked' && t.status !== 'Resolved');
    if (locked.length === 0) { alert('No locked accounts to unlock.'); return; }
    if (!window.confirm(`Unlock ${locked.length} locked account(s)?`)) return;
    setUnlockingAll(true);
    let success = 0;
    for (const t of locked) {
      try { await api.unlockPin(t.id); success++; } catch {}
    }
    setTickets(ts => ts.map(t =>
      locked.find(l => l.id === t.id) ? { ...t, status: 'Resolved' } : t
    ));
    setUnlockingAll(false);
    alert(`Unlocked ${success} of ${locked.length} accounts.`);
  };

  const handleExport = () => {
    const headers = ['Customer', 'Email', 'Phone', 'Subject', 'Priority', 'Status', 'Updated'];
    const rows = filtered.map(t => [
      t.customer, t.email, t.phone, t.subject, t.priority, t.status,
      new Date(t.time || Date.now()).toLocaleDateString('en-NG'),
    ]);
    const csv = [headers, ...rows].map(r => r.map((v: any) => `"${v || ''}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = `support-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click(); URL.revokeObjectURL(url);
  };

  const filtered = tickets.filter(t => {
    if (!search) return true;
    const q = search.toLowerCase();
    return t.customer?.toLowerCase().includes(q) || t.email?.toLowerCase().includes(q) || t.subject?.toLowerCase().includes(q);
  });

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 size={32} className="animate-spin text-primary-500" /></div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <PageHeader title="Support Tools" description="Customer account issues, locked accounts, and suspension management."
        actions={
          <button onClick={load} className="flex items-center gap-2 px-4 py-2.5 border border-slate-200 text-slate-600 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-white hover:shadow-sm transition-all bg-slate-50/50">
            <RefreshCw size={14} strokeWidth={3} /> Refresh
          </button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard label="Active Customers"  value={String(stats?.activeUsers || 0)}    icon={Smartphone}    color="primary" />
        <StatCard label="Locked Accounts"   value={String(stats?.lockedUsers || 0)}    icon={MessageSquare} color="amber"   />
        <StatCard label="Suspended"         value={String(stats?.suspendedUsers || 0)} icon={XCircle}       color="rose"    />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2" title="Support Queue" description="Accounts requiring admin attention.">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div className="relative w-full max-w-sm">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="text" placeholder="Search customer, email..." value={search} onChange={e => setSearch(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 focus:bg-white transition-all" />
            </div>
            <button onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2.5 border border-slate-200 text-slate-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-50 transition-all shrink-0">
              <Download size={14} /> Export CSV
            </button>
          </div>

          <div className="overflow-x-auto -mx-8">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50/50 border-y border-slate-100 text-slate-400 font-black uppercase text-[10px] tracking-[0.15em]">
                <tr>
                  <th className="px-8 py-4">Customer</th>
                  <th className="px-8 py-4">Issue</th>
                  <th className="px-8 py-4">Priority</th>
                  <th className="px-8 py-4">Status</th>
                  <th className="px-8 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((ticket, i) => (
                  <tr key={i} className="hover:bg-slate-50/30 transition-colors">
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-black text-xs border border-slate-200">
                          {ticket.customer?.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
                        </div>
                        <div>
                          <p className="font-black text-slate-900 leading-none">{ticket.customer}</p>
                          <p className="text-[10px] text-slate-400 font-bold mt-1">{ticket.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <p className="font-bold text-slate-900 text-sm">{ticket.subject}</p>
                      <p className="text-[10px] text-slate-400 mt-1">{ticket.phone}</p>
                    </td>
                    <td className="px-8 py-5">
                      <span className={cn("inline-flex px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border",
                        ticket.priority === 'High'   ? "bg-rose-50 text-rose-700 border-rose-100" :
                        ticket.priority === 'Medium' ? "bg-amber-50 text-amber-700 border-amber-100" :
                        "bg-slate-100 text-slate-600 border-slate-200"
                      )}>{ticket.priority}</span>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-2">
                        {ticket.status === 'Open'      && <Clock size={14} className="text-rose-500" strokeWidth={3} />}
                        {ticket.status === 'In-Review' && <Activity size={14} className="text-amber-500 animate-pulse" strokeWidth={3} />}
                        {ticket.status === 'Resolved'  && <CheckCircle2 size={14} className="text-emerald-500" strokeWidth={3} />}
                        <span className="text-xs font-black uppercase text-slate-600">{ticket.status}</span>
                      </div>
                    </td>
                    <td className="px-8 py-5 text-right">
                      {ticket.status !== 'Resolved' && (
                        <div className="flex items-center justify-end gap-2">
                          {ticket.subject === 'Login PIN Locked' && (
                            <button onClick={() => handleUnlock(ticket.id)} disabled={acting === ticket.id}
                              className="flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-lg hover:bg-emerald-100 transition-all">
                              {acting === ticket.id ? <Loader2 size={12} className="animate-spin" /> : <><Unlock size={12} /> Unlock PIN</>}
                            </button>
                          )}
                          {ticket.subject === 'Account Suspended' && (
                            <button onClick={() => handleReactivate(ticket.id)} disabled={acting === ticket.id}
                              className="flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-black uppercase bg-primary-50 text-primary-700 border border-primary-100 rounded-lg hover:bg-primary-100 transition-all">
                              {acting === ticket.id ? <Loader2 size={12} className="animate-spin" /> : <><CheckCircle2 size={12} /> Reactivate</>}
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={5} className="px-8 py-16 text-center">
                    <CheckCircle2 size={40} className="text-emerald-200 mx-auto mb-3" />
                    <p className="text-slate-400 font-black uppercase text-xs tracking-widest">No open support cases</p>
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 text-[10px] text-slate-400 font-black uppercase">{filtered.length} cases</div>
        </Card>

        <div className="space-y-6">
          <Card title="Quick Actions" description="Common support operations.">
            <div className="space-y-3">
              <button onClick={handleUnlockAll} disabled={unlockingAll}
                className="w-full p-4 rounded-2xl border cursor-pointer transition-all hover:scale-[1.01] active:scale-95 bg-emerald-50 border-emerald-100 text-left disabled:opacity-60">
                <p className="text-sm font-black text-emerald-800 flex items-center gap-2">
                  {unlockingAll ? <Loader2 size={14} className="animate-spin" /> : <Unlock size={14} />}
                  Unlock All PIN Lockouts
                </p>
                <p className="text-[10px] font-bold text-slate-400 mt-1">Clear all locked accounts at once</p>
              </button>
              <button onClick={handleExport}
                className="w-full p-4 rounded-2xl border cursor-pointer transition-all hover:scale-[1.01] active:scale-95 bg-primary-50 border-primary-100 text-left">
                <p className="text-sm font-black text-primary-800 flex items-center gap-2">
                  <Download size={14} /> Export Support Log
                </p>
                <p className="text-[10px] font-bold text-slate-400 mt-1">Download current queue as CSV</p>
              </button>
            </div>
          </Card>

          <div className="bg-slate-900 p-8 rounded-2xl text-white shadow-xl relative overflow-hidden">
            <div className="absolute -right-4 -bottom-4 opacity-5"><Users size={140} /></div>
            <div className="relative z-10">
              <span className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400">Platform Status</span>
              <div className="mt-4 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-300">Active Users</span>
                  <span className="text-sm font-black text-white">{stats?.activeUsers?.toLocaleString() || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-300">Locked</span>
                  <span className="text-sm font-black text-amber-400">{stats?.lockedUsers || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-300">Suspended</span>
                  <span className="text-sm font-black text-rose-400">{stats?.suspendedUsers || 0}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SupportPage;
