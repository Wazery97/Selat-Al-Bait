import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  UserPlus, 
  Trash2, 
  Shield, 
  User as UserIcon, 
  X, 
  Check,
  AlertCircle,
  Settings,
  Hotel,
  RefreshCw
} from 'lucide-react';
import { collection, query, onSnapshot, doc, setDoc, deleteDoc, getDocs, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, isFirestoreConfigured } from '../lib/firebase';
import { User, UserRole, Room } from '../types';
import { MOCK_USERS, INITIAL_ROOMS } from '../constants';

interface SystemSettingsProps {
  onClose: () => void;
}

export const SystemSettings: React.FC<SystemSettingsProps> = ({ onClose }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [loading, setLoading] = useState(isFirestoreConfigured);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'users' | 'rooms'>('users');

  // Form State
  const [newUser, setNewUser] = useState({
    name: '',
    username: '',
    password: '',
    role: UserRole.QUALITY_SUPERVISOR
  });

  useEffect(() => {
    if (!isFirestoreConfigured) {
      setUsers(MOCK_USERS);
      setLoading(false);
      return;
    }

    const q = query(collection(db, 'users'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const userData: User[] = [];
      snapshot.forEach((doc) => {
        userData.push({ id: doc.id, ...doc.data() } as User);
      });
      setUsers(userData);
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'users');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUser.name || !newUser.username || !newUser.password) {
      setError('يرجى ملء جميع الحقول');
      return;
    }

    if (users.some(u => u.username === newUser.username)) {
      setError('اسم المستخدم موجود مسبقاً');
      return;
    }

    setLoading(true);
    try {
      const id = doc(collection(db, 'users')).id;
      const userToAdd = {
        id,
        name: newUser.name,
        username: newUser.username,
        password: newUser.password,
        role: newUser.role,
        updatedAt: new Date().toISOString()
      };

      if (isFirestoreConfigured) {
        await setDoc(doc(db, 'users', id), userToAdd);
      } else {
        setUsers(prev => [...prev, userToAdd]);
      }

      setIsAdding(false);
      setNewUser({ name: '', username: '', password: '', role: UserRole.QUALITY_SUPERVISOR });
      setError(null);
    } catch (err) {
      console.error(err);
      setError('فشل إنشاء المستخدم');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا المستخدم؟')) return;

    try {
      if (isFirestoreConfigured) {
        await deleteDoc(doc(db, 'users', userId));
      } else {
        setUsers(prev => prev.filter(u => u.id !== userId));
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${userId}`);
    }
  };

  const handleInitializeRooms = async () => {
    if (!isFirestoreConfigured) {
      alert('قاعدة البيانات غير مفعلة');
      return;
    }

    if (!window.confirm('سيتم إنشاء الغرف الافتراضية في النظام. هل أنت متأكد؟')) return;

    setLoading(true);
    try {
      const batch = writeBatch(db);
      INITIAL_ROOMS.forEach(room => {
        const roomDoc = doc(db, 'rooms', room.id);
        batch.set(roomDoc, room);
      });
      await batch.commit();
      alert('تم تهيئة الغرف بنجاح');
    } catch (err) {
      console.error(err);
      alert('فشل تهيئة الغرف');
    } finally {
      setLoading(false);
    }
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

  return (
    <div className="fixed inset-0 z-[150] bg-white overflow-y-auto no-scrollbar pt-20" dir="rtl">
      <header className="fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-md border-b border-zinc-100 p-6 flex justify-between items-center z-10">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-black rounded-2xl flex items-center justify-center text-white">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-black">إعدادات النظام (مدير)</h2>
            <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest">إدارة الموظفين والبيانات الأساسية</p>
          </div>
        </div>
        <button 
          onClick={onClose}
          className="w-12 h-12 flex items-center justify-center bg-zinc-50 rounded-2xl hover:bg-zinc-100 transition-all"
        >
          <X className="w-6 h-6" />
        </button>
      </header>

      <main className="max-w-4xl mx-auto p-6 space-y-10 pb-32">
        {/* Navigation Tabs */}
        <div className="flex bg-zinc-50 p-2 rounded-2xl border border-zinc-100 gap-2">
          <button 
            onClick={() => setTab('users')}
            className={`flex-1 py-4 px-6 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${tab === 'users' ? 'bg-white shadow-sm text-black' : 'text-zinc-400 hover:text-zinc-600'}`}
          >
            <UserIcon className="w-5 h-5" />
            إدارة الموظفين
          </button>
          <button 
            onClick={() => setTab('rooms')}
            className={`flex-1 py-4 px-6 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${tab === 'rooms' ? 'bg-white shadow-sm text-black' : 'text-zinc-400 hover:text-zinc-600'}`}
          >
            <Hotel className="w-5 h-5" />
            إدارة الغرف
          </button>
        </div>

        {tab === 'users' ? (
          <div className="space-y-10">
            {/* User Statistics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
               {[
                 { label: 'إجمالي المستخدمين', value: users.length, icon: UserIcon },
                 { label: 'مديرين', value: users.filter(u => u.role === UserRole.ADMIN || u.role === UserRole.MANAGER).length, icon: Shield },
                 { label: 'رقابة', value: users.filter(u => u.role === UserRole.QUALITY_CONTROLLER || u.role === UserRole.QUALITY_SUPERVISOR).length, icon: Check },
                 { label: 'صيانة', value: users.filter(u => u.role === UserRole.MAINTENANCE).length, icon: AlertCircle },
               ].map((stat, i) => (
                 <div key={i} className="bg-zinc-50 p-6 rounded-3xl border border-zinc-100">
                   <stat.icon className="w-5 h-5 text-zinc-400 mb-2" />
                   <div className="text-2xl font-black text-zinc-900">{stat.value}</div>
                   <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">{stat.label}</div>
                 </div>
               ))}
            </div>

            {/* Add User Section */}
            {!isAdding ? (
              <button 
                onClick={() => setIsAdding(true)}
                className="w-full py-6 bg-zinc-900 text-white rounded-[32px] font-black flex items-center justify-center gap-3 shadow-xl shadow-black/10 hover:bg-black transition-all"
              >
                <UserPlus className="w-6 h-6" />
                إضافة مستخدم جديد
              </button>
            ) : (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white p-8 rounded-[40px] border-4 border-zinc-950 shadow-2xl relative"
              >
                <button 
                  onClick={() => setIsAdding(false)}
                  className="absolute top-6 left-6 p-2 bg-zinc-50 rounded-xl"
                >
                  <X className="w-4 h-4" />
                </button>
                <h3 className="text-xl font-black mb-8 flex items-center gap-3">
                   <UserPlus className="w-6 h-6 text-blue-500" />
                   بيانات الموظف الجديد
                </h3>
                
                <form onSubmit={handleCreateUser} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-black text-zinc-400 uppercase tracking-widest mr-2">الاسم بالكامل</label>
                    <input 
                      type="text"
                      required
                      value={newUser.name}
                      onChange={e => setNewUser({...newUser, name: e.target.value})}
                      className="w-full p-5 bg-zinc-50 border border-zinc-100 rounded-2xl font-bold focus:ring-4 focus:ring-zinc-100 transition-all italic"
                      placeholder="مثال: محمد الوزيري"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-black text-zinc-400 uppercase tracking-widest mr-2">اسم المستخدم</label>
                    <input 
                      type="text"
                      required
                      value={newUser.username}
                      onChange={e => setNewUser({...newUser, username: e.target.value})}
                      className="w-full p-5 bg-zinc-50 border border-zinc-100 rounded-2xl font-bold focus:ring-4 focus:ring-zinc-100 transition-all font-mono"
                      placeholder="wazery_admin"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-black text-zinc-400 uppercase tracking-widest mr-2">كلمة المرور</label>
                    <input 
                      type="password"
                      required
                      value={newUser.password}
                      onChange={e => setNewUser({...newUser, password: e.target.value})}
                      className="w-full p-5 bg-zinc-50 border border-zinc-100 rounded-2xl font-bold focus:ring-4 focus:ring-zinc-100 transition-all"
                      placeholder="••••••••"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-black text-zinc-400 uppercase tracking-widest mr-2">الصلاحية الوظيفية</label>
                    <select 
                      value={newUser.role}
                      onChange={e => setNewUser({...newUser, role: e.target.value as UserRole})}
                      className="w-full p-5 bg-zinc-50 border border-zinc-100 rounded-2xl font-black appearance-none focus:ring-4 focus:ring-zinc-100 transition-all"
                    >
                      <option value={UserRole.ADMIN}>مدير النظام (Admin)</option>
                      <option value={UserRole.MANAGER}>مدير الفندق (Manager)</option>
                      <option value={UserRole.QUALITY_CONTROLLER}>مراقب الجودة (Controller)</option>
                      <option value={UserRole.QUALITY_SUPERVISOR}>مشرف الجودة (Supervisor)</option>
                      <option value={UserRole.MAINTENANCE}>فني صيانة (Maintenance)</option>
                    </select>
                  </div>

                  {error && (
                    <div className="md:col-span-2 p-4 bg-red-50 text-red-600 rounded-2xl text-xs font-bold flex items-center gap-2">
                      <AlertCircle className="w-4 h-4" />
                      {error}
                    </div>
                  )}

                  <button 
                    type="submit"
                    disabled={loading}
                    className="md:col-span-2 w-full py-5 bg-zinc-950 text-white rounded-2xl font-black text-lg hover:bg-black transition-all disabled:opacity-50"
                  >
                    {loading ? 'جاري الحفظ...' : 'تأكيد إنشاء الحساب'}
                  </button>
                </form>
              </motion.div>
            )}

            {/* Users Table */}
            <section className="space-y-6">
              <div className="flex items-center gap-3">
                <Shield className="w-6 h-6 text-zinc-400" />
                <h3 className="text-xl font-black">قائمة الموظفين الحاليين</h3>
              </div>
              <div className="bg-white rounded-[40px] border border-zinc-100 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-right">
                    <thead className="bg-zinc-50 border-b border-zinc-100 text-[10px] font-black uppercase text-zinc-400 tracking-widest">
                      <tr>
                        <th className="px-8 py-5">الموظف</th>
                        <th className="px-8 py-5">اسم المستخدم</th>
                        <th className="px-8 py-5">الصلاحية</th>
                        <th className="px-8 py-5">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 italic">
                      {users.map((userItem) => (
                        <tr key={userItem.id} className="hover:bg-zinc-50 transition-colors">
                          <td className="px-8 py-5">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center text-zinc-500 font-black">
                                {userItem.name.charAt(0)}
                              </div>
                              <span className="font-bold text-zinc-900">{userItem.name}</span>
                            </div>
                          </td>
                          <td className="px-8 py-5 text-zinc-500 font-mono text-sm">{userItem.username}</td>
                          <td className="px-8 py-5">
                            <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest ${
                              userItem.role === UserRole.ADMIN ? 'bg-red-50 text-red-600' :
                              userItem.role === UserRole.MANAGER ? 'bg-purple-50 text-purple-600' :
                              userItem.role === UserRole.QUALITY_CONTROLLER ? 'bg-blue-50 text-blue-600' :
                              'bg-zinc-100 text-zinc-400'
                            }`}>
                              {getRoleLabel(userItem.role)}
                            </span>
                          </td>
                          <td className="px-8 py-5">
                            <button 
                              onClick={() => handleDeleteUser(userItem.id)}
                              className="p-2 text-zinc-300 hover:text-red-500 transition-colors"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="bg-amber-50 p-8 rounded-[40px] border border-amber-100">
               <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-amber-500 rounded-2xl flex items-center justify-center text-white shrink-0">
                    <Hotel className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-amber-900 mb-2">تهيئة بيانات الفندق</h3>
                    <p className="text-sm font-medium text-amber-700 leading-relaxed italic">
                      إذا كان النظام جديداً، يمكنك إضافة قائمة الغرف الافتراضية (501، 502، إلخ) بضغطة زر واحدة لبدء العمل فوراً.
                    </p>
                  </div>
               </div>
               
               <div className="mt-8">
                 <button 
                   onClick={handleInitializeRooms}
                   disabled={loading}
                   className="w-full py-6 bg-amber-600 text-white rounded-[32px] font-black flex items-center justify-center gap-3 shadow-xl shadow-amber-900/10 hover:bg-amber-700 transition-all disabled:opacity-50"
                 >
                   <RefreshCw className={`w-6 h-6 ${loading ? 'animate-spin' : ''}`} />
                   تنشيط قائمة الغرف في قاعدة البيانات
                 </button>
               </div>
            </div>

            <div className="bg-zinc-50 p-8 rounded-[40px] border border-zinc-100 text-center">
              <p className="text-zinc-500 font-bold italic mb-2">هل تريد تعديل أرقام الغرف؟</p>
              <p className="text-xs text-zinc-400">قريباً ستتمكن من إضافة وحذف غرف محددة يدوياً.</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
