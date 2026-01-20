
import React from 'react';
import { Users, DollarSign, CheckCircle, Clock } from 'lucide-react';
import { Stats } from '../types';

interface StatsCardsProps {
  stats: Stats;
}

export const StatsCards: React.FC<StatsCardsProps> = ({ stats }) => {
  const cards = [
    { title: 'Total Members', value: stats.totalMembers, icon: <Users className="w-6 h-6 text-blue-500" />, color: 'bg-blue-50' },
    { title: 'Total Collected', value: `₹${stats.totalAmountCollected.toLocaleString('en-IN')}`, icon: <DollarSign className="w-6 h-6 text-green-500" />, color: 'bg-green-50' },
    { title: 'Paid Members', value: stats.totalPaid, icon: <CheckCircle className="w-6 h-6 text-emerald-500" />, color: 'bg-emerald-50' },
    { title: 'Pending Payments', value: stats.totalPending, icon: <Clock className="w-6 h-6 text-orange-500" />, color: 'bg-orange-50' },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {cards.map((card, idx) => (
        <div key={idx} className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center space-x-4">
          <div className={`${card.color} p-3 rounded-lg`}>
            {card.icon}
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">{card.title}</p>
            <h3 className="text-2xl font-bold text-slate-800">{card.value}</h3>
          </div>
        </div>
      ))}
    </div>
  );
};
