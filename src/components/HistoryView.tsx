import React from 'react';
import { motion } from 'motion/react';
import { 
  X, 
  History, 
  Search, 
  Filter,
  CheckCircle2,
  AlertCircle,
  Clock,
  ChevronRight,
  ArrowRight
} from 'lucide-react';
import { AuditItem, User, MaintenanceStatus, UserRole } from '../types';

interface HistoryViewProps {
  user: User;
  defects: AuditItem[];
  onClose: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({ user, defects, onClose }) => {
  // Hierarchy filtering
  const filteredHistory = defects.filter(d => {
    if (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER) return true;
    if (user.role === UserRole.QUALITY_CONTROLLER) return true; // Can see supervisor/maintenance work
    if (user.role === UserRole.QUALITY_SUPERVISOR) return true; // Can see maintenance work
    if (user.role === UserRole.MAINTENANCE) return true; // Can see the history of repairs
    return d.reportedBy === user.name;
  });

  // Sort defects by updatedAt descending
  const sortedHistory = [...filteredHistory].sort((a, b) => {
    return new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime();
  });

  return (
    <div className="fixed inset-0 z-50 bg-white overflow-y-auto no-scrollbar" dir="rtl">
      <header className="sticky top-0 bg-white/80 backdrop-blur-md border-b border-zinc-100 p-6 flex justify-between items-center z-10">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-black rounded-2xl flex items-center justify-center text-white">
            <History className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-black">سجل الفحص السـابق</h2>
            <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest">تتبع جميع العمليات والتقارير</p>
          </div>
        </div>
        <button 
          onClick={onClose}
          className="w-12 h-12 flex items-center justify-center bg-zinc-50 rounded-2xl hover:bg-zinc-100 transition-colors"
        >
          <X className="w-6 h-6" />
        </button>
      </header>

      <main className="max-w-4xl mx-auto p-6 space-y-6">
        <div className="flex gap-4">
          <div className="flex-1 relative">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="البحث برقم الغرفة أو نوع العطل..." 
              className="w-full pl-6 pr-12 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl outline-none focus:border-black transition-all font-bold"
            />
          </div>
          <button className="p-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-zinc-400">
            <Filter className="w-6 h-6" />
          </button>
        </div>

        <div className="space-y-4">
          {sortedHistory.length === 0 ? (
            <div className="py-20 text-center bg-zinc-50 rounded-[40px] border border-dashed border-zinc-200">
              <History className="w-12 h-12 text-zinc-200 mx-auto mb-4" />
              <p className="text-zinc-400 font-black">لا يوجد سجلات فحص حالياً</p>
            </div>
          ) : (
            sortedHistory.map((item, idx) => (
              <motion.div 
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="bg-white p-6 rounded-[32px] border border-zinc-100 shadow-sm hover:shadow-md transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-6">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
                    item.fixed ? 'bg-green-50 text-green-500' : 'bg-red-50 text-red-500'
                  }`}>
                    {item.fixed ? <CheckCircle2 className="w-7 h-7" /> : <AlertCircle className="w-7 h-7" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-black text-xl">غرفة {item.roomNumber}</span>
                      <span className="text-[10px] uppercase font-black text-zinc-400 tracking-tighter bg-zinc-50 px-2 rounded-lg py-1">
                        {item.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-bold text-zinc-400">
                      <Clock className="w-3.5 h-3.5" />
                      {item.updatedAt ? new Date(item.updatedAt).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }) : 'غير معروف'}
                      <span className="mx-1">•</span>
                      <span>بواسطة {item.fixed && item.fixedBy ? item.fixedBy : (item.reportedBy || user.name)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                   <div className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest ${
                     item.maintenanceStatus === MaintenanceStatus.FIXED ? 'bg-green-50 text-green-600' :
                     item.maintenanceStatus === MaintenanceStatus.UNDER_WORK ? 'bg-blue-50 text-blue-600' :
                     'bg-zinc-100 text-zinc-400'
                   }`}>
                     {item.maintenanceStatus === MaintenanceStatus.FIXED ? 'تم الإصلاح' :
                      item.maintenanceStatus === MaintenanceStatus.UNDER_WORK ? 'جاري العمل' : 'لم يبدأ'}
                   </div>
                   <ArrowRight className="w-5 h-5 text-zinc-300 group-hover:text-black transition-colors" />
                </div>
              </motion.div>
            ))
          )}
        </div>
      </main>
    </div>
  );
};
