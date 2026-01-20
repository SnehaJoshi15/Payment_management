
export interface Member {
  id: string;
  name: string;
  contact: string;
  email: string;
  status: 'paid' | 'pending';
  amount: number;
  addedAt: string;
}

export interface Stats {
  totalMembers: number;
  totalPaid: number;
  totalPending: number;
  totalAmountCollected: number;
}

export interface AdminUser {
  username: string;
  password: string;
  email: string;
  contact: string;
}
