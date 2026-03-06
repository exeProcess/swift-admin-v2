import { useState, useEffect } from 'react';
import { PageHeader, Card, StatCard } from '../../components/layout/Common';
import { Smartphone, Activity, Users, CheckCircle2, Clock, Loader2, ShieldCheck } from 'lucide-react';
import { cn } from '../../lib/utils';
import { api } from '../../lib/api';

const MobilePage = () => {
  const [stats, setStats]     = useState<any>(null);
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.getStats(), api.getCustomers()])
      .then(([s, c]) => { setStats(s); setCustomers(c.customers || []); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Derive mobile stats from real data
  const activeUsers    = customers.filter(c => c.isActive).length;
  const verifiedUsers  = customers.filter(c => c.wallet?.accessLevel === '3').length;
  const lockedUsers    = customers.filter(c => c.loginPinLockedUntil && new Date(c.loginPinLockedUntil) > new Date()).length;
  const recentSignups  = customers.filter(c => new Date(c.createdAt) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)).length;

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 size={32} className="animate-spin text-primary-500" /></div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <PageHeader title="Mobile App Governance" description="User activity, registration trends, and account health monitoring." />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard label="Total Users"     value={String(customers.length)}  icon={Users}        color="primary" />
        <StatCard label="Active Users"    value={String(activeUsers)}        icon={Activity}     color="green"   />
        <StatCard label="New This Week"   value={String(recentSignups)}      icon={Smartphone}   color="amber"   />
        <StatCard label="Fully Verified"  value={String(verifiedUsers)}      icon={ShieldCheck}  color="primary" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2" title="User Registration Timeline" description="Recent signups and account activation status.">
          <div className="overflow-x-auto -mx-8">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50/50 border-y border-slate-100 text-slate-400 font-black uppercase text-[10px] tracking-[0.15em]">
                <tr>
                  <th className="px-8 py-4">Customer</th>
                  <th className="px-8 py-4">KYC Tier</th>
                  <th className="px-8 py-4">Status</th>
                  <th className="px-8 py-4">Account</th>
                  <th className="px-8 py-4">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {customers.slice(0, 20).map((c, i) => (
                  <tr key={i} className="hover:bg-slate-50/30 transition-colors">
                    <td className="px-8 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-black text-[10px] border border-slate-200">
                          {`${c.firstName?.[0] || ''}${c.lastName?.[0] || ''}`}
                        </div>
                        <div>
                          <p className="font-black text-slate-900 text-sm leading-none">{c.firstName} {c.lastName}</p>
                          <p className="text-[10px] text-slate-400 mt-1">{c.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-4">
                      <span className="px-2 py-0.5 bg-primary-50 text-primary-700 border border-primary-100 rounded text-[10px] font-black uppercase">
                        Tier {c.wallet?.accessLevel || 1}
                      </span>
                    </td>
                    <td className="px-8 py-4">
                      <span className={cn("inline-flex px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border",
                        c.isActive ? "bg-emerald-50 text-emerald-700 border-emerald-100" : "bg-rose-50 text-rose-700 border-rose-100"
                      )}>{c.isActive ? 'Active' : 'Suspended'}</span>
                    </td>
                    <td className="px-8 py-4 font-mono text-xs font-bold text-slate-600">
                      {c.wallet?.accountNumber || '—'}
                    </td>
                    <td className="px-8 py-4">
                      <div className="flex items-center gap-2 text-slate-400 text-xs font-bold">
                        <Clock size={12} strokeWidth={2.5} />
                        {new Date(c.createdAt).toLocaleDateString('en-NG')}
                      </div>
                    </td>
                  </tr>
                ))}
                {customers.length === 0 && (
                  <tr><td colSpan={5} className="px-8 py-12 text-center text-slate-400 font-bold text-xs uppercase">No customers yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 text-[10px] text-slate-400 font-black uppercase">
            Showing {Math.min(customers.length, 20)} of {customers.length} users
          </div>
        </Card>

        <div className="space-y-6">
          <Card title="Platform Health" description="Account status breakdown.">
            <div className="space-y-4">
              {[
                { label: 'Active Accounts',    value: activeUsers,                             pct: customers.length ? Math.round(activeUsers / customers.length * 100) : 0,    color: 'emerald' },
                { label: 'Suspended',          value: customers.filter(c => !c.isActive).length, pct: customers.length ? Math.round(customers.filter(c => !c.isActive).length / customers.length * 100) : 0, color: 'rose' },
                { label: 'PIN Locked',         value: lockedUsers,                             pct: customers.length ? Math.round(lockedUsers / customers.length * 100) : 0,    color: 'amber'   },
                { label: 'Tier 3 Verified',    value: verifiedUsers,                           pct: customers.length ? Math.round(verifiedUsers / customers.length * 100) : 0,  color: 'primary' },
              ].map((item, i) => (
                <div key={i}>
                  <div className="flex justify-between text-xs font-black uppercase tracking-widest mb-2">
                    <span className="text-slate-500">{item.label}</span>
                    <span className="text-slate-900">{item.value} <span className="text-slate-400">({item.pct}%)</span></span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className={cn("h-full rounded-full transition-all duration-700",
                      item.color === 'emerald' ? "bg-emerald-500" : item.color === 'rose' ? "bg-rose-500" : item.color === 'amber' ? "bg-amber-500" : "bg-primary-500"
                    )} style={{ width: `${item.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <div className="bg-primary-600 p-8 rounded-2xl text-white shadow-xl shadow-primary-600/20">
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-primary-200">Summary</span>
            <div className="mt-4 space-y-3">
              <div>
                <p className="text-[10px] font-black uppercase text-primary-200">Total Registered</p>
                <p className="text-2xl font-black font-mono">{customers.length.toLocaleString()}</p>
              </div>
              <div className="h-px w-full bg-white/10" />
              <div>
                <p className="text-[10px] font-black uppercase text-primary-200">Active Wallets</p>
                <p className="text-xl font-black font-mono">{stats?.activeWallets?.toLocaleString() || 0}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MobilePage;
