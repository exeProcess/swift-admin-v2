import { useState, useEffect } from 'react';
import { PageHeader, Card, StatCard } from '../../components/layout/Common';
import { ShieldAlert, AlertTriangle, Search, CheckCircle2, XCircle, Activity, ShieldCheck, Clock, Loader2, Unlock } from 'lucide-react';
import { cn } from '../../lib/utils';
import { api } from '../../lib/api';

const FraudPage = () => {
  const [stats, setStats]     = useState<any>(null);
  const [alerts, setAlerts]   = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');
  const [acting, setActing]   = useState('');

  useEffect(() => {
    Promise.all([api.getFraudStats(), api.getFraudAlerts()])
      .then(([s, a]) => { setStats(s); setAlerts(a.alerts || []); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleUnlock = async (userId: string) => {
    setActing(userId);
    try {
      await api.unlockPin(userId);
      setAlerts(as => as.filter(a => a.id !== userId || a.type !== 'Multiple PIN Failures'));
      setStats((s: any) => s ? { ...s, lockedUsers: Math.max(0, (s.lockedUsers || 1) - 1) } : s);
    } catch (e: any) { alert(e.message); }
    setActing('');
  };

  const handleSuspend = async (userId: string, suspend: boolean) => {
    setActing(userId);
    try {
      await api.suspendCustomer(userId, suspend);
      setAlerts(as => as.map(a => a.id === userId ? { ...a, status: suspend ? 'Blocked' : 'Cleared' } : a));
    } catch (e: any) { alert(e.message); }
    setActing('');
  };

  const filtered = alerts.filter(a => {
    if (!search) return true;
    const q = search.toLowerCase();
    return a.user?.toLowerCase().includes(q) || a.email?.toLowerCase().includes(q) || a.type?.toLowerCase().includes(q);
  });

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 size={32} className="animate-spin text-primary-500" /></div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <PageHeader
        title="Fraud, Risk & Compliance"
        description="Real-time behavioral monitoring, locked accounts, and risk management."
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard label="Locked Accounts"   value={String(stats?.lockedUsers || 0)}    icon={AlertTriangle} color="amber" />
        <StatCard label="Suspended Users"   value={String(stats?.suspendedUsers || 0)} icon={ShieldAlert}   color="rose"  />
        <StatCard label="Clean Score"       value={`${stats?.cleanScore || 100}%`}     icon={ShieldCheck}   color="green" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2" title="Active Threat Intelligence" description="Locked accounts and suspicious activity in the last 24 hours.">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
            <div className="relative w-full max-w-sm">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="text" placeholder="Search user, email, or alert type..." value={search} onChange={e => setSearch(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 focus:bg-white transition-all" />
            </div>
          </div>

          <div className="overflow-x-auto -mx-8">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50/50 border-y border-slate-100 text-slate-400 font-black uppercase text-[10px] tracking-[0.15em]">
                <tr>
                  <th className="px-8 py-4">Alert Type</th>
                  <th className="px-8 py-4">User</th>
                  <th className="px-8 py-4">Risk</th>
                  <th className="px-8 py-4">Status</th>
                  <th className="px-8 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((alert, i) => (
                  <tr key={i} className="hover:bg-slate-50/30 transition-colors">
                    <td className="px-8 py-5">
                      <p className="font-black text-slate-900 text-sm leading-none">{alert.type}</p>
                      <p className="text-[10px] text-slate-400 font-bold mt-1">{alert.detail}</p>
                    </td>
                    <td className="px-8 py-5">
                      <p className="font-bold text-slate-900 text-sm">{alert.user}</p>
                      <p className="text-[10px] text-slate-400">{alert.email}</p>
                    </td>
                    <td className="px-8 py-5">
                      <span className={cn("inline-flex px-2.5 py-1 rounded text-[9px] font-black uppercase tracking-widest border",
                        alert.risk === 'High'   ? "bg-rose-50 text-rose-700 border-rose-100" :
                        alert.risk === 'Medium' ? "bg-amber-50 text-amber-700 border-amber-100" :
                        "bg-primary-50 text-primary-700 border-primary-100"
                      )}>{alert.risk} Risk</span>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-2">
                        {alert.status === 'Locked'   && <Clock size={14} className="text-amber-500" strokeWidth={3} />}
                        {alert.status === 'Pending'  && <Activity size={14} className="text-primary-500 animate-pulse" strokeWidth={3} />}
                        {alert.status === 'Blocked'  && <XCircle size={14} className="text-rose-500" strokeWidth={3} />}
                        {alert.status === 'Cleared'  && <CheckCircle2 size={14} className="text-emerald-500" strokeWidth={3} />}
                        <span className="text-xs font-black uppercase text-slate-600">{alert.status}</span>
                      </div>
                    </td>
                    <td className="px-8 py-5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {alert.type === 'Multiple PIN Failures' && (
                          <button onClick={() => handleUnlock(alert.id)} disabled={acting === alert.id}
                            title="Unlock PIN" className="flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-lg hover:bg-emerald-100 transition-all">
                            {acting === alert.id ? <Loader2 size={12} className="animate-spin" /> : <><Unlock size={12} /> Unlock</>}
                          </button>
                        )}
                        {alert.status !== 'Blocked' && alert.type !== 'Multiple PIN Failures' && (
                          <button onClick={() => handleSuspend(alert.id, true)} disabled={acting === alert.id}
                            title="Suspend User" className="flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-black uppercase bg-rose-50 text-rose-700 border border-rose-100 rounded-lg hover:bg-rose-100 transition-all">
                            {acting === alert.id ? <Loader2 size={12} className="animate-spin" /> : <><ShieldAlert size={12} /> Block</>}
                          </button>
                        )}
                        {alert.status === 'Blocked' && (
                          <button onClick={() => handleSuspend(alert.id, false)} disabled={acting === alert.id}
                            title="Reinstate User" className="flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-black uppercase bg-slate-50 text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-100 transition-all">
                            {acting === alert.id ? <Loader2 size={12} className="animate-spin" /> : <><ShieldCheck size={12} /> Reinstate</>}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={5} className="px-8 py-16 text-center">
                    <ShieldCheck size={40} className="text-emerald-200 mx-auto mb-3" />
                    <p className="text-slate-400 font-black uppercase text-xs tracking-widest">No active threats detected</p>
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 text-[10px] text-slate-400 font-black uppercase">{filtered.length} alerts</div>
        </Card>

        <div className="space-y-8">
          <Card title="Risk Summary" description="Current security posture.">
            <div className="space-y-4">
              {[
                { label: 'Locked Accounts',  value: stats?.lockedUsers || 0,    color: 'amber' },
                { label: 'Suspended Users',  value: stats?.suspendedUsers || 0, color: 'rose'  },
                { label: 'Total Alerts',     value: alerts.length,               color: 'primary' },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <p className="text-sm font-black text-slate-700">{item.label}</p>
                  <span className={cn("text-lg font-black font-mono",
                    item.color === 'amber' ? "text-amber-600" : item.color === 'rose' ? "text-rose-600" : "text-primary-600"
                  )}>{item.value}</span>
                </div>
              ))}
            </div>
          </Card>

          <div className="bg-slate-900 p-8 rounded-2xl text-white shadow-xl relative overflow-hidden">
            <div className="absolute -right-4 -bottom-4 opacity-5 rotate-12"><ShieldAlert size={140} /></div>
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">System Status</span>
              </div>
              <h4 className="text-lg font-black mb-2">Monitoring Active</h4>
              <p className="text-xs text-slate-400 font-medium leading-relaxed mb-6">
                All login attempts, device verifications and suspicious patterns are being tracked in real-time.
              </p>
              <div className="text-[10px] font-black uppercase tracking-widest text-emerald-400">● All systems nominal</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FraudPage;
