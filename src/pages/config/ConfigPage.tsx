import { useState, useEffect } from 'react';
import { PageHeader, Card } from '../../components/layout/Common';
import { Server, Cpu, Activity, ShieldCheck, Edit2, Save, X, Loader2, Database, Clock, RefreshCw } from 'lucide-react';
import { cn } from '../../lib/utils';
import { api } from '../../lib/api';

const ConfigPage = () => {
  const [sysStats, setSysStats]   = useState<any>(null);
  const [tiers, setTiers]         = useState<any[]>([]);
  const [loading, setLoading]     = useState(true);
  const [editTier, setEditTier]   = useState<any>(null);
  const [saving, setSaving]       = useState(false);
  const [editForm, setEditForm]   = useState({ dailyLimit: '', singleLimit: '' });

  useEffect(() => {
    Promise.all([api.getSystemStats(), api.getTiers()])
      .then(([s, t]) => { setSysStats(s); setTiers(t.tiers || []); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const openEdit = (tier: any) => {
    setEditTier(tier);
    setEditForm({ dailyLimit: String(tier.dailyLimit || ''), singleLimit: String(tier.singleLimit || '') });
  };

  const saveTier = async () => {
    if (!editTier) return;
    setSaving(true);
    try {
      await api.updateTier(editTier.id, Number(editForm.dailyLimit), Number(editForm.singleLimit));
      setTiers(ts => ts.map(t => t.id === editTier.id ? { ...t, dailyLimit: Number(editForm.dailyLimit), singleLimit: Number(editForm.singleLimit) } : t));
      setEditTier(null);
    } catch (e: any) { alert(e.message); }
    setSaving(false);
  };

  const fmt = (n: number) => n >= 1_000_000 ? `₦${(n / 1_000_000).toFixed(1)}M` : n >= 1_000 ? `₦${(n / 1_000).toFixed(0)}K` : `₦${n}`;
  const fmtUptime = (s: number) => { const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); return `${h}h ${m}m`; };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 size={32} className="animate-spin text-primary-500" /></div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <PageHeader title="System Configuration" description="Server health, tier limits, and platform parameters." />

      {/* System Health */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {[
          { label: 'Total Users',        value: sysStats?.totalUsers?.toLocaleString() || '0',        icon: Activity, color: 'primary' },
          { label: 'Total Transactions', value: sysStats?.totalTransactions?.toLocaleString() || '0', icon: Database, color: 'emerald' },
          { label: 'Memory Usage',       value: `${sysStats?.memoryMB || 0} MB`,                      icon: Cpu,      color: 'amber'   },
          { label: 'Uptime',             value: fmtUptime(sysStats?.uptime || 0),                     icon: Clock,    color: 'primary' },
        ].map((stat, i) => (
          <div key={i} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center border",
              stat.color === 'emerald' ? "bg-emerald-50 border-emerald-100 text-emerald-600" :
              stat.color === 'amber'   ? "bg-amber-50 border-amber-100 text-amber-600" :
              "bg-primary-50 border-primary-100 text-primary-600"
            )}>
              <stat.icon size={20} strokeWidth={2.5} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 leading-none mb-1">{stat.label}</p>
              <p className="text-lg font-black text-slate-900 leading-none">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Tier Limits */}
        <Card title="Transaction Tier Limits" description="Manage daily and single transaction limits per KYC tier.">
          {tiers.length === 0 ? (
            <div className="py-12 text-center bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
              <p className="text-slate-400 font-black uppercase text-xs tracking-widest">No tiers configured</p>
            </div>
          ) : (
            <div className="space-y-4">
              {tiers.map((tier, i) => (
                <div key={i} className="p-5 bg-slate-50 rounded-2xl border border-slate-100 hover:border-primary-200 transition-all group">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary-50 border border-primary-100 flex items-center justify-center">
                        <ShieldCheck size={16} className="text-primary-600" strokeWidth={2.5} />
                      </div>
                      <p className="font-black text-slate-900">{tier.name || `Tier ${tier.id}`}</p>
                    </div>
                    <button onClick={() => openEdit(tier)}
                      className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-all">
                      <Edit2 size={16} />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-white rounded-xl border border-slate-100">
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Daily Limit</p>
                      <p className="font-mono font-black text-slate-900">{fmt(Number(tier.dailyLimit || 0))}</p>
                    </div>
                    <div className="p-3 bg-white rounded-xl border border-slate-100">
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Single Limit</p>
                      <p className="font-mono font-black text-slate-900">{fmt(Number(tier.singleLimit || 0))}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* System Info */}
        <Card title="Server Environment" description="Runtime and deployment information.">
          <div className="space-y-4">
            {[
              { label: 'Node Version',  value: sysStats?.nodeVersion || 'N/A',  icon: Server   },
              { label: 'Environment',   value: sysStats?.env || 'production',    icon: ShieldCheck },
              { label: 'Total Wallets', value: sysStats?.totalWallets?.toLocaleString() || '0', icon: Database },
              { label: 'Process Uptime', value: fmtUptime(sysStats?.uptime || 0), icon: Clock  },
              { label: 'Heap Memory',   value: `${sysStats?.memoryMB || 0} MB`,  icon: Cpu    },
            ].map((item, i) => (
              <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 shadow-sm">
                    <item.icon size={18} strokeWidth={2.5} />
                  </div>
                  <p className="text-sm font-black text-slate-700">{item.label}</p>
                </div>
                <span className="font-mono font-black text-slate-900 text-sm">{item.value}</span>
              </div>
            ))}
          </div>

          <button onClick={() => { setLoading(true); Promise.all([api.getSystemStats(), api.getTiers()]).then(([s, t]) => { setSysStats(s); setTiers(t.tiers || []); }).finally(() => setLoading(false)); }}
            className="mt-6 w-full flex items-center justify-center gap-2 py-3 bg-slate-50 border border-slate-200 text-slate-600 text-[10px] font-black uppercase tracking-widest rounded-2xl hover:bg-slate-100 transition-all">
            <RefreshCw size={14} /> Refresh Stats
          </button>
        </Card>
      </div>

      {/* Edit Tier Modal */}
      {editTier && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-black text-slate-900">Edit Tier Limits</h3>
                <p className="text-sm text-slate-500 mt-1">{editTier.name || `Tier ${editTier.id}`}</p>
              </div>
              <button onClick={() => setEditTier(null)} className="p-2 hover:bg-slate-100 rounded-xl"><X size={20} className="text-slate-400" /></button>
            </div>
            <div className="p-8 space-y-5">
              {[
                { label: 'Daily Limit (₦)', key: 'dailyLimit' },
                { label: 'Single Transaction Limit (₦)', key: 'singleLimit' },
              ].map(field => (
                <div key={field.key} className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">{field.label}</label>
                  <input type="number" value={(editForm as any)[field.key]} onChange={e => setEditForm({ ...editForm, [field.key]: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold font-mono focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 outline-none transition-all" />
                </div>
              ))}
              <div className="flex gap-3 pt-2">
                <button onClick={() => setEditTier(null)} className="flex-1 py-4 bg-slate-50 text-slate-600 text-[10px] font-black uppercase tracking-widest rounded-2xl hover:bg-slate-100 transition-all">Cancel</button>
                <button onClick={saveTier} disabled={saving} className="flex-1 py-4 bg-primary-600 text-white text-[10px] font-black uppercase tracking-widest rounded-2xl hover:bg-primary-700 shadow-xl shadow-primary-200 transition-all flex items-center justify-center gap-2">
                  {saving ? <><Loader2 size={14} className="animate-spin" /> Saving...</> : <><Save size={14} /> Save Changes</>}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ConfigPage;
