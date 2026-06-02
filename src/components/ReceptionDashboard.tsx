import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LogOut, 
  RotateCw, 
  DoorOpen, 
  Search, 
  Filter, 
  CheckCircle, 
  UserMinus, 
  Plus,
  Trash2,
  X,
  LayoutDashboard,
  Tag,
  Info,
  Bell,
  Sparkles,
  Coffee,
  AlertTriangle,
  ChevronDown
} from 'lucide-react';
import { User, Room, RoomStatus, RoomType, UserRole, GuestRequest, GuestRequestType, GuestRequestStatus } from '../types';

interface ReceptionDashboardProps {
  user: User;
  rooms: Room[];
  onUpdateRoom: (room: Room) => Promise<void>;
  onAddRoom: (room: Room) => Promise<void>;
  onDeleteRoom: (roomId: string) => Promise<void>;
  guestRequests: GuestRequest[];
  onAddGuestRequest: (request: GuestRequest) => Promise<void>;
  onUpdateGuestRequest: (request: GuestRequest) => Promise<void>;
  onLogout: () => void;
  onRefresh: () => Promise<void>;
}

export const ReceptionDashboard: React.FC<ReceptionDashboardProps> = ({
  user, 
  rooms, 
  onUpdateRoom, 
  onAddRoom, 
  onDeleteRoom, 
  guestRequests = [], 
  onAddGuestRequest, 
  onUpdateGuestRequest, 
  onLogout, 
  onRefresh
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<RoomType | 'all'>('all');
  const [selectedFloor, setSelectedFloor] = useState<string>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [allocatingRoom, setAllocatingRoom] = useState<string | null>(null);
  
  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  
  // Native form states
  const [newRoomNumber, setNewRoomNumber] = useState('');
  const [newRoomType, setNewRoomType] = useState<RoomType>(RoomType.DOUBLE);
  
  // Guest request states
  const [reqRoomNumber, setReqRoomNumber] = useState('');
  const [reqType, setReqType] = useState<GuestRequestType>(GuestRequestType.CLEANING);
  const [reqDetails, setReqDetails] = useState('');
  
  // Toast Notification state
  const [alertToast, setAlertToast] = useState<{ message: string; roomNumber: string } | null>(null);
  const previousRoomsRef = useRef<Room[]>([]);

  // Sound Synth for Toasts
  const playNotificationSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      oscillator.start();
      setTimeout(() => {
        oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); // A5
        setTimeout(() => oscillator.stop(), 150);
      }, 100);
    } catch (e) {
      console.warn('Audio Synthesis is blocked or unsupported:', e);
    }
  };

  // Detect Live Room Status Changes (Dirty / Inspecting -> Clean)
  useEffect(() => {
    // If it's the initial load, just populate the ref
    if (previousRoomsRef.current.length === 0) {
      previousRoomsRef.current = rooms;
      return;
    }

    rooms.forEach(currentRoom => {
      const prevRoom = previousRoomsRef.current.find(r => r.id === currentRoom.id);
      // Trigger if a room status changes from something else TO clean
      if (prevRoom && prevRoom.status !== RoomStatus.CLEAN && currentRoom.status === RoomStatus.CLEAN) {
        playNotificationSound();
        setAlertToast({
          message: `المشرف جهز الغرفة ${currentRoom.number} (${currentRoom.type}) وأصبحت جاهزة للتسكين فوراً!`,
          roomNumber: currentRoom.number
        });
        
        // Auto-remove toast after 8 seconds
        setTimeout(() => {
          setAlertToast(null);
        }, 8000);
      }
    });

    previousRoomsRef.current = rooms;
  }, [rooms]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await onRefresh();
    setIsRefreshing(false);
  };

  const handleAddRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomNumber) return;
    
    const room: Room = {
      id: new Date().getTime().toString(),
      number: newRoomNumber,
      status: RoomStatus.CLEAN,
      type: newRoomType,
    };

    await onAddRoom(room);
    setNewRoomNumber('');
    setIsAddModalOpen(false);
  };

  const handleDeleteRoom = async (roomId: string) => {
    if (confirm('هل أنت متأكد من مسح هذه الغرفة؟')) {
      await onDeleteRoom(roomId);
    }
  };

  const handleCheckIn = async (room: Room) => {
    const updatedRoom: Room = {
      ...room,
      status: RoomStatus.OCCUPIED,
      isCheckOut: false,
      updatedAt: new Date().toISOString()
    };
    await onUpdateRoom(updatedRoom);
  };

  const handleCheckOut = async (room: Room) => {
    const updatedRoom: Room = {
      ...room,
      status: RoomStatus.DIRTY, // Automatically mark as dirty for Supervisor to see
      isCheckOut: true,
      lastAuditAt: new Date().toISOString()
    };
    await onUpdateRoom(updatedRoom);
  };

  const handleTypeChange = async (room: Room, newType: RoomType) => {
    const updatedRoom: Room = {
      ...room,
      type: newType,
      updatedAt: new Date().toISOString()
    } as any;
    await onUpdateRoom(updatedRoom);
    setAllocatingRoom(null);
  };

  const handleAddGuestRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqRoomNumber || !reqDetails) return;

    const request: GuestRequest = {
      id: `request_${reqRoomNumber}_${Date.now()}`,
      roomNumber: reqRoomNumber,
      type: reqType,
      details: reqDetails,
      status: GuestRequestStatus.PENDING,
      createdAt: new Date().toISOString()
    };

    await onAddGuestRequest(request);
    setReqRoomNumber('');
    setReqDetails('');
    setIsServiceModalOpen(false);
  };

  const filteredRooms = rooms.filter(room => {
    const matchesSearch = room.number.includes(searchQuery);
    const matchesFilter = filterType === 'all' || room.type === filterType;
    const floor = room.number.length === 4 ? room.number.slice(0, 2) : room.number.slice(0, 1);
    const matchesFloor = selectedFloor === 'all' || floor === selectedFloor;
    return matchesSearch && matchesFilter && matchesFloor;
  });

  const readyRooms = rooms.filter(r => r.status === RoomStatus.CLEAN);
  const occupiedRooms = rooms.filter(r => r.status === RoomStatus.OCCUPIED);
  const dirtyRooms = rooms.filter(r => r.status === RoomStatus.DIRTY);
  const isReservations = user.role === UserRole.RESERVATIONS;

  // Group clean rooms by type for direct fast-check-in selection
  const readyRoomsByType = React.useMemo(() => {
    const grouped: Record<RoomType, Room[]> = {
      [RoomType.DOUBLE]: [],
      [RoomType.TRIPLE]: [],
      [RoomType.QUAD]: [],
      [RoomType.KING]: [],
      [RoomType.EXECUTIVE]: []
    };
    readyRooms.forEach(room => {
      if (room.type && grouped[room.type]) {
        grouped[room.type].push(room);
      }
    });
    return grouped;
  }, [readyRooms]);

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6 min-h-screen flex flex-col" dir="rtl">
      {/* Dynamic Pop-up Toast for Live Room Complete Notifications */}
      <AnimatePresence>
        {alertToast && (
          <motion.div 
            initial={{ opacity: 0, y: -50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9, y: -20 }}
            className="fixed top-6 left-6 right-6 md:left-auto md:w-[450px] z-[300] bg-zinc-900 text-white p-6 rounded-[28px] shadow-2xl border border-white/10 flex items-start gap-4"
          >
            <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center shrink-0 shadow-lg shadow-emerald-500/20 text-white">
              <Sparkles className="w-6 h-6 animate-pulse" />
            </div>
            <div className="flex-1 space-y-1">
              <h4 className="font-black text-emerald-400 text-sm">تنبيه الغرف الجاهزة فوراً! 🔔</h4>
              <p className="text-zinc-200 text-xs font-bold leading-relaxed">{alertToast.message}</p>
              <div className="pt-2 flex gap-2">
                <button 
                  onClick={() => {
                    const r = rooms.find(room => room.number === alertToast.roomNumber);
                    if (r) handleCheckIn(r);
                    setAlertToast(null);
                  }}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black rounded-lg transition-all"
                >
                  تسكين الغرفة فوراً
                </button>
                <button 
                  onClick={() => setAlertToast(null)}
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-zinc-300 text-[10px] font-bold rounded-lg transition-all"
                >
                  تجاهل
                </button>
              </div>
            </div>
            <button onClick={() => setAlertToast(null)} className="p-1 hover:bg-white/10 rounded-lg text-zinc-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <header className="flex items-center justify-between mb-8 py-4 bg-white p-5 rounded-[28px] border border-zinc-100 shadow-sm">
        <div className="flex items-center gap-4">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-xl ${isReservations ? 'bg-indigo-600 shadow-indigo-600/20' : 'bg-blue-600 shadow-blue-600/20'}`}>
            <LayoutDashboard className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-black text-zinc-900 leading-none mb-1.5">{user.name}</h1>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500" />
              <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest leading-none pt-0.5">
                {isReservations ? 'خدمة الحجوزات المباشرة' : 'الاستقبال المباشر'} - فندق صلة البيت بمكة
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsServiceModalOpen(true)}
            className="hidden md:flex items-center gap-2 px-5 py-3.5 bg-zinc-900 hover:bg-zinc-800 text-white text-[11px] font-black rounded-xl transition-all shadow-md shadow-black/10"
          >
            <Bell className="w-3.5 h-3.5" />
            تسجيل طلب خدمة نزلاء
          </button>
          <button 
            onClick={handleRefresh}
            disabled={isRefreshing}
            className={`w-12 h-12 bg-zinc-50 rounded-2xl flex items-center justify-center text-zinc-400 hover:text-black hover:bg-zinc-100 transition-all ${isRefreshing ? 'animate-spin' : ''}`}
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

      {/* Quick Action Button for Mobile */}
      <div className="md:hidden mb-6">
        <button 
          onClick={() => setIsServiceModalOpen(true)}
          className="w-full flex items-center justify-center gap-2 py-4 bg-zinc-900 text-white text-xs font-black rounded-2xl shadow-lg"
        >
          <Bell className="w-4 h-4 animate-bounce" />
          تسجيل طلب خدمة نزلاء
        </button>
      </div>

      <main className="flex-1 space-y-8">
        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-6 rounded-[32px] border border-zinc-100 shadow-sm flex flex-col items-center justify-center text-center gap-1 group hover:border-emerald-500 transition-all">
            <span className="text-3xl font-black text-emerald-600">{readyRooms.length}</span>
            <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">غرف جاهزة للبيع</span>
          </div>
          <div className="bg-white p-6 rounded-[32px] border border-zinc-100 shadow-sm flex flex-col items-center justify-center text-center gap-1 group hover:border-blue-500 transition-all">
            <span className="text-3xl font-black text-blue-600">{occupiedRooms.length}</span>
            <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">غرف ساكنة للنزلاء</span>
          </div>
          <div className="bg-white p-6 rounded-[32px] border border-zinc-100 shadow-sm flex flex-col items-center justify-center text-center gap-1 group hover:border-amber-500 transition-all">
            <span className="text-3xl font-black text-amber-600">{dirtyRooms.length}</span>
            <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">غرف غير نظيفة</span>
          </div>
          <div className="bg-white p-6 rounded-[32px] border border-zinc-100 shadow-sm flex flex-col items-center justify-center text-center gap-1 group hover:border-zinc-500 transition-all">
            <span className="text-3xl font-black text-zinc-900">{rooms.filter(r => r.status === RoomStatus.MAINTENANCE).length}</span>
            <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">غرف في الصيانة</span>
          </div>
        </div>

        {/* Dynamic Ready Rooms Quick Board - удовлетворение запроса "طالما الغرفة خلصانة تكون واضحة" */}
        <div className="bg-emerald-50/50 border border-emerald-500/20 rounded-[36px] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-800">
              <Sparkles className="w-5 h-5 text-emerald-600" />
              <h2 className="text-lg font-black leading-none">لوحة الغرف الجاهزة فوراً للتسكين (للبيع السريع)</h2>
            </div>
            <span className="text-[10px] font-black px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-full animate-pulse">
              محدث ومباشر
            </span>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {Object.values(RoomType).map(type => {
              const available = readyRoomsByType[type] || [];
              const hasAvailable = available.length > 0;
              return (
                <div 
                  key={type} 
                  className={`p-4 rounded-2xl border transition-all flex flex-col justify-between h-32 ${
                    hasAvailable 
                      ? 'bg-white border-emerald-200 shadow-sm' 
                      : 'bg-zinc-50/50 border-zinc-100 opacity-60'
                  }`}
                >
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-black text-zinc-800">{type}</span>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded ${
                      hasAvailable ? 'bg-emerald-100 text-emerald-700' : 'bg-zinc-200 text-zinc-500'
                    }`}>
                      {available.length} جاهز
                    </span>
                  </div>

                  {hasAvailable ? (
                    <div className="flex flex-wrap gap-1.5 max-h-16 overflow-y-auto no-scrollbar">
                      {available.map(room => (
                        <button
                          key={room.id}
                          onClick={() => {
                            if (confirm(`هل ترغب في تسكين النزيل فوراً في الغرفة رقم ${room.number} (${room.type})؟`)) {
                              handleCheckIn(room);
                            }
                          }}
                          title="اضغط لتسكين هذه الغرفة فوراً!"
                          className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white rounded-lg text-xs font-black transition-all border border-emerald-100 flex items-center gap-1 active:scale-95"
                        >
                          {room.number}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <span className="text-[10px] text-zinc-400 font-bold italic mt-auto">لا يوجد متاح حالياً</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Global Rooms Control Dashboard */}
        <div className="bg-white rounded-[40px] border border-zinc-100 shadow-xl shadow-black/5 overflow-hidden flex flex-col md:flex-row">
          <div className="flex-1 border-l border-zinc-50">
            <div className="p-8 border-b border-zinc-50 flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-4">
                <h3 className="text-2xl font-black">{isReservations ? 'تخصيص الغرف بالفندق' : 'لوحة الغرف العامة'}</h3>
                {isReservations && (
                  <button 
                    onClick={() => setIsAddModalOpen(true)}
                    className="p-3 bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/20 animate-pulse"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                )}
              </div>
              <div className="flex items-center gap-4 w-full md:w-auto flex-wrap sm:flex-nowrap">
                <div className="relative flex-1 md:flex-none">
                  <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                  <input 
                    type="text" 
                    placeholder="ابحث برقم الغرفة..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full md:w-40 pr-11 py-3 bg-zinc-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <select 
                  value={selectedFloor}
                  onChange={(e) => setSelectedFloor(e.target.value)}
                  className="px-4 py-3 bg-zinc-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-blue-500/20 focus:outline-none cursor-pointer"
                >
                  <option value="all">جميع الأدوار</option>
                  {Array.from({ length: 16 }, (_, i) => 16 - i).map(floorNum => (
                    <option key={floorNum} value={String(floorNum)}>الدور {floorNum}</option>
                  ))}
                </select>
                <select 
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value as any)}
                  className="px-4 py-3 bg-zinc-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-blue-500/20 focus:outline-none cursor-pointer"
                >
                  <option value="all">جميع أنواع الغرف</option>
                  {Object.values(RoomType).map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="divide-y divide-zinc-50 max-h-[500px] overflow-y-auto no-scrollbar">
              {filteredRooms.length === 0 ? (
                <div className="p-20 text-center space-y-4">
                  <div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center mx-auto">
                    <DoorOpen className="w-8 h-8 text-zinc-200" />
                  </div>
                  <p className="text-zinc-400 font-bold italic">لا توجد غرف تطابق البحث حالياً</p>
                </div>
              ) : (
                filteredRooms.sort((a,b) => a.number.localeCompare(b.number)).map(room => {
                  const hasActiveRequests = guestRequests.some(req => req.roomNumber === room.number && req.status !== GuestRequestStatus.COMPLETED);
                  return (
                    <div key={room.id} className="p-6 flex items-center justify-between hover:bg-zinc-50/50 transition-all group">
                      <div className="flex items-center gap-6">
                        <div className={`w-16 h-16 rounded-3xl flex items-center justify-center transition-colors relative ${
                          room.status === RoomStatus.CLEAN ? 'bg-emerald-50 text-emerald-600' :
                          room.status === RoomStatus.OCCUPIED ? 'bg-blue-50 text-blue-600' :
                          room.status === RoomStatus.DIRTY ? 'bg-red-50 text-red-500' :
                          room.status === RoomStatus.MAINTENANCE ? 'bg-amber-100 text-amber-700' : 'bg-zinc-100 text-zinc-400'
                        }`}>
                          <span className="text-2xl font-black">{room.number}</span>
                          {hasActiveRequests && (
                            <span className="absolute -top-1.5 -right-1.5 w-6 h-6 bg-rose-500 text-white rounded-full flex items-center justify-center text-[10px] font-black animate-bounce shadow-md">
                              !
                            </span>
                          )}
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            {allocatingRoom === room.id ? (
                              <select 
                                autoFocus
                                className="text-xs font-black bg-white border border-zinc-200 rounded px-1"
                                onChange={(e) => handleTypeChange(room, e.target.value as RoomType)}
                                onBlur={() => setAllocatingRoom(null)}
                              >
                                <option value="">اختر النوع...</option>
                                {Object.values(RoomType).map(t => (
                                  <option key={t} value={t}>{t}</option>
                                ))}
                              </select>
                            ) : (
                              <button 
                                onClick={() => setAllocatingRoom(room.id)}
                                className="text-sm font-black text-zinc-800 hover:text-blue-600 flex items-center gap-1 group/type"
                              >
                                {room.type || 'غير محدد'}
                                <Tag className="w-3 h-3 opacity-0 group-hover/type:opacity-100 transition-opacity" />
                              </button>
                            )}
                            
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                              room.status === RoomStatus.CLEAN ? 'bg-emerald-100 text-emerald-700' :
                              room.status === RoomStatus.DIRTY ? 'bg-rose-100 text-rose-700' :
                              room.status === RoomStatus.MAINTENANCE ? 'bg-amber-100 text-amber-700' :
                              room.status === RoomStatus.OCCUPIED ? 'bg-blue-100 text-blue-700 font-bold' : 'bg-blue-100 text-blue-700'
                            }`}>
                              {room.status === RoomStatus.CLEAN ? 'شاغرة وجاهزة' : 
                               room.status === RoomStatus.DIRTY ? 'غير نظيفة (Dirty)' : 
                               room.status === RoomStatus.MAINTENANCE ? 'صيانة وأعطال' : 
                               room.status === RoomStatus.OCCUPIED ? 'مسكونة (Guest Stay)' : 'تفتيش متبقي'}
                            </span>

                            {hasActiveRequests && (
                              <span className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-700 text-[10px] font-black">
                                لديه طلب خدمة معلق 🛎️
                              </span>
                            )}
                          </div>
                          
                          <div className="flex items-center gap-3">
                            {room.isCheckOut && (
                              <span className="text-[10px] font-black text-red-500 uppercase flex items-center gap-1">
                                <UserMinus className="w-3 h-3" /> تم تسجيل المغادرة مؤخراً
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3">
                        {isReservations && (
                          <>
                            <button 
                              onClick={() => setAllocatingRoom(room.id)}
                              className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-[10px] font-black hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
                            >
                              تعديل نوع الغرفة
                            </button>
                            <button 
                              onClick={() => handleDeleteRoom(room.id)}
                              className="p-2 text-zinc-300 hover:text-red-500 transition-all"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        
                        {room.status === RoomStatus.CLEAN && (
                          <button 
                            onClick={() => handleCheckIn(room)}
                            className="px-6 py-3 bg-emerald-50 text-emerald-600 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-600 hover:text-white transition-all shadow-sm shadow-emerald-500/5 active:scale-95"
                          >
                            تسكين دخول (Check In)
                          </button>
                        )}

                        {room.status === RoomStatus.OCCUPIED && (
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => {
                                setReqRoomNumber(room.number);
                                setReqType(GuestRequestType.CLEANING);
                                setIsServiceModalOpen(true);
                              }}
                              className="px-4 py-3 bg-purple-50 text-purple-600 hover:bg-purple-600 hover:text-white rounded-2xl text-[10px] font-black transition-all active:scale-95"
                            >
                              طلب خدمة 🛎️
                            </button>
                            <button 
                              onClick={() => handleCheckOut(room)}
                              className="px-5 py-3 bg-rose-50 text-rose-600 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-600 hover:text-white transition-all shadow-sm shadow-rose-500/5 active:scale-95"
                            >
                              خروج النزيل (Check Out)
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="w-full md:w-80 bg-zinc-50/50 p-6 md:p-8 space-y-8 flex flex-col justify-between">
            {/* Guest Services Live Queue Panel */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="font-black text-zinc-900 text-sm flex items-center gap-2">
                  <Bell className="w-4 h-4 text-purple-500" /> طابور طلبات الخدمة المباشر
                </h4>
              </div>

              <div className="space-y-3 max-h-[300px] overflow-y-auto no-scrollbar">
                {guestRequests.length === 0 ? (
                  <div className="p-6 bg-white rounded-2xl border border-zinc-100 text-center text-zinc-400 font-bold text-xs">
                    لا توجد طلبات خدمة حالياً
                  </div>
                ) : (
                  guestRequests
                    .sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                    .slice(0, 10).map(req => (
                      <div key={req.id} className="p-4 bg-white rounded-2xl border border-zinc-100 shadow-sm space-y-2 relative overflow-hidden group">
                        <div className="flex justify-between items-center">
                          <span className="px-2.5 py-1 bg-zinc-900 text-white rounded-lg text-[10px] font-black">
                            غرفة {req.roomNumber}
                          </span>
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded ${
                            req.status === GuestRequestStatus.PENDING ? 'bg-yellow-50 text-yellow-600' :
                            req.status === GuestRequestStatus.IN_PROGRESS ? 'bg-blue-50 text-blue-600 animate-pulse' :
                            'bg-green-50 text-green-600 border border-green-200'
                          }`}>
                            {req.status === GuestRequestStatus.PENDING ? 'في الانتظار' :
                             req.status === GuestRequestStatus.IN_PROGRESS ? 'جاري العمل' : 'تم الاكتمال'}
                          </span>
                        </div>
                        
                        <div className="text-zinc-600 text-[11px] font-bold">
                          <span className="text-zinc-400 font-black">النوع: </span> {req.type}
                        </div>
                        
                        <p className="text-zinc-800 text-xs font-medium leading-relaxed bg-zinc-50 p-2.5 rounded-lg border border-zinc-100">
                          {req.details}
                        </p>

                        <div className="text-[9px] text-zinc-300 font-bold text-left pt-1 italic">
                          {req.completedBy ? `أنهاه: ${req.completedBy}` : `طلب: ${new Date(req.createdAt).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}`}
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>

            <div className="pt-8 border-t border-zinc-200 space-y-4">
              <h4 className="font-black text-zinc-400 text-[10px] uppercase tracking-widest">إيجاز العمليات بالفندق</h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center text-xs font-bold text-zinc-700">
                  <span className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> جاهز للبيع (Clean)
                  </span>
                  <span>{readyRooms.length}</span>
                </div>
                <div className="flex justify-between items-center text-xs font-bold text-zinc-700">
                  <span className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500" /> غرف ساكنة (Stay)
                  </span>
                  <span>{occupiedRooms.length}</span>
                </div>
                <div className="flex justify-between items-center text-xs font-bold text-zinc-700">
                  <span className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500" /> محتاجة تنظيف (Dirty)
                  </span>
                  <span>{rooms.filter(r => r.status === RoomStatus.DIRTY).length}</span>
                </div>
                <div className="flex justify-between items-center text-xs font-bold text-zinc-700">
                  <span className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> في صيانة الأعطال
                  </span>
                  <span>{rooms.filter(r => r.status === RoomStatus.MAINTENANCE).length}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="py-8 text-center mt-12">
        <p className="text-[10px] font-black text-zinc-300 uppercase tracking-[0.4em]">فندق صلة البيت مكة المكرمة | نظام المتابعة السحابي لمشرفي النظافة والاستقبال</p>
      </footer>

      {/* service Request Registration Modal */}
      <AnimatePresence>
        {isServiceModalOpen && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsServiceModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white w-full max-w-md rounded-[36px] shadow-2xl p-8 overflow-hidden"
            >
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center">
                    <Bell className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-black">طلب خدمة نزلاء جديد</h3>
                </div>
                <button onClick={() => setIsServiceModalOpen(false)} className="p-2.5 bg-zinc-50 rounded-xl hover:bg-zinc-100 transition-all">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAddGuestRequestSubmit} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-[11px] font-black text-zinc-400 uppercase tracking-widest px-1">رقم الغرفة المسكونة</label>
                  <select 
                    required
                    value={reqRoomNumber}
                    onChange={(e) => setReqRoomNumber(e.target.value)}
                    className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-md font-black focus:ring-2 focus:ring-purple-500/20 focus:outline-none"
                  >
                    <option value="">اختر غرفة مسكونة حالياً...</option>
                    {occupiedRooms.sort((a,b) => a.number.localeCompare(b.number)).map(room => (
                      <option key={room.id} value={room.number}>
                        غرفة {room.number} ({room.type})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-black text-zinc-400 uppercase tracking-widest px-1">نوع الخدمة المطلوبة</label>
                  <div className="grid grid-cols-1 gap-2">
                    {Object.values(GuestRequestType).map(type => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setReqType(type)}
                        className={`py-3 px-5 rounded-2xl text-xs font-black transition-all border text-right flex items-center gap-3 ${
                          reqType === type 
                            ? 'bg-purple-600 text-white border-purple-600 shadow-lg shadow-purple-600/20' 
                            : 'bg-zinc-50 text-zinc-600 border-zinc-100 hover:border-purple-200'
                        }`}
                      >
                        <span className="w-2.5 h-2.5 rounded-full bg-current" />
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-black text-zinc-400 uppercase tracking-widest px-1">تفاصيل وملاحظات الطلب</label>
                  <textarea 
                    required
                    rows={3}
                    value={reqDetails}
                    onChange={(e) => setReqDetails(e.target.value)}
                    placeholder="امثلة: محتاج تنظيف للغرفة وتغيير المفرش، طلب صابون ومناديل زيادة من المستودع، إلخ..."
                    className="w-full px-5 py-3 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-purple-500/20 focus:outline-none h-24"
                  />
                </div>

                <button 
                  type="submit"
                  className="w-full py-4.5 bg-purple-600 text-white rounded-[20px] font-black text-md shadow-xl shadow-purple-600/20 hover:bg-purple-700 transition-all mt-4 active:scale-95"
                >
                  إرسال الطلب لفريق العمل 🚀
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Room Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white w-full max-w-md rounded-[40px] shadow-2xl p-8 overflow-hidden"
            >
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-2xl font-black">إضافة غرفة جديدة للسيستم</h3>
                <button onClick={() => setIsAddModalOpen(false)} className="p-3 bg-zinc-50 rounded-2xl hover:bg-zinc-100 transition-all">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleAddRoom} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest px-1">رقم الغرفة</label>
                  <input 
                    type="text" 
                    autoFocus
                    required
                    value={newRoomNumber}
                    onChange={(e) => setNewRoomNumber(e.target.value)}
                    className="w-full px-6 py-4 bg-zinc-50 border-none rounded-2xl text-lg font-black focus:ring-2 focus:ring-indigo-500/20"
                    placeholder="مثال: 504"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest px-1">نوع الغرفة</label>
                  <div className="grid grid-cols-2 gap-2">
                    {Object.values(RoomType).map(type => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setNewRoomType(type)}
                        className={`py-3 px-4 rounded-xl text-xs font-black transition-all border ${
                          newRoomType === type 
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg shadow-indigo-600/20' 
                            : 'bg-white text-zinc-500 border-zinc-100 hover:border-indigo-200'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <button 
                  type="submit"
                  className="w-full py-5 bg-indigo-600 text-white rounded-[24px] font-black text-lg shadow-xl shadow-indigo-600/20 hover:bg-indigo-700 transition-all mt-4 active:scale-95"
                >
                  حفظ الغرفة
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
