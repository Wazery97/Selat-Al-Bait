import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LogOut, 
  Hammer, 
  CheckCircle, 
  MessageSquare, 
  AlertCircle, 
  Clock, 
  BarChart3,
  RotateCw,
  Menu,
  X,
  History,
  Settings,
  Bell
} from 'lucide-react';
import { User, AuditItem, MaintenanceStatus, Room, RoomStatus, GuestRequest, GuestRequestStatus } from '../types';
import { ReportsView } from './ReportsView';
import { HistoryView } from './HistoryView';

interface MaintenanceDashboardProps {
  user: User;
  rooms: Room[];
  defects: AuditItem[];
  onUpdateDefect: (defect: AuditItem) => void;
  onUpdateRoom?: (room: Room) => void;
  guestRequests: GuestRequest[];
  onUpdateGuestRequest: (request: GuestRequest) => Promise<void>;
  onLogout: () => void;
  onRefresh: () => Promise<void>;
}

export const MaintenanceDashboard: React.FC<MaintenanceDashboardProps> = ({ 
  user, 
  rooms, 
  defects, 
  onUpdateDefect, 
  onUpdateRoom,
  guestRequests = [], 
  onUpdateGuestRequest, 
  onLogout, 
  onRefresh 
}) => {
  const [showReports, setShowReports] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [newDefectNotification, setNewDefectNotification] = useState<AuditItem | null>(null);

  const getPending = (list: AuditItem[]) => list.filter(d => !d.fixed && (d.fixedBy === user.name || !d.fixedBy));
  const prevDefectsCount = useRef<number>(getPending(defects).length);

  // Request notification permissions and handle new defects
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    const currentPending = getPending(defects);
    
    // If pending list grew and it's not the initial mount
    if (currentPending.length > prevDefectsCount.current) {
      const latest = [...currentPending].sort((a, b) => 
        new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      )[0];

      if (latest) {
        // Browser Notification
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(latest.fixedBy === user.name ? 'مهمة مكلفة لك' : 'بلاغ صيانة جديد', {
            body: `غرفة ${latest.roomNumber}: ${latest.label}`,
            icon: '/favicon.ico',
            tag: latest.id
          });
        }
        
        // In-app Notification
        setNewDefectNotification(latest);
        setTimeout(() => setNewDefectNotification(null), 8000);
      }
    }
    
    prevDefectsCount.current = currentPending.length;
  }, [defects, user.name]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await onRefresh();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const onPan = (_: any, info: any) => {
    if (window.scrollY === 0 && info.offset.y > 0) {
      setPullDistance(Math.min(info.offset.y / 2, 80));
    }
  };

  const onPanEnd = () => {
    if (pullDistance >= 60) {
      handleRefresh();
    }
    setPullDistance(0);
  };

  const updateDefectStatus = (defectId: string, status: MaintenanceStatus) => {
    const defect = defects.find(d => d.id === defectId);
    if (defect) {
      onUpdateDefect({
        ...defect,
        maintenanceStatus: status,
        fixed: status === MaintenanceStatus.FIXED,
        updatedAt: new Date().toISOString(),
        fixedBy: user.name // When a technician works on it, they become the owner
      });

      // Auto transition room status across departments
      if (onUpdateRoom && defect.roomNumber) {
        const room = rooms.find(r => r.number === defect.roomNumber);
        if (room) {
          if (status === MaintenanceStatus.FIXED) {
            // Check what other remaining non-fixed defects there are for this room
            const otherActiveDefects = defects.filter(
              d => d.roomNumber === defect.roomNumber && d.id !== defectId && !d.fixed
            );
            
            if (otherActiveDefects.length === 0) {
              // Last maintenance issue was solved! Set room status to DIRTY (Needs final inspection/cleaning)
              onUpdateRoom({
                ...room,
                status: RoomStatus.DIRTY,
                notes: `تم إنهاء جميع أعمال الصيانة بواسطة الفني: ${user.name}`
              });
            }
          } else if (status === MaintenanceStatus.UNDER_WORK && room.status !== RoomStatus.MAINTENANCE) {
            // Set room to maintenance status when work has started
            onUpdateRoom({
              ...room,
              status: RoomStatus.MAINTENANCE,
              notes: `جاري إصلاح العطل بواسطة الفني: ${user.name}`
            });
          }
        }
      }
    }
  };

  if (showReports) {
    return <ReportsView user={user} rooms={rooms} defects={defects} onClose={() => setShowReports(false)} />;
  }

  if (showHistory) {
    return <HistoryView user={user} defects={defects} onClose={() => setShowHistory(false)} />;
  }

  const pendingDefects = defects.filter((d: AuditItem) => !d.fixed && (d.fixedBy === user.name || !d.fixedBy));
