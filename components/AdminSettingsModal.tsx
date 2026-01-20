
import React, { useState, useEffect } from 'react';
import { X, Lock, User, Save } from 'lucide-react';

interface AdminSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCreds: { username: string; password: string };
  onSave: (newCreds: { username: string; password: string }) => void;
}

export const AdminSettingsModal: React.FC<AdminSettingsModalProps> = ({ isOpen, onClose, currentCreds, onSave }) => {
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  });

  useEffect(() => {
    if (isOpen) {
      setFormData({
        username: currentCreds.username,
        password: currentCreds.password
      });
    }
  }, [isOpen, currentCreds]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-bold text-slate-800">Admin Settings</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>
        
        <form className="p-6 space-y-5" onSubmit={(e) => {
          e.preventDefault();
          if (!formData.username.trim() || !formData.password.trim()) return;
          onSave(formData);
          onClose();
        }}>
          <p className="text-xs text-slate-500 bg-blue-50 p-3 rounded-lg border border-blue-100">
            Update your administrator credentials here. These will be used for your next login.
          </p>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">New Username</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                required
                className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                value={formData.username}
                onChange={e => setFormData({ ...formData, username: e.target.value })}
                placeholder="New username"
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">New Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                required
                type="password"
                className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                value={formData.password}
                onChange={e => setFormData({ ...formData, password: e.target.value })}
                placeholder="New password"
              />
            </div>
          </div>

          <button 
            type="submit"
            className="w-full flex items-center justify-center gap-2 py-3 bg-slate-800 hover:bg-slate-900 text-white font-semibold rounded-lg shadow-lg transition-all"
          >
            <Save className="w-4 h-4" />
            Update Credentials
          </button>
        </form>
      </div>
    </div>
  );
};
