import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  CheckCircle2, 
  XCircle, 
  ArrowRight, 
  Save, 
  Camera, 
  Hammer,
  RotateCcw,
  BarChart3,
  AlertCircle
} from 'lucide-react';
import { INITIAL_ZONES } from '../constants';
import { ItemStatus, Zone, AuditItem, User, Room, RoomStatus, MaintenanceStatus, RoomType } from '../types';

interface AuditFlowProps {
  user: User;
  room: Room;
  onBack: () => void;
  onComplete: (updatedRoom: Room, defects: AuditItem[]) => void;
}

export const AuditFlow: React.FC<AuditFlowProps> = ({ user, room, onBack, onComplete }) => {
  const [zones, setZones] = useState<Zone[]>(() => JSON.parse(JSON.stringify(INITIAL_ZONES)));
  const [currentZoneIndex, setCurrentZoneIndex] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [failingItem, setFailingItem] = useState<{ zoneId: string; itemId: string } | null>(null);
  const [reasonText, setReasonText] = useState('');
  const [descriptionText, setDescriptionText] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  const [forceReady, setForceReady] = useState(true);
  const [selectedType, setSelectedType] = useState<RoomType>(room.type || RoomType.DOUBLE);

  // Stats
  const stats = useMemo(() => {
    let totalItems = 0;
    let completedCount = 0;
    let failCount = 0;
    let passCount = 0;
    zones.forEach(z => {
      z.items.forEach(i => {
        totalItems++;
        if (i.status !== ItemStatus.PENDING) completedCount++;
        if (i.status === ItemStatus.FAIL) failCount++;
        if (i.status === ItemStatus.PASS) passCount++;
      });
    });
    return { 
      totalItems, 
      completedCount, 
      failCount, 
      passCount,
      progress: (completedCount / totalItems) * 100 
    };
  }, [zones]);

  // Sync forceReady dynamically when the summary overlay is shown
  useEffect(() => {
    if (showSummary) {
      setForceReady(stats.failCount === 0);
    }
  }, [showSummary, stats.failCount]);

  useEffect(() => {
    const activeZone = zones[currentZoneIndex];
    if (activeZone) {
      document.getElementById(`tab-${activeZone.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [currentZoneIndex, zones]);

  const toggleItemStatus = (itemId: string, status: ItemStatus) => {
    const currentZone = zones[currentZoneIndex];
    const currentItem = currentZone.items.find(i => i.id === itemId);
    const newStatus = (currentItem?.status === status) ? ItemStatus.PENDING : status;

    if (newStatus === ItemStatus.FAIL) {
      setFailingItem({ zoneId: currentZone.id, itemId });
      setIsModalOpen(true);
      return;
    }

    updateItem(currentZone.id, itemId, { status: newStatus, reason: undefined, description: undefined, imageUrl: undefined });
  };

  const updateItem = (zoneId: string, itemId: string, updates: Partial<AuditItem>) => {
    setZones(prev => prev.map(z => z.id === zoneId ? {
      ...z,
      items: z.items.map(i => i.id === itemId ? { ...i, ...updates, updatedAt: new Date().toLocaleTimeString('ar-SA') } : i)
    } : z));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setSelectedImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const submitFailReason = () => {
    if (failingItem) {
      updateItem(failingItem.zoneId, failingItem.itemId, { 
        status: ItemStatus.FAIL, 
        reason: reasonText,
        description: descriptionText,
        imageUrl: selectedImage || undefined
      });
      setFailingItem(null);
      setReasonText('');
      setDescriptionText('');
      setSelectedImage(null);
      setIsModalOpen(false);
    }
  };

  const handleFinish = () => {
    const roomDefects = zones.flatMap(z => z.items.filter(i => i.status === ItemStatus.FAIL)).map(d => ({
      ...d,
      id: `fault_${room.number}_${d.id}_${Date.now()}`,
      roomNumber: room.number,
      fixed: false,
      maintenanceStatus: MaintenanceStatus.NOT_STARTED,
      reportedBy: user.name,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }));
    
    onComplete(
      { 
        ...room, 
        status: forceReady ? RoomStatus.CLEAN : RoomStatus.MAINTENANCE, 
        type: selectedType,
        lastAuditAt: new Date().toISOString(),
        currentSupervisor: user.name
      },
      roomDefects
    );
  };

  if (showSummary) {
    return (
      <div className="max-w-2xl mx-auto p-6 space-y-8" dir="rtl">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-black">ملخص التدقيق - غرفة {room.number}</h1>
          <button onClick={() => setShowSummary(false)} className="p-3 bg-zinc-100 rounded-2xl"><RotateCcw className="w-5 h-5" /></button>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white p-6 rounded-[32px] border border-black/5 shadow-sm text-center">
             <span className="text-xs font-bold text-zinc-400 block mb-1">سليم</span>
             <span className="text-3xl font-black text-green-500">{stats.passCount}</span>
          </div>
          <div className="bg-white p-6 rounded-[32px] border border-black/5 shadow-sm text-center">
             <span className="text-xs font-bold text-zinc-400 block mb-1">أعطال</span>
             <span className="text-3xl font-black text-red-500">{stats.failCount}</span>
          </div>
          <div className="bg-white p-6 rounded-[32px] border border-black/5 shadow-sm text-center">
             <span className="text-xs font-bold text-zinc-400 block mb-1">التقدم</span>
             <span className="text-3xl font-black">{Math.round(stats.progress)}%</span>
          </div>
        </div>

        <div className="bg-white rounded-[40px] border border-black/5 overflow-hidden">
          <div className="p-6 border-b border-zinc-100 bg-zinc-50/50">
            <h3 className="font-bold">المشكلات التي تم رصدها</h3>
          </div>
          <div className="divide-y divide-zinc-100 italic text-zinc-400">
            {stats.failCount === 0 ? (
              <div className="p-10 text-center">لا يوجد أعطال، الغرفة سليمة تماماً</div>
            ) : (
                zones.flatMap(z => z.items.filter(i => i.status === ItemStatus.FAIL)).map(item => (
                  <div key={item.id} className="p-6 flex items-start gap-4 text-right not-italic text-zinc-900">
                    <XCircle className="w-5 h-5 text-red-500 shrink-0 mt-1" />
                    <div>
                      <p className="font-bold">{item.label}</p>
                      <p className="text-xs text-red-600 mt-1">{item.reason}</p>
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>

        {/* Classifications / Room Type Selection */}
        <div className="p-6 rounded-[32px] border border-zinc-100 bg-white space-y-4 shadow-sm text-right">
          <div className="space-y-1">
            <h4 className="font-black text-zinc-900 text-sm">تأكيد تصنيف/نوع الغرفة المتاح للاستقبال 🏷️</h4>
            <p className="text-zinc-500 text-xs font-bold leading-relaxed">
              اختر تصنيف الغرفة الحالي للتأكد من نزولها بالنوع الصحيح في لوحة الاستقبال فوراً.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {Object.values(RoomType).map(type => (
              <button
                key={type}
                type="button"
                onClick={() => setSelectedType(type)}
                className={`py-3 px-2 rounded-2xl text-[11px] font-black transition-all border text-center ${
                  selectedType === type
                    ? 'bg-zinc-950 text-white border-zinc-950 shadow-md shadow-zinc-950/10'
                    : 'bg-zinc-50 text-zinc-600 border-zinc-100 hover:border-zinc-350 hover:bg-zinc-100'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* Option for Room Ready Selection */}
        <div className={`p-6 rounded-[32px] border transition-all ${
          forceReady ? 'bg-emerald-50/50 border-emerald-200 shadow-sm' : 'bg-red-50/30 border-red-100'
        }`}>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1 text-right">
              <h4 className="font-black text-zinc-900 text-sm">تأكيد حالة جاهزية الغرفة للتسكين 🛎️</h4>
              <p className="text-zinc-500 text-xs font-bold leading-relaxed">
                {forceReady 
                  ? 'سيتم تفعيل الغرفة مباشرة كغرفة "جاهزة للتسكين" فوراً في الاستقبال.' 
                  : 'سيتم وضع الغرفة تحت الصيانة والمتابعة الفورية حتى إصلاح جميع البلاغات.'}
              </p>
            </div>
            <button 
              type="button"
              onClick={() => setForceReady(!forceReady)}
              className={`w-full sm:w-auto px-5 py-3 rounded-2xl text-xs font-black transition-all shrink-0 ${
                forceReady 
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' 
                  : 'bg-zinc-200 text-zinc-650 hover:bg-zinc-300'
              }`}
            >
              {forceReady ? 'الغرفة جاهزة تماماً ✅' : 'الغرفة غير جاهزة ⚠️'}
            </button>
          </div>
        </div>

        <button 
          onClick={handleFinish}
          className="w-full py-5 bg-black text-white rounded-[24px] text-xl font-bold hover:bg-zinc-900 transition-all"
        >
          أرشفة وإرسال التقرير ({forceReady ? 'جاهزة ومكتملة' : 'تحتاج صيانة / تعديل'})
        </button>
      </div>
    );
  }

  const currentZone = zones[currentZoneIndex];

  return (
    <div className="pb-32" dir="rtl">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-zinc-100 px-6 py-4">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <button onClick={onBack} className="p-3 bg-zinc-50 rounded-2xl hover:bg-zinc-100 transition-colors">
              <ArrowRight className="w-5 h-5" />
            </button>
            <div className="flex flex-col text-center">
              <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">
                {room.number} ROOM {room.type && `| ${room.type}`}
              </span>
              <h1 className="text-lg font-black">{currentZone.name}</h1>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-tighter">
                {stats.completedCount}/{stats.totalItems}
              </span>
              <div className="w-16 h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                <div className="h-full bg-black transition-all" style={{ width: `${stats.progress}%` }} />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between mb-4">
             <button 
               onClick={() => {
                 setZones(prev => prev.map(z => z.id === currentZone.id ? {
                   ...z,
                   items: z.items.map(i => i.status === ItemStatus.PENDING ? { ...i, status: ItemStatus.PASS, updatedAt: new Date().toLocaleTimeString('ar-SA') } : i)
                 } : z));
               }}
               className="text-[11px] font-black uppercase text-blue-600 bg-blue-50 px-4 py-2 rounded-xl border border-blue-100 active:scale-95 transition-all"
             >
               تحديد الكل سليم
             </button>
             <div 
               onClick={() => {
                 setZones(prev => prev.map(z => z.id === currentZone.id ? {
                   ...z,
                   items: z.items.map(i => ({ ...i, status: ItemStatus.PENDING, reason: undefined, description: undefined, imageUrl: undefined }))
                 } : z));
               }}
               className="flex items-center gap-1.5 text-zinc-400 text-[10px] font-bold cursor-pointer hover:text-black transition-colors"
             >
               <RotateCcw className="w-3 h-3" />
               إعادة تعيين المنطقة
             </div>
          </div>
          
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-2">
            {zones.map((zone, idx) => (
              <button
                key={zone.id}
                id={`tab-${zone.id}`}
                onClick={() => setCurrentZoneIndex(idx)}
                className={`shrink-0 px-5 py-2.5 rounded-2xl text-xs font-bold transition-all ${
                  idx === currentZoneIndex ? 'bg-black text-white shadow-lg' : 'bg-zinc-50 text-zinc-400'
                }`}
              >
                {zone.name}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-6 space-y-4">
        <AnimatePresence mode="wait">
          <motion.div 
            key={currentZone.id} 
            initial={{ opacity:0, x:20 }} 
            animate={{ opacity:1, x:0 }} 
            exit={{ opacity:0, x:-20 }}
            className="grid gap-3"
          >
            {currentZone.items.map((item) => (
              <div key={item.id} className={`bg-white p-5 rounded-[28px] border transition-all ${
                item.status === ItemStatus.PASS ? 'border-green-100 bg-green-50/20' :
                item.status === ItemStatus.FAIL ? 'border-red-100 bg-red-50/20' : 'border-zinc-100'
              } flex flex-col gap-4 shadow-sm`}>
                 <div className="flex justify-between items-start gap-4">
                    <span className="text-[15px] font-bold leading-tight flex-1">{item.label}</span>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => toggleItemStatus(item.id, ItemStatus.PASS)}
                        className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${
                          item.status === ItemStatus.PASS ? 'bg-green-500 text-white shadow-lg scale-110' : 'bg-zinc-50 text-zinc-300'
                        }`}
                      >
                        <CheckCircle2 className="w-5 h-5" />
                      </button>
                      <button 
                        onClick={() => toggleItemStatus(item.id, ItemStatus.FAIL)}
                        className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${
                          item.status === ItemStatus.FAIL ? 'bg-red-500 text-white shadow-lg scale-110' : 'bg-zinc-50 text-zinc-300'
                        }`}
                      >
                        <XCircle className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                  {item.status === ItemStatus.FAIL && (
                    <div className="p-3.5 bg-red-50 rounded-2xl text-[11px] font-bold text-red-600 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4" /> {item.reason}
                    </div>
                  )}
                </div>
              ))}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="fixed bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-zinc-50 via-zinc-50/80 to-transparent flex justify-center z-40">
        <button 
          onClick={() => setShowSummary(true)}
          className="max-w-2xl w-full py-4.5 bg-black text-white rounded-[24px] text-lg font-bold flex items-center justify-center gap-3 shadow-2xl hover:scale-[1.02] active:scale-[0.98] transition-all"
        >
          <Save className="w-5 h-5" />
          إنهاء المراجعة
        </button>
      </footer>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/40 backdrop-blur-sm">
             <motion.div 
               initial={{ opacity: 0, scale: 0.9 }}
               animate={{ opacity: 1, scale: 1 }}
               exit={{ opacity: 0, scale: 0.9 }}
               className="bg-white w-full max-w-md p-8 rounded-[40px] shadow-2xl space-y-6 text-right"
             >
                <div className="text-center">
                  <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Hammer className="w-10 h-10 text-red-500" />
                  </div>
                  <h3 className="text-2xl font-black">بلاغ عن عطل</h3>
                  <p className="text-zinc-500 text-sm">سيتم إرسال هذا التنبيه لقسم الصيانة فوراً</p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black uppercase text-zinc-400 mr-2">نوع العطل</label>
                    <input 
                      type="text" 
                      value={reasonText} 
                      onChange={e => setReasonText(e.target.value)}
                      placeholder="مثلاً: كسر في مقبض الباب..." 
                      className="w-full p-4 bg-zinc-50 rounded-2xl border border-zinc-100 outline-none font-bold focus:border-black transition-all"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black uppercase text-zinc-400 mr-2">التفاصيل</label>
                    <textarea 
                      value={descriptionText} 
                      onChange={e => setDescriptionText(e.target.value)}
                      placeholder="صف المشكلة بدقة..." 
                      className="w-full h-24 p-4 bg-zinc-50 rounded-2xl border border-zinc-100 outline-none resize-none font-medium focus:border-black transition-all"
                    />
                  </div>
                  <div className="relative group">
                    <div className={`w-full py-6 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition-all ${
                      selectedImage ? 'border-green-500 bg-green-50' : 'border-zinc-200 bg-zinc-50'
                    }`}>
                      {selectedImage ? (
                        <>
                          <img src={selectedImage} className="w-32 h-32 object-cover rounded-xl shadow-sm" alt="Preview" />
                          <span className="text-xs font-bold text-green-600">تم التقاط الصورة</span>
                        </>
                      ) : (
                        <>
                          <Camera className="w-6 h-6 text-zinc-300" />
                          <span className="text-xs font-bold text-zinc-400">إرفاق صورة العطل</span>
                        </>
                      )}
                    </div>
                    <input type="file" capture="environment" onChange={handleImageChange} className="absolute inset-0 opacity-0 cursor-pointer" title="إرفاق صورة" />
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <button onClick={submitFailReason} className="flex-[2] py-4 bg-black text-white rounded-2xl font-bold shadow-xl shadow-black/20">إرسال البلاغ</button>
                  <button onClick={() => setIsModalOpen(false)} className="flex-1 py-4 bg-zinc-100 text-zinc-500 rounded-2xl font-bold">تراجع</button>
                </div>
             </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