// ...

  return (
    <motion.div 
      className="max-w-4xl mx-auto p-6 space-y-8 min-h-screen relative" 
      dir="rtl"
      onPan={onPan}
      onPanEnd={onPanEnd}
    >
      {/* Pull To Refresh Indicator */}
      <motion.div 
        style={{ height: pullDistance, opacity: pullDistance / 60 }}
        className="flex items-center justify-center overflow-hidden w-full flex-col gap-2"
      >
        <div className={`w-8 h-8 rounded-full border-2 border-black border-t-transparent animate-spin ${pullDistance >= 60 ? 'opacity-100' : 'opacity-0'}`} />
        <span className="text-[10px] font-black uppercase tracking-tighter text-zinc-400">
          {pullDistance >= 60 ? 'اترك للتحديث' : 'اسحب للتحديث'}
        </span>
      </motion.div>

      {/* New Defect Notification Toast */}
      <AnimatePresence>
        {newDefectNotification && (
          <motion.div 
            initial={{ opacity: 0, x: 100, scale: 0.8 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8, x: 100 }}
            className="fixed top-6 right-6 z-[300] bg-zinc-900 text-white p-6 rounded-[32px] shadow-2xl border border-white/10 flex items-center gap-6 max-w-sm w-full"
          >
            <div className="w-14 h-14 bg-blue-500 rounded-2xl flex items-center justify-center shrink-0 shadow-lg shadow-blue-500/20">
              <Bell className="w-6 h-6 animate-ring" />
            </div>
            <div className="flex-1">
              <h4 className="font-black text-lg mb-1">بلاغ جديد!</h4>
              <p className="text-zinc-400 text-sm font-bold">
                غرفة {newDefectNotification.roomNumber}: {newDefectNotification.label}
              </p>
            </div>
            <button onClick={() => setNewDefectNotification(null)} className="p-2 hover:bg-white/10 rounded-xl">
              <X className="w-5 h-5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Syncing Overlay */}
      <AnimatePresence>
        {isRefreshing && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-24 left-1/2 -translate-x-1/2 z-[200] bg-black text-white px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl font-black text-sm"
          >
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            جاري المزامنة...
          </motion.div>
        )}
      </AnimatePresence>
      {/* Side Drawer Overlay */}
      <AnimatePresence>
        {isDrawerOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDrawerOpen(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100]"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 bottom-0 w-[300px] bg-white z-[101] shadow-2xl p-8 flex flex-col"
            >
              <div className="flex justify-between items-center mb-12">
                <h3 className="text-xl font-black">أدوات الصيانة</h3>
                <button onClick={() => setIsDrawerOpen(false)} className="p-2 bg-zinc-50 rounded-xl">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="flex-1 space-y-2">
                <button 
                  onClick={() => { setShowReports(true); setIsDrawerOpen(false); }}
                  className="w-full flex items-center gap-4 p-4 rounded-2xl hover:bg-zinc-50 transition-all text-right group"
                >
                  <div className="w-10 h-10 bg-zinc-900 rounded-xl flex items-center justify-center text-white transition-all">
                    <BarChart3 className="w-5 h-5" />
                  </div>
                  <span className="font-bold">تقارير الإنجاز</span>
                </button>
                <button 
                  onClick={() => { setShowHistory(true); setIsDrawerOpen(false); }}
                  className="w-full flex items-center gap-4 p-4 rounded-2xl hover:bg-zinc-50 transition-all text-right group"
                >
                  <div className="w-10 h-10 bg-zinc-50 rounded-xl flex items-center justify-center text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all">
                    <History className="w-5 h-5" />
                  </div>
                  <span className="font-bold">سجل الإصلاحات</span>
                </button>
              </nav>

              <button 
                onClick={onLogout}
                className="mt-auto w-full flex items-center gap-4 p-5 bg-red-50 text-red-600 rounded-3xl font-black hover:bg-red-100 transition-all"
              >
                <LogOut className="w-5 h-5" />
                تسجيل الخروج
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <header className="flex items-center justify-between bg-white p-6 rounded-[32px] shadow-sm border border-zinc-100">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-blue-100">
            <Hammer className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-zinc-900 leading-none mb-1">أهلاً، {user.name}</h2>
            <p className="text-zinc-500 font-medium text-sm">فني الصيانة المناوب</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={handleRefresh}
            disabled={isRefreshing}
            className={`w-12 h-12 flex items-center justify-center bg-zinc-50 rounded-2xl hover:bg-zinc-100 transition-all text-zinc-400 ${isRefreshing ? 'animate-spin cursor-not-allowed' : ''}`}
          >
            <RotateCw className="w-5 h-5" />
          </button>
          <button 
            onClick={() => setIsDrawerOpen(true)}
            className="w-12 h-12 flex items-center justify-center bg-zinc-50 rounded-2xl hover:bg-black hover:text-white transition-all text-zinc-400"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </header>

      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <h3 className="text-xl font-black text-zinc-900">البلاغات المعلقة ({pendingDefects.length})</h3>
          <div className="flex gap-2">
            <span className="px-3 py-1 bg-red-50 text-red-600 text-[10px] font-black rounded-lg uppercase tracking-widest">أولوية قصوى</span>
          </div>
        </div>

        {pendingDefects.length === 0 ? (
          <div className="bg-white p-20 rounded-[48px] text-center border border-dashed border-zinc-200 shadow-inner">
            <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10 text-green-500" />
            </div>
            <h4 className="text-2xl font-black text-zinc-900">لا يوجد أعطال حالياً</h4>
            <p className="text-zinc-400 mt-2 font-medium">تم إنجاز كافة مهام الصيانة بنجاح!</p>
          </div>
        ) : (
          <div className="grid gap-6">
            {pendingDefects.map((defect: any) => (
              <motion.div 
                key={defect.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white p-6 md:p-8 rounded-[40px] border border-zinc-100 shadow-sm flex flex-col md:flex-row gap-8 relative overflow-hidden"
              >
                {defect.imageUrl ? (
                  <div className="w-full md:w-56 h-56 rounded-3xl overflow-hidden shrink-0 border border-zinc-100 shadow-sm group">
                    <img src={defect.imageUrl} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt="Defect" />
                  </div>
                ) : (
                  <div className="w-full md:w-56 h-56 bg-zinc-50 rounded-3xl shrink-0 flex flex-col items-center justify-center border border-zinc-100">
                    <AlertCircle className="w-12 h-12 text-zinc-200 mb-2" />
                    <span className="text-zinc-300 text-xs font-bold uppercase">بدون صورة</span>
                  </div>
                )}

                <div className="flex-1 flex flex-col justify-between py-2">
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                       <div className="px-4 py-1.5 bg-black text-white rounded-xl text-xs font-black uppercase tracking-widest">
                        غرفة {defect.roomNumber}
                       </div>
                       <div className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest ${
                         defect.maintenanceStatus === MaintenanceStatus.UNDER_WORK ? 'bg-blue-50 text-blue-600' :
                         defect.maintenanceStatus === MaintenanceStatus.FIXED ? 'bg-green-50 text-green-600' :
                         'bg-zinc-100 text-zinc-400'
                       }`}>
                         {defect.maintenanceStatus === MaintenanceStatus.UNDER_WORK ? 'جاري العمل' :
                          defect.maintenanceStatus === MaintenanceStatus.FIXED ? 'تم الإصلاح' : 'لم يبدأ'}
                       </div>
                       <div className="flex items-center gap-1.5 text-zinc-400 text-[11px] font-bold">
                        <Clock className="w-3.5 h-3.5" />
                        {defect.updatedAt ? new Date(defect.updatedAt).toLocaleTimeString('ar-SA') : 'جديد'}
                       </div>
                    </div>
                    <h4 className="text-2xl font-black text-zinc-900 mb-3">{defect.reason || defect.label}</h4>
                    <p className="text-zinc-500 font-medium leading-relaxed bg-zinc-50 p-4 rounded-2xl border border-zinc-100">
                      {defect.description || "لم يتم تقديم وصف إضافي من قبل المشرف."}
                    </p>
                  </div>
                  
                  <div className="flex flex-col gap-4 mt-8">
                    <div className="flex items-center justify-between px-2">
                       <span className="text-[11px] font-black uppercase text-zinc-400 tracking-widest">تغيير حالة الصيانة</span>
                       <button className="p-2 text-zinc-300 hover:text-black transition-colors"><MessageSquare className="w-5 h-5" /></button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <button 
                        onClick={() => updateDefectStatus(defect.id, MaintenanceStatus.NOT_STARTED)}
                        className={`py-4 rounded-[20px] text-[11px] font-bold transition-all ${
                          defect.maintenanceStatus === MaintenanceStatus.NOT_STARTED || !defect.maintenanceStatus
                            ? 'bg-zinc-900 text-white shadow-lg' 
                            : 'bg-zinc-50 text-zinc-400 hover:bg-zinc-100'
                        }`}
                      >
                        لم يبدأ
                      </button>
                      <button 
                        onClick={() => updateDefectStatus(defect.id, MaintenanceStatus.UNDER_WORK)}
                        className={`py-4 rounded-[20px] text-[11px] font-bold transition-all ${
                          defect.maintenanceStatus === MaintenanceStatus.UNDER_WORK 
                            ? 'bg-blue-500 text-white shadow-lg' 
                            : 'bg-zinc-50 text-zinc-400 hover:bg-zinc-100'
                        }`}
                      >
                        جاري العمل
                      </button>
                      <button 
                        onClick={() => updateDefectStatus(defect.id, MaintenanceStatus.FIXED)}
                        className={`py-4 rounded-[20px] text-[11px] font-bold transition-all ${
                          defect.maintenanceStatus === MaintenanceStatus.FIXED 
                            ? 'bg-green-500 text-white shadow-lg' 
                            : 'bg-zinc-50 text-zinc-400 hover:bg-zinc-100'
                        }`}
                      >
                        تم الإصلاح
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {defects.filter(d => d.fixed).length > 0 && (
          <section className="space-y-6 pt-12">
            <div className="flex items-center justify-between px-2">
              <h3 className="text-xl font-black text-zinc-400">إصلاحات تمت مؤخراً</h3>
              <button 
                onClick={() => setShowHistory(true)}
                className="text-xs font-black text-blue-600 uppercase tracking-widest hover:underline"
              >
                عرض السجل الكامل
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {defects.filter(d => d.fixed)
                .sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime())
                .slice(0, 4)
                .map((item) => (
                  <div key={item.id} className="bg-white/50 border border-zinc-100 p-6 rounded-[32px] flex items-center justify-between group grayscale hover:grayscale-0 transition-all">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-green-50 text-green-500 rounded-xl flex items-center justify-center">
                        <CheckCircle className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-black text-zinc-900">غرفة {item.roomNumber}</div>
                        <div className="text-[10px] font-bold text-zinc-400">{item.label}</div>
                      </div>
                    </div>
                    <div className="text-left">
                       <div className="text-[10px] font-black text-zinc-300 mb-1">
                          {item.updatedAt ? new Date(item.updatedAt).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }) : ''}
                       </div>
                    </div>
                  </div>
                ))}
            </div>
          </section>
        )}

        {/* Live Guest Service Requests for Technicians */}
        {guestRequests.filter(r => r.status !== GuestRequestStatus.COMPLETED).length > 0 && (
          <section className="space-y-6 pt-12 border-t border-zinc-100">
            <div className="flex items-center justify-between px-2">
              <h3 className="text-xl font-black text-purple-600">طلبات نزلاء مخصصة لخدمتكم 🛎️</h3>
              <span className="text-[10px] font-black px-2.5 py-1 bg-purple-50 text-purple-600 rounded-lg">
                حي ومباشر
              </span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {guestRequests
                .filter(r => r.status !== GuestRequestStatus.COMPLETED)
                .sort((a,b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
                .map(req => (
                  <div key={req.id} className="bg-white p-6 rounded-[32px] border border-zinc-100 shadow-sm flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="px-3 py-1 bg-zinc-900 text-white font-black rounded-lg text-xs">
                          غرفة {req.roomNumber}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          req.status === GuestRequestStatus.PENDING ? 'bg-yellow-50 text-yellow-600' : 'bg-blue-50 text-blue-600'
                        }`}>
                          {req.status === GuestRequestStatus.PENDING ? 'في الانتظار' : 'جاري العمل'}
                        </span>
                      </div>
                      
                      <div className="text-xs font-black text-zinc-800">
                        الخدمة: <span className="text-purple-600">{req.type}</span>
                      </div>
                      
                      <p className="text-xs font-medium text-zinc-500 leading-relaxed bg-zinc-50 p-3 rounded-xl border border-zinc-100">
                        {req.details}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      {req.status === GuestRequestStatus.PENDING && (
                        <button
                          onClick={() => onUpdateGuestRequest({
                            ...req,
                            status: GuestRequestStatus.IN_PROGRESS
                          })}
                          className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-black transition-all"
                        >
                          بدء التلبية
                        </button>
                      )}
                      {req.status === GuestRequestStatus.IN_PROGRESS && (
                        <button
                          onClick={() => onUpdateGuestRequest({
                            ...req,
                            status: GuestRequestStatus.COMPLETED,
                            completedAt: new Date().toISOString(),
                            completedBy: user.name
                          })}
                          className="w-full py-2.5 bg-green-600 hover:bg-green-500 text-white rounded-lg text-xs font-black transition-all"
                        >
                          تم الإنجاز والإنهاء
                        </button>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </section>
        )}
      </div>
    </motion.div>
  );
};
