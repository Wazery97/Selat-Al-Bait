import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  DoorOpen, 
  ChevronRight, 
  LayoutDashboard, 
  LogOut,
  ShieldCheck,
  Briefcase,
  Wrench,
  ClipboardList,
  CheckCircle,
  AlertTriangle,
  History,
  TrendingUp,
  ArrowRight,
  RotateCw,
  X
} from 'lucide-react';
import { User, Room, AuditItem, UserRole, RoomStatus, MaintenanceStatus } from '../types';
import { HistoryView } from './HistoryView';
import { ReportsView } from './ReportsView';

interface ManagerDashboardProps {
  user: User;
  allUsers: User[];
  rooms: Room[];
  defects: AuditItem[];
  onUpdateDefect: (defect: AuditItem) => Promise<void>;
  onLogout: () => void;
  onRefresh: () => Promise<void>;
}

export const ManagerDashboard: React.FC<ManagerDashboardProps> = ({
  user, allUsers, rooms, defects, onUpdateDefect, onLogout, onRefresh
}) => {
  const [view, setView] = useState<'hub' | 'performance' | 'rooms'>('hub');
  const [showHistory, setShowHistory] = useState(false);
  const [showReports, setShowReports] = useState(false);
  const [selectedTechnician, setSelectedTechnician] = useState<User | null>(null);

  if (showHistory) return <HistoryView user={user} defects={defects} onClose={() => setShowHistory(false)} />;
  if (showReports) return <ReportsView user={user} rooms={rooms} defects={defects} onClose={() => setShowReports(false)} />;

  const handleAssignTask = async (defect: AuditItem) => {
    if (!selectedTechnician) return;
    
    const updatedDefect: AuditItem = {
      ...defect,
      fixedBy: selectedTechnician.name, // Assigning to this technician
      maintenanceStatus: MaintenanceStatus.NOT_STARTED,
      updatedAt: new Date().toISOString()
    };

    await onUpdateDefect(updatedDefect);
    setSelectedTechnician(null);
  };

  const getDepartmentPerformance = (role: UserRole) => {
    const deptUsers = allUsers.filter(u => u.role === role);
    const activityCount = defects.filter(d => 
      (role === UserRole.MAINTENANCE && d.fixedBy && deptUsers.some(u => u.name === d.fixedBy)) ||
      ((role === UserRole.QUALITY_SUPERVISOR || role === UserRole.QUALITY_CONTROLLER) && d.reportedBy && deptUsers.some(u => u.name === d.reportedBy))
    ).length;
    
    return {
      users: deptUsers,
      activity: activityCount
    };
  };

  const renderPerformance = () => {
    const depts = [
      { id: 'supervision', name: 'قسم الإشراف', icon: Users, role: UserRole.QUALITY_SUPERVISOR, color: 'bg-emerald-500' },
      { id: 'maintenance', name: 'قسم الصيانة', icon: Wrench, role: UserRole.MAINTENANCE, color: 'bg-amber-500' },
      { id: 'qc', name: 'مراقبين الجودة', icon: ShieldCheck, role: UserRole.QUALITY_CONTROLLER, color: 'bg-blue-500' },
      { id: 'reception', name: 'خدمات الاستقبال', icon: DoorOpen, role: UserRole.RECEPTION, color: 'bg-indigo-500' },
    ];

    const unassignedDefects = defects.filter(d => !d.fixed && (!d.fixedBy || d.fixedBy === ''));

    return (
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex items-center gap-4">
          <button onClick={() => setView('hub')} className="p-2 hover:bg-zinc-100 rounded-xl transition-all">
            <ArrowRight className="w-6 h-6 rotate-180" />
          </button>
          <h2 className="text-3xl font-black">أداء الأقسام</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {depts.map((dept) => {
            const stats = getDepartmentPerformance(dept.role);
            return (
              <div key={dept.id} className="bg-white p-6 rounded-[32px] border border-zinc-100 shadow-sm space-y-6">
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 ${dept.color} rounded-2xl flex items-center justify-center text-white shadow-lg`}>
                    <dept.icon className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-black text-lg">{dept.name}</h4>
                    <p className="text-xs text-zinc-400 font-bold uppercase">{stats.users.length} موظف</p>
                  </div>
                </div>
                
                <div className="bg-zinc-50 p-4 rounded-2xl flex items-center justify-between">
                  <span className="text-sm font-bold text-zinc-500">إجمالي المهام</span>
                  <span className="text-xl font-black text-zinc-900">{stats.activity}</span>
                </div>

                <div className="space-y-3">
                  <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest px-2">الموظفون المتواجدون</p>
                  {stats.users.map(u => (
                    <div key={u.id} className="flex flex-col gap-2 p-3 border border-zinc-50 rounded-xl hover:border-zinc-200 transition-all">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-zinc-100 rounded-full flex items-center justify-center text-[10px] font-black">
                            {u.name.substring(0, 1)}
                          </div>
                          <span className="text-sm font-bold">{u.name}</span>
                        </div>
                        <div className="w-2 h-2 rounded-full bg-green-500" />
                      </div>
                      
                      {dept.role === UserRole.MAINTENANCE && (
                        <button 
                          onClick={() => setSelectedTechnician(u)}
                          className="w-full mt-2 py-2 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-black hover:bg-blue-600 hover:text-white transition-all flex items-center justify-center gap-2"
                        >
                          <Briefcase className="w-3 h-3" />
                          تكليف بمهمة صيانة
                        </button>
                      )}
                    </div>
                  ))}
                  {stats.users.length === 0 && (
                    <p className="text-xs text-zinc-400 italic p-3 text-center">لا يوجد موظفون مضافون حالياً</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Assignment Modal */}
        <AnimatePresence>
          {selectedTechnician && (
            <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSelectedTechnician(null)}
                className="absolute inset-0 bg-black/60 backdrop-blur-md"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative bg-white w-full max-w-xl rounded-[40px] shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
              >
                <div className="p-8 border-b border-zinc-100 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-500 rounded-2xl flex items-center justify-center text-white">
                      <Briefcase className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-black">تكليف مهام</h3>
                      <p className="text-sm text-zinc-400 font-bold">تعيين مهمة للفني: {selectedTechnician.name}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setSelectedTechnician(null)}
                    className="p-3 hover:bg-zinc-100 rounded-2xl transition-all"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="p-8 overflow-y-auto space-y-4 no-scrollbar">
                  {unassignedDefects.length === 0 ? (
                    <div className="text-center py-12 space-y-4">
                      <div className="w-20 h-20 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto">
                        <CheckCircle className="w-10 h-10" />
                      </div>
                      <p className="text-zinc-500 font-bold">لا يوجد بلاغات معلقة حالياً</p>
                    </div>
                  ) : (
                    unassignedDefects.map((defect) => (
                      <button
                        key={defect.id}
                        onClick={() => handleAssignTask(defect)}
                        className="w-full p-6 bg-zinc-50 border border-zinc-100 rounded-[24px] hover:border-blue-500 hover:bg-blue-50 transition-all text-right group"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xl font-black text-zinc-900">غرفة {defect.roomNumber}</span>
                          <ChevronRight className="w-5 h-5 text-zinc-300 group-hover:text-blue-500 group-hover:translate-x-[-4px] transition-all rotate-180" />
                        </div>
                        <p className="text-sm text-zinc-500 font-medium">{defect.label}</p>
                        <div className="mt-4 flex items-center gap-2">
                          <span className="text-[10px] font-black px-2 py-1 bg-white rounded-md text-zinc-400 uppercase tracking-widest shadow-sm">
                            بلاغ جديد
                          </span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  const renderRooms = () => {
    return (
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex items-center gap-4">
          <button onClick={() => setView('hub')} className="p-2 hover:bg-zinc-100 rounded-xl transition-all">
            <ArrowRight className="w-6 h-6 rotate-180" />
          </button>
          <h2 className="text-3xl font-black">تفاصيل الغرف</h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'جاهزة للبيع', count: rooms.filter(r => r.status === RoomStatus.CLEAN).length, color: 'text-green-500', bg: 'bg-green-50' },
            { label: 'تحتاج صيانة', count: rooms.filter(r => r.status === RoomStatus.MAINTENANCE).length, color: 'text-amber-500', bg: 'bg-amber-50' },
            { label: 'تحتاج تنظيف', count: rooms.filter(r => r.status === RoomStatus.DIRTY).length, color: 'text-zinc-400', bg: 'bg-zinc-100' },
            { label: 'قيد التفتيش', count: rooms.filter(r => r.status === RoomStatus.INSPECTING).length, color: 'text-blue-500', bg: 'bg-blue-50' },
          ].map((stat, i) => (
            <div key={i} className={`${stat.bg} p-6 rounded-[32px] border border-zinc-100 shadow-sm text-center`}>
              <p className="text-4xl font-black text-zinc-900 mb-1">{stat.count}</p>
              <p className={`text-[10px] font-black uppercase tracking-widest ${stat.color}`}>{stat.label}</p>
            </div>
          ))}
        </div>

        <div className="bg-white border border-zinc-100 rounded-[32px] overflow-hidden shadow-sm">
          <div className="p-6 border-b border-zinc-50 flex items-center justify-between">
            <h4 className="font-black text-lg">قائمة الغرف وجاهزيتها</h4>
            <div className="flex items-center gap-2 px-3 py-1 bg-zinc-100 rounded-lg text-[10px] font-black">
              {rooms.length} غرفة إجمالية
            </div>
          </div>
          <div className="divide-y divide-zinc-50 max-h-[500px] overflow-y-auto last:border-b-0">
            {rooms.sort((a,b) => a.number.localeCompare(b.number)).map(room => (
              <div key={room.id} className="p-5 flex items-center justify-between hover:bg-zinc-50 transition-all">
                <div className="flex items-center gap-6">
                  <span className="text-2xl font-black text-zinc-900 w-12">{room.number}</span>
                  <div className="flex flex-col gap-1">
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-md w-fit ${
                      room.status === RoomStatus.CLEAN ? 'bg-green-100 text-green-700' :
                      room.status === RoomStatus.MAINTENANCE ? 'bg-amber-100 text-amber-700' :
                      room.status === RoomStatus.DIRTY ? 'bg-zinc-100 text-zinc-600' : 'bg-blue-100 text-blue-700'
                    }`}>
                      {room.status === RoomStatus.CLEAN ? 'جاهزة' : 
                       room.status === RoomStatus.MAINTENANCE ? 'صيانة المطلوبة' : 
                       room.status === RoomStatus.DIRTY ? 'محتاجة تنظيف' : 'يتم فحصها'}
                    </span>
                  </div>
                </div>
                <div className="text-left">
                  {room.lastAuditAt && (
                    <span className="text-[10px] text-zinc-400 font-bold block">
                      آخر فحص: {new Date(room.lastAuditAt).toLocaleTimeString('ar-SA')}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderHub = () => (
    <div className="space-y-12 py-8 animate-in fade-in duration-700">
      <div className="text-center space-y-3">
        <h2 className="text-5xl font-black tracking-tighter">مركز الإدارة</h2>
        <p className="text-zinc-500 font-medium">مرحباً بك في لوحة تحكم الإدارة العليا لفندقك</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl mx-auto">
        <motion.button 
          whileHover={{ y: -8, scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setView('performance')}
          className="bg-white p-10 rounded-[40px] border border-zinc-100 shadow-xl shadow-black/5 text-right flex flex-col justify-between h-[340px] group transition-all hover:bg-black hover:text-white"
        >
          <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-3xl flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-all shadow-lg">
            <Users className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-3xl font-black mb-4">أداء الأقسام</h3>
            <p className="text-zinc-400 group-hover:text-blue-100 font-medium leading-relaxed italic">تابع الموظفين وإنتاجية أقسام الصيانة، الإشراف الداخلي، ومراقبي الجودة بكل تفصيل.</p>
          </div>
          <div className="flex items-center gap-3 font-black text-sm uppercase tracking-widest mt-8">
            دخول الآن <ChevronRight className="w-4 h-4 rotate-180" />
          </div>
        </motion.button>

        <motion.button 
          whileHover={{ y: -8, scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setView('rooms')}
          className="bg-white p-10 rounded-[40px] border border-zinc-100 shadow-xl shadow-black/5 text-right flex flex-col justify-between h-[340px] group transition-all hover:bg-black hover:text-white"
        >
          <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-3xl flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-all shadow-lg">
            <DoorOpen className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-3xl font-black mb-4">حالة الغرف</h3>
            <p className="text-zinc-400 group-hover:text-emerald-100 font-medium leading-relaxed italic">نظرة شاملة على جاهزية الغرف للبيع، الغرف التي تحتاج صيانة، والغرف قيد التجهيز.</p>
          </div>
          <div className="flex items-center gap-3 font-black text-sm uppercase tracking-widest mt-8">
            دخول الآن <ChevronRight className="w-4 h-4 rotate-180" />
          </div>
        </motion.button>
      </div>

      <div className="flex justify-center gap-4 flex-wrap">
        <button 
          onClick={() => setShowReports(true)}
          className="flex items-center gap-3 px-8 py-4 bg-zinc-100 rounded-[20px] font-black text-sm hover:bg-zinc-200 transition-all"
        >
          <ClipboardList className="w-5 h-5 text-blue-600" />
          تقارير البلاغات
        </button>
        <button 
          onClick={() => setShowHistory(true)}
          className="flex items-center gap-3 px-8 py-4 bg-zinc-100 rounded-[20px] font-black text-sm hover:bg-zinc-200 transition-all"
        >
          <History className="w-5 h-5 text-zinc-600" />
          سجل الأحداث
        </button>
      </div>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto p-6 min-h-screen flex flex-col" dir="rtl">
      <header className="flex items-center justify-between mb-12 py-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-black rounded-2xl flex items-center justify-center text-white shadow-2xl">
            <Briefcase className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight">{user.name}</h1>
            <p className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">{user.role === UserRole.ADMIN ? 'مدير النظام' : 'مدير الفندق'}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={onRefresh}
            className="w-12 h-12 bg-zinc-50 rounded-2xl flex items-center justify-center text-zinc-400 hover:text-black hover:bg-zinc-100 transition-all"
          >
            <RotateCw className="w-5 h-5" />
          </button>
          <button 
            onClick={onLogout}
            className="w-12 h-12 bg-red-50 rounded-2xl flex items-center justify-center text-red-500 hover:bg-red-500 hover:text-white transition-all shadow-lg shadow-red-500/10"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="flex-1">
        {view === 'hub' && renderHub()}
        {view === 'performance' && renderPerformance()}
        {view === 'rooms' && renderRooms()}
      </main>

      <footer className="mt-auto py-8 text-center">
        <p className="text-[10px] font-black text-zinc-200 uppercase tracking-[0.5em]">Audit Pro Advanced | Manager Edition</p>
      </footer>
    </div>
  );
};
