import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  LogIn, 
  User as UserIcon, 
  AlertCircle, 
  Loader2, 
  Shield, 
  Search, 
  UserCheck, 
  Wrench, 
  Bell, 
  Calendar, 
  Settings 
} from 'lucide-react';
import { User } from '../types';
import { MOCK_USERS } from '../constants';
import { Logo } from './Logo';
import { isFirestoreConfigured, db, auth } from '../lib/firebase';
import { collection, query, where, getDocs, setDoc, doc } from 'firebase/firestore';

interface LoginPageProps {
  onLogin: (user: User) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      if (isFirestoreConfigured) {
        const selectedUser = MOCK_USERS.find(u => u.username === username.toLowerCase());
        if (selectedUser && auth.currentUser) {
          // Associate the current Firebase UID with this role/profile
          await setDoc(doc(db, 'users', auth.currentUser.uid), {
            name: selectedUser.name,
            role: selectedUser.role,
            username: selectedUser.username,
            updatedAt: new Date().toISOString()
          });
          
          onLogin({
            ...selectedUser,
            id: auth.currentUser.uid // Use the real Firebase UID
          });
          return;
        }

        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('username', '==', username.toLowerCase()));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
          const userData = querySnapshot.docs[0].data() as User;
          // Check password (In real apps, use a proper auth system)
          const storedPassword = (userData as any).password;
          if (storedPassword === password) {
            const userToLogin = { ...userData, id: querySnapshot.docs[0].id };
            
            // Sync to the current anonymous UID so App.tsx picks it up
            if (auth.currentUser) {
              try {
                await setDoc(doc(db, 'users', auth.currentUser.uid), {
                  name: userToLogin.name,
                  username: userToLogin.username,
                  role: userToLogin.role,
                  updatedAt: new Date().toISOString()
                });
              } catch (syncErr) {
                console.error('Profile sync error:', syncErr);
              }
            }
            
            onLogin(userToLogin);
            return;
          }
        }
      }

      // Fallback to MOCK_USERS
      const user = MOCK_USERS.find(u => u.username === username.toLowerCase());
      if (user && password === '123') {
        // Even in fallback, try to sync to Firestore if configured
        if (isFirestoreConfigured && auth.currentUser) {
          try {
            await setDoc(doc(db, 'users', auth.currentUser.uid), {
              name: user.name,
              username: user.username,
              role: user.role,
              updatedAt: new Date().toISOString()
            });
          } catch (syncErr) {
            console.error('Fallback profile sync error:', syncErr);
          }
        }
        onLogin(user);
      } else {
        setError('اسم المستخدم أو كلمة المرور غير صحيحة');
      }
    } catch (err) {
      console.error(err);
      setError('حدث خطأ أثناء محاولة تسجيل الدخول');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLogin = async (targetUsername: string) => {
    setError('');
    setIsLoading(true);

    try {
      const selectedUser = MOCK_USERS.find(u => u.username === targetUsername);
      if (!selectedUser) {
        throw new Error('User not found in Mock Users list');
      }

      if (isFirestoreConfigured && auth.currentUser) {
        // Associate the current Firebase UID with this role/profile
        await setDoc(doc(db, 'users', auth.currentUser.uid), {
          name: selectedUser.name,
          role: selectedUser.role,
          username: selectedUser.username,
          updatedAt: new Date().toISOString()
        });
        
        onLogin({
          ...selectedUser,
          id: auth.currentUser.uid // Use the real Firebase UID
        });
        return;
      }

      // Fallback to direct state update
      onLogin(selectedUser);
    } catch (err) {
      console.error(err);
      setError('حدث خطأ أثناء محاولة تسجيل الدخول السريع');
    } finally {
      setIsLoading(false);
    }
  };

  const quickRoles = [
    { username: 'manager', label: 'مدير الفندق', desc: 'التقارير والغرف', color: 'border-zinc-200 hover:border-black hover:bg-zinc-50 bg-white text-zinc-900', icon: Shield },
    { username: 'supervisor', label: 'مشرف الجودة', desc: 'تدقيق وتفتيش الغرف', color: 'border-purple-100 hover:border-purple-400 hover:bg-purple-50/20 bg-white text-purple-950', icon: UserCheck },
    { username: 'controller', label: 'مراقب الجودة', desc: 'متابعة البلاغات والتقارير', color: 'border-blue-100 hover:border-blue-400 hover:bg-blue-50/20 bg-white text-blue-950', icon: Search },
    { username: 'maintenance', label: 'فني الصيانة', desc: 'إصلاح وضبط الأعطال', color: 'border-amber-100 hover:border-amber-400 hover:bg-amber-50/20 bg-white text-amber-950', icon: Wrench },
    { username: 'reception', label: 'موظف الاستقبال', desc: 'التسكين وطلبات النزلاء', color: 'border-emerald-100 hover:border-emerald-400 hover:bg-emerald-50/20 bg-white text-emerald-950', icon: Bell },
    { username: 'reserva', label: 'مسؤول الحجوزات', desc: 'الحجوزات واستعلام الغرف', color: 'border-rose-100 hover:border-rose-400 hover:bg-rose-50/20 bg-white text-rose-950', icon: Calendar },
  ];

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col items-center justify-center p-6 selection:bg-black selection:text-white" dir="rtl">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-xl w-full space-y-8 bg-white p-8 sm:p-10 rounded-[40px] border border-zinc-150 shadow-xl shadow-zinc-200/50"
      >
        {/* Header / Logo */}
        <div className="text-center space-y-4">
          {!isFirestoreConfigured && (
            <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-center gap-3 text-amber-700 text-[11px] font-bold">
              <Settings className="w-5 h-5 shrink-0" />
              <span>نظام قاعدة البيانات غير مربوط حالياً. يرجى تفعيل Firebase من الإعدادات للمتابعة.</span>
            </div>
          )}
          <div className="w-28 h-28 mx-auto">
            <Logo />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-zinc-900">فندق صلة البيت</h1>
            <p className="text-zinc-500 font-bold text-sm mt-1">نظام إدارة الجودة والتدقيق الذكي</p>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-50 text-red-600 rounded-2xl text-xs font-black flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {/* Quick Login Section (Requested feature) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
            <span className="text-xs font-black text-zinc-800">الدخول السريع بحساب تجريبي 🛎️</span>
            <span className="text-[10px] font-bold text-zinc-400">اضغط على أي دور للمتابعة فوراً</span>
          </div>
          
          <div className="grid grid-cols-2 gap-2.5">
            {quickRoles.map((role) => {
              const IconComp = role.icon;
              return (
                <button
                  key={role.username}
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleQuickLogin(role.username)}
                  className={`p-3.5 border rounded-2xl text-right transition-all flex items-start gap-3 group relative cursor-pointer disabled:opacity-50 ${role.color}`}
                >
                  <div className="p-2 rounded-xl bg-zinc-50 border border-zinc-100 group-hover:bg-white transition-colors shrink-0">
                    <IconComp className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5 min-w-0">
                    <h3 className="font-black text-xs text-zinc-900 group-hover:text-black">{role.label}</h3>
                    <p className="text-[10px] font-bold text-zinc-400 truncate">{role.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative flex items-center justify-center my-6">
          <div className="absolute inset-0 flex items-center" aria-hidden="true">
            <div className="w-full border-t border-zinc-100"></div>
          </div>
          <span className="relative px-4 bg-white text-[10px] font-black text-zinc-400 uppercase tracking-widest">أو تسجيل الدخول اليدوي</span>
        </div>

        {/* Manual Login Form */}
        <div>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-3">
              <div className="relative group">
                <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-zinc-400 group-focus-within:text-black transition-colors">
                  <UserIcon className="w-5 h-5" />
                </div>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="اسم المستخدم (مثال: admin, reception)"
                  className="w-full py-4 pr-12 pl-4 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs font-black focus:outline-none focus:ring-4 focus:ring-black/5 focus:border-black transition-all outline-none"
                />
              </div>
              
              <div className="relative group">
                <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-zinc-400 group-focus-within:text-black transition-colors">
                  <LogIn className="w-5 h-5" />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="كلمة المرور"
                  className="w-full py-4 pr-12 pl-4 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs font-black focus:outline-none focus:ring-4 focus:ring-black/5 focus:border-black transition-all outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-4.5 bg-black text-white rounded-2xl text-sm font-black flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50 cursor-pointer shadow-lg shadow-black/10"
            >
              {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'دخول النظام 🔐'}
            </button>
          </form>
        </div>

        {/* Details Toggle / Help */}
        <div className="flex flex-col items-center">
          <button 
            type="button"
            onClick={() => setShowHelp(!showHelp)}
            className="text-[10px] font-black text-zinc-400 hover:text-zinc-600 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <AlertCircle className="w-3.5 h-3.5" />
            استعراض بيانات الدخول الافتراضية
          </button>
          
          {showHelp && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 w-full bg-zinc-50 p-4 rounded-3xl border border-zinc-100 space-y-2 text-[10px]"
            >
              <p className="font-bold text-zinc-500 text-center mb-1 italic">كلمة المرور الافتراضية لجميع الحسابات هي: 123</p>
              <div className="grid grid-cols-2 gap-2 text-zinc-650">
                <div className="bg-white p-2 rounded-xl border border-zinc-100 font-bold flex justify-between">
                  <span>مدير:</span> <span className="font-mono bg-zinc-50 px-1.5 rounded">admin</span>
                </div>
                <div className="bg-white p-2 rounded-xl border border-zinc-100 font-bold flex justify-between">
                  <span>مراقب:</span> <span className="font-mono bg-zinc-50 px-1.5 rounded">controller</span>
                </div>
                <div className="bg-white p-2 rounded-xl border border-zinc-100 font-bold flex justify-between">
                  <span>مشرف:</span> <span className="font-mono bg-zinc-50 px-1.5 rounded">supervisor</span>
                </div>
                <div className="bg-white p-2 rounded-xl border border-zinc-100 font-bold flex justify-between">
                  <span>صيانة:</span> <span className="font-mono bg-zinc-50 px-1.5 rounded">maintenance</span>
                </div>
                <div className="bg-white p-2 rounded-xl border border-zinc-100 font-bold flex justify-between">
                  <span>استقبال:</span> <span className="font-mono bg-zinc-50 px-1.5 rounded">reception</span>
                </div>
                <div className="bg-white p-2 rounded-xl border border-zinc-100 font-bold flex justify-between">
                  <span>حجوزات:</span> <span className="font-mono bg-zinc-50 px-1.5 rounded text-xs select-all">reserva</span>
                </div>
              </div>
            </motion.div>
          )}
        </div>

        <div className="text-center">
          <p className="text-[10px] font-black text-zinc-300 uppercase tracking-widest">Powered by AuditPro v4.0</p>
        </div>
      </motion.div>
    </div>
  );
};
