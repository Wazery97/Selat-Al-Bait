import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LogOut, 
  ClipboardCheck, 
  DoorOpen, 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  BarChart3, 
  ShieldCheck,
  Menu,
  X,
  FileText,
  Settings,
  History,
  RotateCcw,
  RotateCw,
  UserPlus,
  Search,
  Filter,
  Tag
} from 'lucide-react';
import { User, Room, RoomStatus, RoomType, AuditItem, MaintenanceStatus, UserRole, GuestRequest, GuestRequestStatus } from '../types';
import { AuditFlow } from './AuditFlow';
import { ReportsView } from './ReportsView';
import { HistoryView } from './HistoryView';
import { SystemSettings } from './SystemSettings';

interface SupervisorDashboardProps {
  user: User;
  rooms: Room[];
  onUpdateRoom: (room: Room) => void;
  defects: AuditItem[];
  onAddDefects: (defects: AuditItem[]) => void;
  guestRequests: GuestRequest[];
  onUpdateGuestRequest: (request: GuestRequest) => Promise<void>;
  onLogout: () => void;
  onRefresh: () => Promise<void>;
}

export const SupervisorDashboard: React.FC<SupervisorDashboardProps> = ({ 
  user, 
  rooms, 
  onUpdateRoom, 
  defects, 
  onAddDefects, 
  guestRequests = [], 
  onUpdateGuestRequest, 
  onLogout, 
  onRefresh 
}) => {
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [showReports, setShowReports] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showSystemSettings, setShowSystemSettings] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // States for search and filtering
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFloor, setSelectedFloor] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  const startAudit = (room: Room) => {
    setSelectedRoom(room);
  };

  const finishAudit = (updatedRoom: Room, roomDefects: AuditItem[]) => {
    onUpdateRoom(updatedRoom);
    if (roomDefects.length > 0) {
      onAddDefects(roomDefects);
    }
    setSelectedRoom(null);
  };

  const getMaintenanceInfo = (roomNumber: string) => {
    const roomDefects = defects.filter(d => d.roomNumber === roomNumber);
    if (roomDefects.length === 0) return null;
    const allFixed = roomDefects.every(d => d.fixed);
    const anyInProgress = roomDefects.some(d => d.maintenanceStatus === MaintenanceStatus.UNDER_WORK);
    
    if (allFixed) return { label: 'تم الإصلاح', color: 'bg-green-50 text-green-600' };
    if (anyInProgress) return { label: 'جاري الصيانة', color: 'bg-blue-50 text-blue-600' };
    return { label: 'لم يبدأ الإصلاح', color: 'bg-red-50 text-red-600' };
  };

  const getRoleLabel = (role: UserRole) => {
    switch (role) {
      case UserRole.ADMIN: return 'مدير النظام';
      case UserRole.MANAGER: return 'مدير الفندق';
      case UserRole.QUALITY_CONTROLLER: return 'مراقب الجودة';
      case UserRole.QUALITY_SUPERVISOR: return 'مشرف الجودة';
      case UserRole.MAINTENANCE: return 'فني صيانة';
      default: return 'مستخدم';
    }
  };

  const getRoleTheme = (role: UserRole) => {
    switch (role) {
      case UserRole.ADMIN:
      case UserRole.MANAGER:
        return { 
          bg: 'bg-zinc-950', 
          accent: 'bg-blue-600', 
          text: 'text-white', 
          icon: ShieldCheck, 
          label: 'إدارة النظام' 
        };
      case UserRole.QUALITY_CONTROLLER:
        return { 
          bg: 'bg-blue-600', 
          accent: 'bg-white', 
          text: 'text-white', 
          icon: ClipboardCheck, 
          label: 'رقابة الجودة' 
        };
      case UserRole.QUALITY_SUPERVISOR:
        return { 
          bg: 'bg-emerald-600', 
          accent: 'bg-white', 
          text: 'text-white', 
          icon: ClipboardCheck, 
          label: 'إشراف الجودة' 
        };
      default:
        return { 
          bg: 'bg-zinc-100', 
          accent: 'bg-zinc-900', 
          text: 'text-zinc-900', 
          icon: ShieldCheck, 
          label: 'مستعرض' 
        };
    }
  };

  const theme = getRoleTheme(user.role);

  const canPerformAudit = [UserRole.ADMIN, UserRole.QUALITY_CONTROLLER, UserRole.QUALITY_SUPERVISOR].includes(user.role);
  const canSeeReports = [UserRole.ADMIN, UserRole.MANAGER, UserRole.QUALITY_SUPERVISOR, UserRole.QUALITY_CONTROLLER].includes(user.role);
  const isAdmin = user.role === UserRole.ADMIN;

  if (showSystemSettings && isAdmin) {
    return <SystemSettings onClose={() => setShowSystemSettings(false)} />;
  }

  if (showReports) {
    return <ReportsView user={user} rooms={rooms} defects={defects} onClose={() => setShowReports(false)} />;
  }

  if (showHistory) {
    return <HistoryView user={user} defects={defects} onClose={() => setShowHistory(false)} />;
  }

  if (selectedRoom) {
    return (
      <AuditFlow 
        user={user} 
        room={selectedRoom} 
        onBack={() => setSelectedRoom(null)} 
        onComplete={finishAudit}
      />
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8 min-h-screen relative" dir="rtl">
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
                <h3 className="text-xl font-black">أدوات {theme.label}</h3>
                <button onClick={() => setIsDrawerOpen(false)} className="p-2 bg-zinc-50 rounded-xl">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="flex-1 space-y-2">
                {canSeeReports && (
                  <button 
                    onClick={() => { setShowReports(true); setIsDrawerOpen(false); }}
                    className="w-full flex items-center gap-4 p-4 rounded-2xl hover:bg-zinc-50 transition-all text-right group"
                  >
                    <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-500 group-hover:bg-blue-500 group-hover:text-white transition-all">
                      <BarChart3 className="w-5 h-5" />
                    </div>
                    <span className="font-bold">تقارير الرقابة</span>
                  </button>
                )}
                {isAdmin && (
                  <button 
                    onClick={() => { setShowSystemSettings(true); setIsDrawerOpen(false); }}
                    className="w-full flex items-center gap-4 p-4 rounded-2xl hover:bg-zinc-50 transition-all text-right group"
                  >
                    <div className="w-10 h-10 bg-zinc-900 rounded-xl flex items-center justify-center text-white group-hover:bg-blue-600 transition-all">
                      <Settings className="w-5 h-5" />
                    </div>
                    <span className="font-bold">إعدادات النظام</span>
                  </button>
                )}
                <button 
                  onClick={() => { setShowHistory(true); setIsDrawerOpen(false); }}
                  className="w-full flex items-center gap-4 p-4 rounded-2xl hover:bg-zinc-50 transition-all text-right group"
                >
                  <div className="w-10 h-10 bg-zinc-50 rounded-xl flex items-center justify-center text-zinc-900 group-hover:bg-black group-hover:text-white transition-all">
                    <History className="w-5 h-5" />
                  </div>
                  <span className="font-bold">سجل الفحص السابق</span>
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

      <header className={`flex items-center justify-between p-6 rounded-[32px] shadow-sm border border-zinc-100 ${theme.bg} ${theme.text}`}>
        <div className="flex items-center gap-4">
          <div className={`w-14 h-14 ${theme.accent} rounded-2xl flex items-center justify-center text-white shadow-xl shadow-black/10`}>
            <theme.icon className={`w-8 h-8 ${user.role !== UserRole.ADMIN ? 'text-zinc-900' : 'text-white'}`} />
          </div>
          <div>
            <h2 className="text-2xl font-black leading-none mb-1">أهلاً، {user.name}</h2>
            <p className={`${user.role === UserRole.ADMIN || user.role === UserRole.MANAGER ? 'text-zinc-400' : 'text-white/70'} font-medium text-sm`}>{getRoleLabel(user.role)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={onRefresh}
            className={`w-12 h-12 flex items-center justify-center rounded-2xl transition-all ${user.role === UserRole.ADMIN ? 'bg-zinc-800 text-white hover:bg-white hover:text-black' : 'bg-white/20 text-white hover:bg-white hover:text-black'}`}
          >
            <RotateCw className="w-5 h-5" />
          </button>
          <button 
            onClick={() => setIsDrawerOpen(true)}
            className={`w-12 h-12 flex items-center justify-center rounded-2xl transition-all ${user.role === UserRole.ADMIN ? 'bg-zinc-800 text-white hover:bg-white hover:text-black' : 'bg-white/20 text-white hover:bg-white hover:text-black'}`}
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </header>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'غرف نظيفة', value: rooms.filter(r => r.status === RoomStatus.CLEAN).length, icon: CheckCircle, color: 'text-green-500' },
          { label: 'تحتاج تنظيف', value: rooms.filter(r => r.status === RoomStatus.DIRTY).length, icon: DoorOpen, color: 'text-zinc-400' },
          { label: 'جاري العمل', value: rooms.filter(r => r.status === RoomStatus.INSPECTING).length, icon: Clock, color: 'text-blue-500' },
          { label: 'بلاغات صيانة', value: defects.filter(d => !d.fixed).length, icon: AlertTriangle, color: 'text-red-500' },
        ].map((stat, i) => (
          <div key={i} className="bg-white p-5 rounded-[28px] border border-zinc-100 shadow-sm flex flex-col items-center text-center">
            <stat.icon className={`w-6 h-6 mb-2 ${stat.color}`} />
            <span className="text-2xl font-black text-zinc-900">{stat.value}</span>
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">{stat.label}</span>
          </div>
        ))}
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <h3 className="text-xl font-black text-zinc-900">خطة التفتيش اليومية</h3>
          <span className="px-3 py-1 bg-zinc-100 rounded-lg text-[10px] font-black uppercase text-zinc-500 tracking-widest">
            {rooms.length} غرف إجمالية
          </span>
        </div>

        {/* Search & Filters Panel */}
        <div className="bg-white p-6 rounded-[32px] border border-zinc-100 shadow-sm space-y-5 text-right" dir="rtl">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Room number Search */}
            <div className="flex-1 relative group">
              <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 group-focus-within:text-black transition-colors" />
              <input
                type="text"
                placeholder="ابحث برقم الغرفة (مثال: 1601)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pr-11 pl-4 py-3 bg-zinc-50 border border-zinc-150 rounded-2xl text-xs font-bold focus:outline-none focus:ring-4 focus:ring-black/5 focus:border-black transition-all outline-none"
              />
            </div>

            {/* Floor Select */}
            <div className="w-full md:w-36 relative">
              <select
                value={selectedFloor}
                onChange={(e) => setSelectedFloor(e.target.value)}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-150 rounded-2xl text-xs font-black focus:outline-none focus:ring-4 focus:ring-black/5 focus:border-black transition-all cursor-pointer"
              >
                <option value="all">كل الأدوار</option>
                {Array.from({ length: 16 }, (_, i) => 16 - i).map(floorNum => (
                  <option key={floorNum} value={String(floorNum)}>الدور {floorNum}</option>
                ))}
              </select>
            </div>

            {/* Room Type Select */}
            <div className="w-full md:w-36 relative">
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-150 rounded-2xl text-xs font-black focus:outline-none focus:ring-4 focus:ring-black/5 focus:border-black transition-all cursor-pointer"
              >
                <option value="all">جميع التصنيفات</option>
                {Object.values(RoomType).map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            {/* Room Status Select */}
            <div className="w-full md:w-36 relative">
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-150 rounded-2xl text-xs font-black focus:outline-none focus:ring-4 focus:ring-black/5 focus:border-black transition-all cursor-pointer"
              >
                <option value="all">جميع الحالات</option>
                <option value={RoomStatus.DIRTY}>غير نظيفة ⚠️</option>
                <option value={RoomStatus.INSPECTING}>جاري الفحص 🔍</option>
                <option value={RoomStatus.MAINTENANCE}>صيانة 🔧</option>
                <option value={RoomStatus.CLEAN}>شاغرة وجاهزة ✅</option>
                <option value={RoomStatus.OCCUPIED}>مسكونة 🛎️</option>
              </select>
            </div>
          </div>

          {/* Quick Stats on filtered search */}
          {(searchQuery || selectedFloor !== 'all' || selectedType !== 'all' || selectedStatus !== 'all') && (
            <div className="flex items-center justify-between bg-zinc-50 p-3 px-4 rounded-xl text-[11px] font-black">
              <div className="flex items-center gap-2 text-zinc-600 flex-wrap">
                <span>تصفية نشطة:</span>
                {selectedFloor !== 'all' && <span className="bg-white border text-zinc-800 px-2 py-0.5 rounded-lg">الدور {selectedFloor}</span>}
                {selectedType !== 'all' && <span className="bg-white border text-zinc-800 px-2 py-0.5 rounded-lg">تصنيف: {selectedType}</span>}
                {selectedStatus !== 'all' && <span className="bg-white border text-zinc-800 px-2 py-0.5 rounded-lg">حالة: {selectedStatus}</span>}
                {searchQuery && <span className="bg-white border text-zinc-800 px-2 py-0.5 rounded-lg">بحث: "{searchQuery}"</span>}
              </div>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedFloor('all');
                  setSelectedType('all');
                  setSelectedStatus('all');
                }}
                className="text-red-500 hover:text-red-600 transition-colors font-black"
              >
                إعادة ضبط التصفية 🔄
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {(() => {
            const filteredRooms = rooms.filter(room => {
              const matchesSearch = room.number.includes(searchQuery);
              const matchesStatus = selectedStatus === 'all' || room.status === selectedStatus;
              const matchesType = selectedType === 'all' || room.type === selectedType;
              const floor = room.number.length === 4 ? room.number.slice(0, 2) : room.number.slice(0, 1);
              const matchesFloor = selectedFloor === 'all' || floor === selectedFloor;
              return matchesSearch && matchesStatus && matchesType && matchesFloor;
            });

            if (filteredRooms.length === 0) {
              return (
                <div className="col-span-full py-20 text-center space-y-4 bg-white rounded-3xl border border-zinc-100">
                  <div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center mx-auto text-zinc-300">
                    <Search className="w-8 h-8" />
                  </div>
                  <p className="text-zinc-400 font-bold italic">لا توجد غرف تطابق شروط التصفية الحالية</p>
                </div>
              );
            }

            return filteredRooms.map((room: Room) => {
              const maintenance = getMaintenanceInfo(room.number);
              return (
              <motion.div 
                key={room.id}
                whileHover={{ y: -5 }}
                className="bg-white p-7 rounded-[32px] border border-zinc-100 shadow-sm hover:shadow-xl hover:shadow-black/5 transition-all group overflow-hidden relative"
              >
                <div className={`absolute top-0 right-0 w-2 h-full ${
                  room.status === RoomStatus.CLEAN ? 'bg-green-500' : 
                  room.status === RoomStatus.MAINTENANCE ? 'bg-amber-500' : 
                  room.status === RoomStatus.DIRTY ? 'bg-zinc-200' : 'bg-blue-500'
                }`} />
                
                <div className="flex justify-between items-start mb-8">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-5xl font-black text-zinc-900 leading-none">
                        {room.number}
                      </span>
                      {room.type && (
                        <span className="px-2 py-0.5 bg-zinc-100 rounded text-[9px] font-black text-zinc-500 uppercase">
                          {room.type}
                        </span>
                      )}
                    </div>
                    <span className="text-zinc-400 font-bold block mt-1 uppercase text-[10px] tracking-widest">Room Number</span>
                  </div>
                  <div className="flex flex-col gap-2 items-end">
                    <div className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest ${
                      room.status === RoomStatus.CLEAN ? 'bg-green-50 text-green-600' :
                      room.status === RoomStatus.MAINTENANCE ? 'bg-amber-50 text-amber-600' : 
                      room.status === RoomStatus.DIRTY ? 'bg-zinc-100 text-zinc-400' : 'bg-blue-50 text-blue-600'
                    }`}>
                      {room.status === RoomStatus.CLEAN ? 'تم الفحص' : 
                       room.status === RoomStatus.MAINTENANCE ? 'صيانة' : 
                       room.status === RoomStatus.DIRTY ? 'في الانتظار' : 'جاري الفحص'}
                    </div>
                    {room.status === RoomStatus.MAINTENANCE && maintenance && (
                      <div className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-tighter shadow-sm ${maintenance.color}`}>
                        {maintenance.label}
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  {room.lastAuditAt && (
                    <div className="flex items-center gap-2 text-xs text-zinc-400 font-medium">
                      <Clock className="w-3.5 h-3.5" />
                      آخر تحديث: {new Date(room.lastAuditAt).toLocaleTimeString('ar-SA')}
                    </div>
                  )}
                  
                  {canPerformAudit ? (
                    <div className="space-y-2">
                      <button
                        onClick={() => startAudit(room)}
                        className={`w-full py-4.5 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all transform active:scale-95 cursor-pointer ${
                          room.status === RoomStatus.CLEAN 
                            ? 'bg-zinc-50 text-zinc-400 hover:bg-zinc-900 hover:text-white' 
                            : 'bg-zinc-950 text-white'
                        }`}
                      >
                        {room.status === RoomStatus.CLEAN ? <RotateCcw className="w-5 h-5" /> : <ClipboardCheck className="w-5 h-5" />}
                        {room.status === RoomStatus.CLEAN ? 'إنشاء تدقيق تفصيلي' : 'بدء تدقيق الجودة'}
                      </button>

                      {room.status !== RoomStatus.CLEAN && room.status !== RoomStatus.OCCUPIED && (
                        <button
                          onClick={() => {
                            if (confirm(`هل أنت متأكد من جاهزية وبصمة نظافة الغرفة رقم ${room.number} للتسكين والبيع؟`)) {
                              onUpdateRoom({
                                ...room,
                                status: RoomStatus.CLEAN,
                                lastAuditAt: new Date().toISOString(),
                                currentSupervisor: user.name,
                                notes: `تم اعتماد وتجهيز الغرفة يدوياً بواسطة المشرف: ${user.name}`
                              });
                            }
                          }}
                          className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-[11px] font-black shadow-md shadow-emerald-500/10 flex items-center justify-center gap-2 transition-all transform active:scale-95 cursor-pointer"
                        >
                          <CheckCircle className="w-4 h-4 shrink-0 col-span-1" />
                          اعتماد جاهزية ونظافة الغرفة ✅
                        </button>
                      )}

                      {room.status === RoomStatus.CLEAN && (
                        <button
                          onClick={() => {
                            if (confirm(`هل أنت متأكد من إلغاء اعتماد جاهزية ونظافة الغرفة رقم ${room.number} وإرجاعها لحالة (غير نظيفة / تحتاج تنظيف)؟`)) {
                              onUpdateRoom({
                                ...room,
                                status: RoomStatus.DIRTY,
                                lastAuditAt: new Date().toISOString(),
                                notes: `تم إلغاء اعتماد جاهزية ونظافة الغرفة بواسطة المشرف: ${user.name}`
                              });
                            }
                          }}
                          className="w-full py-3.5 bg-rose-600 hover:bg-rose-500 text-white rounded-2xl text-[11px] font-black shadow-md shadow-rose-500/10 flex items-center justify-center gap-2 transition-all transform active:scale-95 cursor-pointer"
                        >
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          إلغاء اعتماد الجاهزية وإرجاعها غير نظيفة ⚠️
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="w-full py-4.5 rounded-2xl bg-zinc-50 text-zinc-400 font-bold flex items-center justify-center gap-2 italic text-xs">
                      <Clock className="w-4 h-4" />
                      عرض فقط للمدير
                    </div>
                  )}
                </div>
              </motion.div>
            );
          });
        })()}
      </div>
      </div>

      {/* Guest Service Requests Live board */}
      <div className="bg-white p-6 md:p-8 rounded-[40px] border border-zinc-100 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center">
              <FileText className="w-5 h-5 text-purple-500" />
            </div>
            <h3 className="text-xl font-black">طلبات خدمات النزلاء النشطة ({guestRequests.filter(r => r.status !== GuestRequestStatus.COMPLETED).length})</h3>
          </div>
          <span className="text-[10px] font-black px-2.5 py-1 bg-purple-100 text-purple-800 rounded-lg uppercase tracking-wider">
            طلبات حية من الاستقبال
          </span>
        </div>

        {guestRequests.filter(r => r.status !== GuestRequestStatus.COMPLETED).length === 0 ? (
          <div className="p-12 text-center bg-zinc-50/50 rounded-3xl border border-dashed border-zinc-200">
            <CheckCircle className="w-10 h-10 text-zinc-300 mx-auto mb-3" />
            <p className="text-zinc-500 font-bold text-sm">كل طلبات النزلاء مكتملة وجاهزة! لا يوجد مهام معلقة</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {guestRequests
              .filter(r => r.status !== GuestRequestStatus.COMPLETED)
              .sort((a,b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
              .map(req => (
                <div key={req.id} className="p-5 bg-zinc-50 rounded-3xl border border-zinc-100 relative flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="px-3 py-1 bg-zinc-900 text-white rounded-lg text-xs font-black shadow-sm">
                          غرفة {req.roomNumber}
                        </span>
                        <span className="text-zinc-400 text-[10px] font-bold block mt-1">
                          طلب في: {new Date(req.createdAt).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      <span className={`text-[10px] font-black px-2.5 py-1 rounded-lg ${
                        req.status === GuestRequestStatus.PENDING ? 'bg-yellow-100 text-yellow-700' : 'bg-blue-100 text-blue-700'
                      }`}>
                        {req.status === GuestRequestStatus.PENDING ? 'في الانتظار' : 'جاري العمل'}
                      </span>
                    </div>

                    <p className="text-zinc-500 text-[11px] font-bold">
                      <span className="text-zinc-400 font-black">الطلب الأساسي:</span> {req.type}
                    </p>

                    <div className="p-3.5 bg-white border border-zinc-100 rounded-2xl text-xs font-medium leading-relaxed text-zinc-800">
                      {req.details}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {req.status === GuestRequestStatus.PENDING && (
                      <button
                        onClick={() => onUpdateGuestRequest({
                          ...req,
                          status: GuestRequestStatus.IN_PROGRESS
                        })}
                        className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-black transition-all active:scale-95"
                      >
                        بدء تنفيذ المهمة 🔨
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
                        className="w-full py-3 bg-green-600 hover:bg-green-500 text-white rounded-xl text-xs font-black transition-all active:scale-95"
                      >
                        تم الاكتمال والإنهاء ✅
                      </button>
                    )}
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
};

