import React from 'react';
import { motion } from 'motion/react';
import { 
  X, 
  BarChart3, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  Hammer, 
  Calendar,
  FileText,
  TrendingUp
} from 'lucide-react';
import { Room, AuditItem, User, RoomStatus, MaintenanceStatus, UserRole } from '../types';

interface ReportsViewProps {
  user: User;
  rooms: Room[];
  defects: AuditItem[];
  onClose: () => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ user, rooms, defects, onClose }) => {
  const isManagerial = [UserRole.ADMIN, UserRole.MANAGER, UserRole.QUALITY_SUPERVISOR, UserRole.QUALITY_CONTROLLER].includes(user.role);
  const isMaintenance = user.role === UserRole.MAINTENANCE;

  // Filter defects based on hierarchy
  const filteredDefects = defects.filter(d => {
    if (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER) return true;
    if (user.role === UserRole.QUALITY_CONTROLLER) return true; // Controller sees all audit results
    if (user.role === UserRole.QUALITY_SUPERVISOR) return true; // Supervisor sees all maintenance needs
    if (user.role === UserRole.MAINTENANCE) return true; // Maintenance sees all for reports/history
    return false;
  });

  const completedDefects = filteredDefects.filter(d => d.fixed);
  const pendingDefects = filteredDefects.filter(d => !d.fixed);
  
  const cleanRooms = rooms.filter(r => r.status === RoomStatus.CLEAN);
  const dirtyRooms = rooms.filter(r => r.status === RoomStatus.DIRTY || r.status === RoomStatus.INSPECTING);
  const maintenanceRooms = rooms.filter(r => r.status === RoomStatus.MAINTENANCE);

  return (
    <div className="fixed inset-0 z-50 bg-white overflow-y-auto no-scrollbar" dir="rtl">
      <header className="sticky top-0 bg-white/80 backdrop-blur-md border-b border-zinc-100 p-6 flex justify-between items-center z-10">
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white ${isManagerial ? 'bg-black' : 'bg-blue-600'}`}>
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-black">{isManagerial ? 'تقارير الرقابة' : 'الإنجاز الفني'}</h2>
            <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest">نظام صلة البيت - {user.name}</p>
          </div>
        </div>
        <button 
          onClick={onClose}
          className="w-12 h-12 flex items-center justify-center bg-zinc-50 rounded-2xl hover:bg-zinc-100 transition-colors"
        >
          <X className="w-6 h-6" />
        </button>
      </header>

      <main className="max-w-4xl mx-auto p-6 pb-20 space-y-10">
        {/* Statistics Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {isManagerial ? (
            <>
              <div className="bg-zinc-900 text-white p-8 rounded-[40px] shadow-2xl relative overflow-hidden group">
                <TrendingUp className="absolute top-4 left-4 w-12 h-12 text-white/10 group-hover:scale-125 transition-transform" />
                <span className="text-xs font-black uppercase text-zinc-500 tracking-[0.2em] block mb-2">نظافة الطابق</span>
                <div className="text-5xl font-black mb-4">
                  {rooms.length > 0 ? Math.round((cleanRooms.length / rooms.length) * 100) : 0}%
                </div>
                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                   <div className="h-full bg-green-500 transition-all" style={{ width: `${(cleanRooms.length / rooms.length) * 100}%` }} />
                </div>
              </div>
              <div className="bg-white p-8 rounded-[40px] border border-zinc-100 shadow-sm">
                <span className="text-xs font-black uppercase text-zinc-400 tracking-[0.2em] block mb-2">غرف تحتاج تنظيف</span>
                <div className="text-5xl font-black text-amber-500 mb-2">{dirtyRooms.length}</div>
                <p className="text-sm font-medium text-zinc-500">جاهزة للمرور</p>
              </div>
              <div className="bg-white p-8 rounded-[40px] border border-zinc-100 shadow-sm">
                <span className="text-xs font-black uppercase text-zinc-400 tracking-[0.2em] block mb-2">بلاغات الصيانة</span>
                <div className="text-5xl font-black text-red-500 mb-2">{pendingDefects.length}</div>
                <p className="text-sm font-medium text-zinc-500">من إجمالي {defects.length}</p>
              </div>
            </>
          ) : (
            <>
              <div className="bg-blue-600 text-white p-8 rounded-[40px] shadow-2xl relative overflow-hidden group">
                <Hammer className="absolute top-4 left-4 w-12 h-12 text-white/10 group-hover:scale-125 transition-transform" />
                <span className="text-xs font-black uppercase text-blue-200 tracking-[0.2em] block mb-2">معدل الإصلاح</span>
                <div className="text-5xl font-black mb-4">
                  {defects.length > 0 ? Math.round((completedDefects.length / defects.length) * 100) : 0}%
                </div>
                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                   <div className="h-full bg-white transition-all" style={{ width: `${(completedDefects.length / defects.length) * 100}%` }} />
                </div>
              </div>
              <div className="bg-white p-8 rounded-[40px] border border-zinc-100 shadow-sm">
                <span className="text-xs font-black uppercase text-zinc-400 tracking-[0.2em] block mb-2">إصلاحات منجزة</span>
                <div className="text-5xl font-black text-green-500 mb-2">{completedDefects.length}</div>
                <p className="text-sm font-medium text-zinc-500">إجمالي مهامك</p>
              </div>
              <div className="bg-white p-8 rounded-[40px] border border-zinc-100 shadow-sm">
                <span className="text-xs font-black uppercase text-zinc-400 tracking-[0.2em] block mb-2">أعطال قيد العمل</span>
                <div className="text-5xl font-black text-blue-500 mb-2">
                  {defects.filter(d => d.maintenanceStatus === MaintenanceStatus.UNDER_WORK).length}
                </div>
                <p className="text-sm font-medium text-zinc-500">تحتاج تدخل فوري</p>
              </div>
            </>
          )}
        </div>

        {/* Supervisor Specific Table: Current Room Status */}
        {isManagerial && (
          <section className="space-y-6">
            <div className="flex items-center gap-3">
              <FileText className="w-6 h-6 text-zinc-400" />
              <h3 className="text-xl font-black">حالة الغرف الحالية (النظافة)</h3>
            </div>
            <div className="bg-white rounded-[40px] border border-zinc-100 overflow-hidden shadow-sm">
              <table className="w-full text-right">
                <thead className="bg-zinc-50 border-b border-zinc-100 text-[10px] font-black uppercase text-zinc-400 tracking-widest">
                  <tr>
                    <th className="px-8 py-5">رقم الغرفة</th>
                    <th className="px-8 py-5">حالة النظافة</th>
                    <th className="px-8 py-5">آخر تحديث</th>
                    <th className="px-8 py-5">المسؤول</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 italic">
                  {rooms.map(room => (
                    <tr key={room.id} className="not-italic hover:bg-zinc-50/50 transition-colors">
                      <td className="px-8 py-5 font-black text-lg">{room.number}</td>
                      <td className="px-8 py-5">
                         <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest ${
                           room.status === RoomStatus.CLEAN ? 'bg-green-50 text-green-600' :
                           room.status === RoomStatus.DIRTY ? 'bg-amber-50 text-amber-600' :
                           'bg-zinc-100 text-zinc-400'
                         }`}>
                           {room.status === RoomStatus.CLEAN ? 'نظيفة' : 
                            room.status === RoomStatus.DIRTY ? 'تحتاج تنظيف' : 'جاري العمل'}
                         </span>
                      </td>
                      <td className="px-8 py-5 text-zinc-400 text-xs font-bold font-mono">
                        {room.lastAuditAt ? new Date(room.lastAuditAt).toLocaleTimeString('ar-SA') : '---'}
                      </td>
                      <td className="px-8 py-5 text-zinc-600 font-bold text-sm">
                        {room.currentSupervisor || '---'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Maintenance / Defects Section */}
        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <Hammer className="w-6 h-6 text-zinc-400" />
            <h3 className="text-xl font-black">{isMaintenance ? 'المهام التقنية المكلف بها' : 'سجل بلاغات الصيانة'}</h3>
          </div>
          <div className="grid gap-4">
            {defects.length === 0 ? (
              <div className="p-12 text-center bg-zinc-50 rounded-[40px] border border-dashed border-zinc-200">
                <p className="text-zinc-400 font-bold">لا يوجد بلاغات صيانة مسجلة</p>
              </div>
            ) : (
                filteredDefects.filter(d => isMaintenance ? true : !d.fixed).map((defect, i) => (
                  <motion.div 
                    key={defect.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="bg-white p-6 rounded-[32px] border border-zinc-100 shadow-sm flex items-center justify-between gap-6"
                  >
                    <div className="flex items-center gap-6">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                        defect.fixed ? 'bg-green-50 text-green-500' : 'bg-red-50 text-red-500'
                      }`}>
                        {defect.fixed ? <CheckCircle2 className="w-8 h-8" /> : <AlertCircle className="w-8 h-8" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-3 mb-1">
                          <span className="font-black text-lg">غرفة {defect.roomNumber}</span>
                          <span className="text-[10px] uppercase font-black text-zinc-400 tracking-tighter bg-zinc-50 px-2 rounded-lg py-0.5">{defect.label}</span>
                        </div>
                        <p className="text-sm text-zinc-500 font-medium mb-1">{defect.reason}</p>
                        {defect.reportedBy && (
                          <div className="flex items-center gap-1.5 text-[10px] font-bold text-zinc-400">
                             <span>بواسطة:</span>
                             <span className="text-zinc-600">{defect.reportedBy}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="text-left">
                       <div className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest mb-2 ${
                         defect.maintenanceStatus === MaintenanceStatus.FIXED ? 'bg-green-500 text-white shadow-lg' :
                         defect.maintenanceStatus === MaintenanceStatus.UNDER_WORK ? 'bg-blue-500 text-white shadow-lg' :
                         'bg-zinc-100 text-zinc-400'
                       }`}>
                         {defect.maintenanceStatus === MaintenanceStatus.FIXED ? 'تم الإصلاح' :
                          defect.maintenanceStatus === MaintenanceStatus.UNDER_WORK ? 'جاري العمل' : 'لم يبدأ'}
                       </div>
                       <div className="text-[10px] font-bold text-zinc-400 flex items-center gap-1 justify-end font-mono">
                         {defect.updatedAt ? new Date(defect.updatedAt).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }) : '---'}
                       </div>
                    </div>
                  </motion.div>
                ))
            )}
          </div>
        </section>
      </main>

      <footer className="fixed bottom-0 left-0 right-0 p-6 bg-white/90 backdrop-blur-md border-t border-zinc-100 flex items-center justify-center">
         <button 
           onClick={() => window.print()}
           className={`w-full max-w-sm py-4 text-white rounded-2xl font-black text-sm flex items-center justify-center gap-3 active:scale-95 transition-all shadow-xl shadow-black/20 ${isManagerial ? 'bg-black' : 'bg-blue-600'}`}
         >
           <FileText className="w-5 h-5" />
           طباعة تقرير {isManagerial ? 'الرقابة' : 'الصيانة'}
         </button>
      </footer>
    </div>
  );
};
