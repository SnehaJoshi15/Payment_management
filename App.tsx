
import React, { useState, useMemo, useEffect } from 'react';
import { 
  Plus, Search, Sparkles, LogOut, Edit2, Trash2, CheckCircle, 
  Lock, User, X, DollarSign, Settings, Loader2, 
  AlertCircle, ArrowLeft, KeyRound
} from 'lucide-react';
import { Member, Stats, AdminUser } from './types';
import { StatsCards } from './components/StatsCards';
import { MemberModal } from './components/MemberModal';
import { AdminSettingsModal } from './components/AdminSettingsModal';
import { GeminiService } from './services/geminiService';
import { dbService } from './services/db';

type AuthView = 'login' | 'register' | 'forgot-password';

const App: React.FC = () => {
  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState(true);
  const [authView, setAuthView] = useState<AuthView>('login');
  
  // Admin Data State
  const [adminData, setAdminData] = useState<AdminUser | null>(null);
  
  // Form States
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ username: '', password: '', email: '', contact: '' });
  const [resetForm, setResetForm] = useState({ username: '', newPassword: '' });
  
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // App Data State
  const [members, setMembers] = useState<Member[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'pending'>('all');
  
  // Modals & UI States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | undefined>();
  const [aiInsights, setAiInsights] = useState<{ summary: string; insights: string[]; reminderTemplates: any[] } | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // 1. Initialize App & Check DB for Admin
  useEffect(() => {
    const initApp = async () => {
      try {
        const admin = await dbService.getSetting('admin_profile');
        
        if (admin) {
          // Admin exists: set data and prepare login screen
          setAdminData(admin);
          setAuthView('login');
          
          // Check if session is still valid
          const sessionActive = localStorage.getItem('is_auth') === 'true';
          setIsAuthenticated(sessionActive);
        } else {
          // No admin: force registration view
          setAuthView('register');
          setIsAuthenticated(false);
        }

        const savedMembers = await dbService.getAllMembers();
        setMembers(savedMembers);
      } catch (err) {
        console.error("Initialization Error:", err);
        setError('Database connection error. Please refresh.');
      } finally {
        setIsLoading(false);
      }
    };

    initApp();
  }, []);

  // 2. Login Handler
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminData && loginForm.username === adminData.username && loginForm.password === adminData.password) {
      setIsAuthenticated(true);
      localStorage.setItem('is_auth', 'true');
      setError('');
      setSuccess('');
    } else {
      setError('Invalid username or password.');
      setSuccess('');
    }
  };

  // 3. Registration Handler (Only Once)
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (registerForm.contact.length !== 10) {
      setError('Contact must be exactly 10 digits.');
      return;
    }
    
    const newAdmin: AdminUser = { ...registerForm };
    await dbService.saveSetting('admin_profile', newAdmin);
    setAdminData(newAdmin);
    
    // Switch to login view immediately after registration
    setAuthView('login');
    setSuccess('Registration successful! Please login to continue.');
    setError('');
    setRegisterForm({ username: '', password: '', email: '', contact: '' });
  };

  // 4. Password Reset Handler
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminData) {
      setError('No administrator registered. Please register first.');
      return;
    }

    if (resetForm.username !== adminData.username) {
      setError('Username not found. Please enter the registered username.');
      return;
    }

    const updatedAdmin = { ...adminData, password: resetForm.newPassword };
    await dbService.saveSetting('admin_profile', updatedAdmin);
    setAdminData(updatedAdmin);
    
    setSuccess('Password updated successfully! You can now login.');
    setAuthView('login');
    setError('');
    setResetForm({ username: '', newPassword: '' });
  };

  // 5. Logout Handler
  const handleLogout = () => {
    // Immediate state reset to trigger UI transition
    setIsAuthenticated(false);
    
    // Clear persistent session storage
    localStorage.removeItem('is_auth');
    
    // Reset view states
    setAuthView('login');
    setLoginForm({ username: '', password: '' });
    setAiInsights(null);
    setSuccess('You have been logged out.');
    setError('');
  };

  const updateAdminProfile = async (newCreds: { username: string; password: string }) => {
    if (adminData) {
      const updated = { ...adminData, ...newCreds };
      await dbService.saveSetting('admin_profile', updated);
      setAdminData(updated);
    }
  };

  const stats = useMemo<Stats>(() => ({
    totalMembers: members.length,
    totalPaid: members.filter(m => m.status === 'paid').length,
    totalPending: members.filter(m => m.status === 'pending').length,
    totalAmountCollected: members.reduce((acc, curr) => curr.status === 'paid' ? acc + curr.amount : acc, 0)
  }), [members]);

  const filteredMembers = useMemo(() => {
    return members.filter(m => {
      const matchesSearch = m.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          m.contact.includes(searchQuery);
      const matchesStatus = statusFilter === 'all' || m.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [members, searchQuery, statusFilter]);

  const handleAddOrUpdateMember = async (data: Omit<Member, 'id' | 'addedAt'>) => {
    let targetMember: Member;
    if (editingMember) {
      targetMember = { ...editingMember, ...data };
      setMembers(prev => prev.map(m => m.id === editingMember.id ? targetMember : m));
    } else {
      targetMember = {
        ...data,
        id: Math.random().toString(36).substr(2, 9),
        addedAt: new Date().toISOString()
      };
      setMembers(prev => [...prev, targetMember]);
    }
    await dbService.saveMember(targetMember);
  };

  const handleDeleteMember = async (id: string) => {
    if (confirm('Delete member?')) {
      await dbService.deleteMember(id);
      setMembers(prev => prev.filter(m => m.id !== id));
    }
  };

  const toggleStatus = async (id: string) => {
    const updatedMembers = members.map(m => {
      if (m.id === id) {
        const updated = { ...m, status: m.status === 'paid' ? 'pending' : 'paid' } as Member;
        dbService.saveMember(updated);
        return updated;
      }
      return m;
    });
    setMembers(updatedMembers);
  };

  const analyzeData = async () => {
    setIsAnalyzing(true);
    const service = new GeminiService();
    const insights = await service.analyzePayments(members);
    setAiInsights(insights);
    setIsAnalyzing(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
      </div>
    );
  }

  // Authentication Screens (Login / Register / Forgot Password)
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4">
        <div className="w-full max-w-md animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="text-center mb-8">
            <div className="inline-flex bg-blue-600 p-4 rounded-3xl text-white mb-4 shadow-xl shadow-blue-100">
              <DollarSign className="w-8 h-8" />
            </div>
            <h1 className="text-3xl font-black text-slate-900">PayTrack</h1>
            <p className="text-slate-500 font-medium">Secure Payment Management</p>
          </div>

          <div className="bg-white p-8 rounded-[2rem] shadow-2xl border border-slate-100">
            {error && <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-xl text-sm font-bold flex items-center gap-2 animate-in slide-in-from-top-2"><AlertCircle className="w-4 h-4" />{error}</div>}
            {success && <div className="mb-4 p-3 bg-emerald-50 text-emerald-600 rounded-xl text-sm font-bold flex items-center gap-2 animate-in slide-in-from-top-2"><CheckCircle className="w-4 h-4" />{success}</div>}

            {authView === 'login' && (
              <form onSubmit={handleLogin} className="space-y-6">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Username</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      type="text" required
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                      value={loginForm.username}
                      onChange={e => setLoginForm({ ...loginForm, username: e.target.value })}
                      placeholder="Enter username"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      type="password" required
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                      value={loginForm.password}
                      onChange={e => setLoginForm({ ...loginForm, password: e.target.value })}
                      placeholder="Enter password"
                    />
                  </div>
                </div>
                <button type="submit" className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg transition-all active:scale-95">
                  Sign In
                </button>
                <div className="flex flex-col gap-2 pt-2">
                  <button 
                    type="button" 
                    onClick={() => { setAuthView('forgot-password'); setError(''); setSuccess(''); }}
                    className="text-sm text-slate-400 font-bold hover:text-blue-600 transition-colors"
                  >
                    Forgot Password?
                  </button>
                  {!adminData && (
                    <button 
                      type="button" 
                      onClick={() => { setAuthView('register'); setError(''); setSuccess(''); }}
                      className="text-sm text-blue-600 font-bold hover:underline"
                    >
                      New Admin? Create Account
                    </button>
                  )}
                </div>
              </form>
            )}

            {authView === 'register' && (
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="p-4 bg-blue-50 rounded-xl text-center mb-2 border border-blue-100">
                  <p className="text-xs font-bold text-blue-700 uppercase tracking-wider">Administrator Setup</p>
                </div>
                <input 
                  type="text" required placeholder="New Admin Username"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-4 focus:ring-blue-100 transition-all"
                  value={registerForm.username}
                  onChange={e => setRegisterForm({ ...registerForm, username: e.target.value })}
                />
                <input 
                  type="password" required placeholder="Secure Password"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-4 focus:ring-blue-100 transition-all"
                  value={registerForm.password}
                  onChange={e => setRegisterForm({ ...registerForm, password: e.target.value })}
                />
                <input 
                  type="email" required placeholder="Email Address"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-4 focus:ring-blue-100 transition-all"
                  value={registerForm.email}
                  onChange={e => setRegisterForm({ ...registerForm, email: e.target.value })}
                />
                <input 
                  type="text" required maxLength={10} placeholder="Contact (10 Digits)"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-4 focus:ring-blue-100 transition-all"
                  value={registerForm.contact}
                  onChange={e => setRegisterForm({ ...registerForm, contact: e.target.value.replace(/\D/g, '') })}
                />
                <button type="submit" className="w-full py-4 bg-blue-600 text-white font-bold rounded-xl shadow-lg transition-all active:scale-95">
                  Register Account
                </button>
                <button 
                  type="button" 
                  onClick={() => { setAuthView('login'); setError(''); setSuccess(''); }}
                  className="w-full py-2 text-sm text-slate-500 font-bold hover:text-blue-600 transition-colors"
                >
                  Already registered? Login
                </button>
              </form>
            )}

            {authView === 'forgot-password' && (
              <form onSubmit={handleResetPassword} className="space-y-6">
                <button 
                  type="button" 
                  onClick={() => { setAuthView('login'); setError(''); setSuccess(''); }}
                  className="flex items-center gap-2 text-sm font-bold text-slate-400 hover:text-slate-600 transition-colors mb-2"
                >
                  <ArrowLeft className="w-4 h-4" /> Back to Login
                </button>
                <div className="p-4 bg-amber-50 rounded-xl text-center mb-2 border border-amber-100">
                  <p className="text-xs font-bold text-amber-700 uppercase tracking-wider">Identity Verification</p>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Username</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      type="text" required
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-amber-100 outline-none transition-all"
                      value={resetForm.username}
                      onChange={e => setResetForm({ ...resetForm, username: e.target.value })}
                      placeholder="Enter registered username"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      type="password" required
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-amber-100 outline-none transition-all"
                      value={resetForm.newPassword}
                      onChange={e => setResetForm({ ...resetForm, newPassword: e.target.value })}
                      placeholder="Enter new password"
                    />
                  </div>
                </div>
                <button type="submit" className="w-full py-4 bg-slate-800 text-white font-bold rounded-xl shadow-lg transition-all active:scale-95">
                  Reset Password
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Dashboard Main UI
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col animate-in fade-in duration-500">
      <nav className="bg-white border-b px-6 py-4 flex items-center justify-between sticky top-0 z-40 shadow-sm">
        <div className="flex items-center space-x-2">
          <div className="bg-blue-600 p-2 rounded-lg text-white shadow-lg shadow-blue-100">
            <DollarSign className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-black text-slate-800 tracking-tight">PayTrack</h1>
        </div>
        
        <div className="flex items-center space-x-2 sm:space-x-4">
          <button onClick={analyzeData} disabled={isAnalyzing} className="px-3 sm:px-4 py-2 bg-indigo-50 text-indigo-700 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-indigo-100 transition-colors">
            <Sparkles className={`w-4 h-4 ${isAnalyzing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">AI Analysis</span>
          </button>
          <button onClick={() => setIsSettingsOpen(true)} className="p-2 text-slate-500 hover:text-blue-600 transition-colors" title="Account Settings"><Settings className="w-5 h-5" /></button>
          <button 
            onClick={handleLogout} 
            className="flex items-center gap-2 px-3 sm:px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50 rounded-lg transition-all border border-red-100 active:scale-95 group"
          >
            <LogOut className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </nav>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8">
        <StatsCards stats={stats} />

        {aiInsights && (
          <div className="mb-8 p-6 bg-indigo-600 rounded-2xl text-white shadow-xl animate-in slide-in-from-top duration-300">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold flex items-center gap-2"><Sparkles className="w-5 h-5" /> Insights</h3>
              <button onClick={() => setAiInsights(null)} className="p-1 hover:bg-white/10 rounded-full transition-colors"><X className="w-5 h-5" /></button>
            </div>
            <p className="text-indigo-50 mb-4 font-medium">{aiInsights.summary}</p>
            <ul className="grid sm:grid-cols-3 gap-4">
              {aiInsights.insights.map((insight: string, i: number) => (
                <li key={i} className="bg-white/10 p-3 rounded-xl text-sm border border-white/10">• {insight}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 mb-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative flex-1 w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" placeholder="Search members..." 
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border rounded-lg outline-none border-slate-200 focus:ring-2 focus:ring-blue-500 transition-all"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="bg-slate-50 p-1 rounded-lg flex border grow sm:grow-0">
              {(['all', 'paid', 'pending'] as const).map(f => (
                <button key={f} onClick={() => setStatusFilter(f)} className={`flex-1 sm:flex-none px-4 py-1.5 text-xs font-bold rounded-md transition-all ${statusFilter === f ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}>{f.toUpperCase()}</button>
              ))}
            </div>
            <button onClick={() => { setEditingMember(undefined); setIsModalOpen(true); }} className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl font-bold shadow-lg transition-all active:scale-95">
              <Plus className="w-5 h-5" /> Add Member
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 border-b">
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Member</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Amount</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMembers.length > 0 ? filteredMembers.map(member => (
                  <tr key={member.id} className="hover:bg-slate-50 group transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-800">{member.name}</div>
                      <div className="text-xs text-slate-400 font-medium">{member.contact}</div>
                    </td>
                    <td className="px-6 py-4">
                      <button onClick={() => toggleStatus(member.id)} className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider transition-all ${member.status === 'paid' ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-orange-600'}`}>
                        {member.status}
                      </button>
                    </td>
                    <td className="px-6 py-4 text-right font-black text-slate-900">₹{member.amount.toLocaleString('en-IN')}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => { setEditingMember(member); setIsModalOpen(true); }} className="p-1.5 text-slate-400 hover:text-blue-600 transition-colors"><Edit2 className="w-4 h-4" /></button>
                        <button onClick={() => handleDeleteMember(member.id)} className="p-1.5 text-slate-400 hover:text-red-600 transition-colors"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan={4} className="p-16 text-center text-slate-400 font-medium italic">No member records found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      <MemberModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSave={handleAddOrUpdateMember} initialData={editingMember} />
      <AdminSettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} currentCreds={adminData || { username: '', password: '' }} onSave={updateAdminProfile} />
    </div>
  );
};

export default App;
