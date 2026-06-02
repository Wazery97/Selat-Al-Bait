import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, signOut, signInAnonymously } from 'firebase/auth';
import { collection, onSnapshot, doc, setDoc, getDocs } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType, isFirestoreConfigured } from './lib/firebase';
import { LoginPage } from './components/LoginPage';
import { SupervisorDashboard } from './components/SupervisorDashboard';
import { MaintenanceDashboard } from './components/MaintenanceDashboard';
import { ManagerDashboard } from './components/ManagerDashboard';
import { ReceptionDashboard } from './components/ReceptionDashboard';
import { INITIAL_ROOMS, MOCK_USERS } from './constants';
import { User, UserRole, Room, AuditItem, GuestRequest } from './types';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    // Only check localStorage if Firebase is NOT configured
    if (!isFirestoreConfigured) {
      const saved = localStorage.getItem('audit_pro_user');
      return saved ? JSON.parse(saved) : null;
    }
    return null;
  });

  const [rooms, setRooms] = useState<Room[]>(() => {
    const saved = localStorage.getItem('audit_pro_rooms');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length < INITIAL_ROOMS.length) {
          const existingIds = new Set(parsed.map(r => r.id));
          const missing = INITIAL_ROOMS.filter(r => !existingIds.has(r.id));
          return [...parsed, ...missing].sort((a, b) => parseInt(a.number, 10) - parseInt(b.number, 10));
        }
        return parsed.sort((a, b) => parseInt(a.number, 10) - parseInt(b.number, 10));
      } catch (e) {
        return INITIAL_ROOMS;
      }
    }
    return INITIAL_ROOMS;
  });

  const [defects, setDefects] = useState<AuditItem[]>(() => {
    const saved = localStorage.getItem('audit_pro_defects');
    return saved ? JSON.parse(saved) : [];
  });

  const [guestRequests, setGuestRequests] = useState<GuestRequest[]>(() => {
    const saved = localStorage.getItem('audit_pro_guest_requests');
    return saved ? JSON.parse(saved) : [];
  });

  const [allUsers, setAllUsers] = useState<User[]>(MOCK_USERS);
  const [loading, setLoading] = useState(isFirestoreConfigured);
  const [isAuthReady, setIsAuthReady] = useState(!isFirestoreConfigured);
  const [syncStatus, setSyncStatus] = useState<'synced' | 'syncing' | 'error'>('synced');

  // Auth synchronization (Only if Firestore is configured)
  useEffect(() => {
    if (!isFirestoreConfigured) return;

    let unsubscribeUser: (() => void) | null = null;

    // First, ensure we have an anonymous session if not signed in
    const ensureAuth = async () => {
      if (!auth.currentUser) {
        try {
          await signInAnonymously(auth);
        } catch (err) {
          console.error('Initial anonymous sign-in error:', err);
        }
      }
    };
    ensureAuth();

    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      // Clean up previous user listener if any
      if (unsubscribeUser) {
        unsubscribeUser();
        unsubscribeUser = null;
      }

      if (firebaseUser) {
        setIsAuthReady(true);
        setLoading(true);
        const userRef = doc(db, 'users', firebaseUser.uid);
        unsubscribeUser = onSnapshot(userRef, (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            setCurrentUser({
              id: docSnap.id,
              name: data.name,
              username: data.username || '',
              role: data.role as UserRole,
              avatar: firebaseUser.photoURL || undefined
            });
          }
          setLoading(false);
        }, (error) => {
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
          setLoading(false);
        });
      } else {
        setCurrentUser(null);
        setIsAuthReady(false);
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeUser) unsubscribeUser();
    };
  }, []);

  // Sync Users from Firestore (Only if enabled and auth is ready)
  useEffect(() => {
    if (!isFirestoreConfigured || !isAuthReady || !auth.currentUser) return;

    let isMounted = true;
    console.log('Starting Users sync for user:', auth.currentUser.uid);

    const unsubscribe = onSnapshot(collection(db, 'users'), (snapshot) => {
      if (!isMounted) return;
      const usersData: User[] = [];
      const existingUsernames = new Set();
      snapshot.forEach(doc => {
        const data = doc.data();
        usersData.push({ id: doc.id, ...data } as User);
        if (data.username) existingUsernames.add(data.username);
      });
      
      if (usersData.length > 0) {
        setAllUsers(usersData);
      }

      // Seeding mock users if they don't exist
      MOCK_USERS.forEach(async (mUser) => {
        if (!existingUsernames.has(mUser.username) && auth.currentUser) {
          try {
            await setDoc(doc(db, 'users', mUser.id), {
              name: mUser.name,
              role: mUser.role,
              username: mUser.username,
              updatedAt: new Date().toISOString()
            });
          } catch (e) {
            console.error(`Seeding failed for user ${mUser.username}:`, e);
          }
        }
      });
    }, (error) => {
      console.error('Users sync error:', error);
      if (auth.currentUser) {
        handleFirestoreError(error, OperationType.LIST, 'users');
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [isAuthReady]);

  // Sync and Auth Synchronization handled above in combined logic

  // Persist to local storage as fallback/safety
  useEffect(() => {
    localStorage.setItem('audit_pro_rooms', JSON.stringify(rooms));
  }, [rooms]);

  useEffect(() => {
    localStorage.setItem('audit_pro_defects', JSON.stringify(defects));
  }, [defects]);

  useEffect(() => {
    localStorage.setItem('audit_pro_guest_requests', JSON.stringify(guestRequests));
  }, [guestRequests]);

  // Sync Rooms from Firestore (Only if enabled and auth is ready)
  useEffect(() => {
    if (!isFirestoreConfigured || !isAuthReady || !currentUser) return;

    let isMounted = true;
    console.log('Starting Rooms sync for user:', currentUser.name);
    setSyncStatus('syncing');
    const unsubscribe = onSnapshot(collection(db, 'rooms'), (snapshot) => {
      if (!isMounted) return;
      const roomData: Room[] = [];
      snapshot.forEach((doc) => roomData.push({ id: doc.id, ...doc.data() } as Room));
      
      const existingIds = new Set(roomData.map(r => r.id));
      const missingRooms = INITIAL_ROOMS.filter(r => !existingIds.has(r.id));
      
      if (missingRooms.length > 0) {
        console.log(`Seeding ${missingRooms.length} missing rooms to Firestore...`);
        missingRooms.forEach(async (room) => {
          if (auth.currentUser) {
            try {
              await setDoc(doc(db, 'rooms', room.id), room);
            } catch (e) {
              console.error('Seeding room failed:', e);
            }
          }
        });
        const combined = [...roomData, ...missingRooms];
        setRooms(combined.sort((a, b) => parseInt(a.number, 10) - parseInt(b.number, 10)));
      } else {
        setRooms(roomData.sort((a, b) => parseInt(a.number, 10) - parseInt(b.number, 10)));
      }
      setLoading(false);
      setSyncStatus('synced');
    }, (error) => {
      if (!isMounted) return;
      setSyncStatus('error');
      if (auth.currentUser) {
        console.error('Rooms sync error:', error);
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [isAuthReady, currentUser?.id]);

  // Sync Defects from Firestore (Only if enabled and auth is ready)
  useEffect(() => {
    if (!isFirestoreConfigured || !isAuthReady || !currentUser) return;

    let isMounted = true;
    console.log('Starting Defects sync for user:', currentUser.name);
    setSyncStatus('syncing');
    const unsubscribe = onSnapshot(collection(db, 'defects'), (snapshot) => {
      if (!isMounted) return;
      const defectData: AuditItem[] = [];
      snapshot.forEach((doc) => defectData.push({ id: doc.id, ...doc.data() } as AuditItem));
      setDefects(defectData);
      setSyncStatus('synced');
      console.log('Total defects synced:', defectData.length);
    }, (error) => {
      if (!isMounted) return;
      setSyncStatus('error');
      if (auth.currentUser) {
        console.error('Defects sync error:', error);
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [isAuthReady, currentUser?.id]);

  // Sync Guest Requests from Firestore
  useEffect(() => {
    if (!isFirestoreConfigured || !isAuthReady || !currentUser) return;

    let isMounted = true;
    console.log('Starting Guest Requests sync for user:', currentUser.name);
    setSyncStatus('syncing');
    const unsubscribe = onSnapshot(collection(db, 'guestRequests'), (snapshot) => {
      if (!isMounted) return;
      const requestsData: GuestRequest[] = [];
      snapshot.forEach((doc) => requestsData.push({ id: doc.id, ...doc.data() } as GuestRequest));
      setGuestRequests(requestsData);
      setSyncStatus('synced');
      console.log('Total guest requests synced:', requestsData.length);
    }, (error) => {
      if (!isMounted) return;
      setSyncStatus('error');
      console.error('Guest Requests sync error:', error);
      if (auth.currentUser) {
        handleFirestoreError(error, OperationType.LIST, 'guestRequests');
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [isAuthReady, currentUser?.id]);

  // Update Firestore when local state changes
  const addRoom = async (room: Room) => {
    setRooms(prev => [...prev, room].sort((a, b) => parseInt(a.number, 10) - parseInt(b.number, 10)));
    if (isFirestoreConfigured) {
      try {
        await setDoc(doc(db, 'rooms', room.id), room);
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `rooms/${room.id}`);
      }
    }
  };

  const deleteRoom = async (roomId: string) => {
    setRooms(prev => prev.filter(r => r.id !== roomId));
    if (isFirestoreConfigured) {
      try {
        const { deleteDoc } = await import('firebase/firestore');
        await deleteDoc(doc(db, 'rooms', roomId));
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `rooms/${roomId}`);
      }
    }
  };

  const updateRoom = async (room: Room) => {
    // Optimistic update
    setRooms(prev => prev.map(r => r.id === room.id ? room : r));

    if (isFirestoreConfigured) {
      try {
        await setDoc(doc(db, 'rooms', room.id), room);
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `rooms/${room.id}`);
      }
    }
  };

  const addDefects = async (newDefects: AuditItem[]) => {
    console.log('Attempting to add defects:', newDefects.length);
    // Optimistic update
    setDefects(prev => [...prev, ...newDefects]);

    if (isFirestoreConfigured) {
      for (const defect of newDefects) {
        try {
          await setDoc(doc(db, 'defects', defect.id), defect);
          console.log(`Defect ${defect.id} written successfully`);
        } catch (e) {
          console.error(`Failed to write defect ${defect.id}:`, e);
          handleFirestoreError(e, OperationType.WRITE, `defects/${defect.id}`);
        }
      }
    }
  };

  const updateDefect = async (defect: AuditItem) => {
    // Optimistic update
    setDefects(prev => prev.map(d => d.id === defect.id ? defect : d));

    if (isFirestoreConfigured) {
      try {
        await setDoc(doc(db, 'defects', defect.id), defect);
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `defects/${defect.id}`);
      }
    }
  };

  const addGuestRequest = async (request: GuestRequest) => {
    setGuestRequests(prev => [request, ...prev]);
    if (isFirestoreConfigured) {
      try {
        await setDoc(doc(db, 'guestRequests', request.id), request);
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `guestRequests/${request.id}`);
      }
    }
  };

  const updateGuestRequest = async (request: GuestRequest) => {
    setGuestRequests(prev => prev.map(r => r.id === request.id ? request : r));
    if (isFirestoreConfigured) {
      try {
        await setDoc(doc(db, 'guestRequests', request.id), request);
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `guestRequests/${request.id}`);
      }
    }
  };

  const refreshData = async () => {
    if (!isFirestoreConfigured || !isAuthReady) return;
    setLoading(true);
    try {
      const [roomsSnap, defectsSnap] = await Promise.all([
        getDocs(collection(db, 'rooms')),
        getDocs(collection(db, 'defects'))
      ]);
      
      const roomData: Room[] = [];
      roomsSnap.forEach((doc) => roomData.push({ id: doc.id, ...doc.data() } as Room));
      setRooms(roomData.sort((a, b) => parseInt(a.number, 10) - parseInt(b.number, 10)));

      const defectData: AuditItem[] = [];
      defectsSnap.forEach((doc) => defectData.push({ id: doc.id, ...doc.data() } as AuditItem));
      setDefects(defectData);
    } catch (e) {
      console.error('Manual refresh failed:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    if (isFirestoreConfigured) {
      await signOut(auth);
    }
    setCurrentUser(null);
    localStorage.removeItem('audit_pro_user');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white" dir="rtl">
        <div className="flex flex-col items-center gap-6">
          <div className="w-16 h-16 border-4 border-black border-t-transparent rounded-full animate-spin" />
          <p className="font-black text-xl">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginPage onLogin={(user) => {
      // Logic for explicit role selection if needed, or just standard login
      localStorage.setItem(`audit_pro_role_${user.id}`, user.role);
      setCurrentUser(user);
    }} />;
  }

  const setRoomsWrapped = (updater: any) => {
    // This is a bridge for the legacy useState pattern used in dashboards
    const newRooms = typeof updater === 'function' ? updater(rooms) : updater;
    // In a real app, we'd update specific rooms. Here we sync back to Firestore for any changes.
    // Dashboard components already call setRooms with the whole list sometimes
    // Better to provide specific update functions to dashboards
  };

  return (
    <div className="min-h-screen bg-neutral-50 font-sans selection:bg-black selection:text-white overflow-x-hidden" dir="rtl">
      {/* Real-time Status Indicator */}
      {isFirestoreConfigured && (
        <div className="fixed bottom-6 left-6 z-[200] flex items-center gap-2 px-3 py-1.5 bg-black/80 backdrop-blur-md rounded-full border border-white/10 shadow-2xl pointer-events-auto cursor-help group">
          <div className={`w-2 h-2 rounded-full ${
            syncStatus === 'synced' ? 'bg-green-500' : 
            syncStatus === 'syncing' ? 'bg-blue-500 animate-pulse' : 'bg-red-500 animate-bounce'
          }`} />
          <span className="text-[10px] font-black text-white/70 uppercase tracking-widest">
            {syncStatus === 'synced' ? 'مزامنة مباشرة' : 
             syncStatus === 'syncing' ? 'جاري المزامنة...' : 'فشل الاتصال'}
          </span>
          <div className="absolute bottom-full left-0 mb-2 w-48 bg-black text-white p-2 rounded-lg text-[10px] invisible group-hover:visible opacity-0 group-hover:opacity-100 transition-all">
            {syncStatus === 'synced' ? 'نظامك مرتبط بقاعدة البيانات السحابية وهو محدث الآن.' : 
             syncStatus === 'syncing' ? 'يتم سحب التحديثات الجديدة من السحابة.' : 'تأكد من اتصالك بالإنترنت، هناك مشكلة في المزامنة.'}
          </div>
        </div>
      )}
      {!isFirestoreConfigured && (
        <div className="fixed bottom-6 left-6 z-[200] flex items-center gap-2 px-3 py-1.5 bg-amber-500/90 backdrop-blur-md rounded-full border border-white/10 shadow-2xl pointer-events-none">
          <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
          <span className="text-[10px] font-black text-white uppercase tracking-widest">Offline Mode</span>
        </div>
      )}

      {currentUser.role === UserRole.ADMIN || currentUser.role === UserRole.MANAGER ? (
        <ManagerDashboard 
          user={currentUser} 
          allUsers={allUsers}
          rooms={rooms} 
          defects={defects}
          onUpdateDefect={updateDefect}
          onLogout={handleLogout} 
          onRefresh={refreshData}
        />
      ) : currentUser.role === UserRole.MAINTENANCE ? (
        <MaintenanceDashboard 
          user={currentUser} 
          rooms={rooms}
          defects={defects} 
          onUpdateDefect={updateDefect}
          onUpdateRoom={updateRoom}
          guestRequests={guestRequests}
          onUpdateGuestRequest={updateGuestRequest}
          onLogout={handleLogout} 
          onRefresh={refreshData}
        />
      ) : (currentUser.role === UserRole.RECEPTION || currentUser.role === UserRole.RESERVATIONS) ? (
        <ReceptionDashboard 
          user={currentUser} 
          rooms={rooms}
          onUpdateRoom={updateRoom}
          onAddRoom={addRoom}
          onDeleteRoom={deleteRoom}
          guestRequests={guestRequests}
          onAddGuestRequest={addGuestRequest}
          onUpdateGuestRequest={updateGuestRequest}
          onLogout={handleLogout} 
          onRefresh={refreshData}
        />
      ) : (
        <SupervisorDashboard 
          user={currentUser} 
          rooms={rooms} 
          onUpdateRoom={updateRoom}
          defects={defects}
          onAddDefects={addDefects}
          guestRequests={guestRequests}
          onUpdateGuestRequest={updateGuestRequest}
          onLogout={handleLogout} 
          onRefresh={refreshData}
        />
      )}

      {/* Global Helper Styles */}
      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
        .animate-shake { animation: shake 0.2s ease-in-out 0s 2; }
      `}</style>
    </div>
  );
}
