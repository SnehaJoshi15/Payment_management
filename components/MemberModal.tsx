
import React, { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { Member } from '../types';

interface MemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (member: Omit<Member, 'id' | 'addedAt'>) => void;
  initialData?: Member;
}

export const MemberModal: React.FC<MemberModalProps> = ({ isOpen, onClose, onSave, initialData }) => {
  const [formData, setFormData] = useState({
    name: '',
    contact: '',
    email: '',
    status: 'pending' as 'paid' | 'pending',
    amount: 0
  });

  const [contactError, setContactError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name,
        contact: initialData.contact,
        email: initialData.email,
        status: initialData.status,
        amount: initialData.amount
      });
    } else {
      setFormData({ name: '', contact: '', email: '', status: 'pending', amount: 0 });
    }
    setContactError(null);
  }, [initialData, isOpen]);

  const validateContact = (value: string) => {
    const isNumeric = /^\d*$/.test(value);
    if (!isNumeric) return "Only digits are allowed";
    if (value.length > 0 && value.length !== 10) return "Contact must be exactly 10 digits";
    return null;
  };

  const handleContactChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 10);
    setFormData({ ...formData, contact: value });
    if (value.length === 10) {
      setContactError(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-bold text-slate-800">{initialData ? 'Edit Member' : 'Add New Member'}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-6 h-6" />
          </button>
        </div>
        
        <form className="p-6 space-y-4" onSubmit={(e) => {
          e.preventDefault();
          const error = validateContact(formData.contact);
          if (error || formData.contact.length !== 10) {
            setContactError(error || "Contact must be exactly 10 digits");
            return;
          }
          onSave(formData);
          onClose();
        }}>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
            <input 
              required
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              placeholder="John Doe"
            />
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Contact Number (10 Digits)</label>
              <div className="relative">
                <input 
                  required
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 outline-none transition-all ${
                    contactError ? 'border-red-300 focus:ring-red-500 bg-red-50' : 'border-slate-200 focus:ring-blue-500'
                  }`}
                  value={formData.contact}
                  onChange={handleContactChange}
                  placeholder="9876543210"
                />
                {contactError && (
                  <div className="flex items-center gap-1 mt-1 text-red-500 text-xs font-medium animate-in slide-in-from-top-1">
                    <AlertCircle className="w-3 h-3" />
                    <span>{contactError}</span>
                  </div>
                )}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input 
                type="email"
                required
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                placeholder="john@example.com"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Payment Status</label>
              <select 
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none appearance-none bg-white"
                value={formData.status}
                onChange={e => setFormData({ ...formData, status: e.target.value as 'paid' | 'pending' })}
              >
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Amount (₹)</label>
              <input 
                type="number"
                required
                min="0"
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                value={formData.amount}
                onChange={e => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
                placeholder="0.00"
              />
            </div>
          </div>

          <button 
            type="submit"
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-lg shadow-blue-200 transition-all mt-4 active:scale-95"
          >
            {initialData ? 'Update Member' : 'Add Member'}
          </button>
        </form>
      </div>
    </div>
  );
};
