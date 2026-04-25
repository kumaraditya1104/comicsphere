'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, LogOut, BookOpen, User, Trash2 } from 'lucide-react';
import { auth, db } from '@/lib/firebase';
import { collection, query, where, onSnapshot, orderBy, doc, deleteDoc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';

export default function ProfileModal({ isOpen, onClose, currentUser }) {
  const [userComics, setUserComics] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isOpen || !currentUser) return;

    const q = query(
      collection(db, 'comics'),
      where('creatorId', '==', currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsub = onSnapshot(q, (snap) => {
      setUserComics(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    }, (err) => {
      console.error("Error fetching user comics:", err);
      setLoading(false);
    });

    return () => unsub();
  }, [isOpen, currentUser]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      onClose();
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  const handleDelete = async (comicId, e) => {
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this comic?")) {
      try {
        await deleteDoc(doc(db, 'comics', comicId));
      } catch (err) {
        console.error("Error deleting comic:", err);
      }
    }
  };

  if (!isOpen || !currentUser) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[120] flex items-center justify-end bg-black/60 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="bg-[#f1f1f0] h-full w-full max-w-md border-l border-gray-300 shadow-2xl p-6 md:p-10 overflow-y-auto font-sans"
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        >
          {/* Header */}
          <div className="flex justify-between items-center mb-8 md:mb-12">
            <h2 className="text-2xl md:text-4xl font-serif uppercase tracking-widest">My Account</h2>
            <button onClick={onClose} className="p-2 text-black hover:text-gray-500 transition-colors">
              <X size={24} strokeWidth={1} />
            </button>
          </div>

          {/* Profile Section */}
          <div className="flex items-center gap-6 p-6 border border-gray-300 bg-white mb-12 shadow-sm">
            <div className="w-20 h-20 border border-gray-200 bg-gray-100 overflow-hidden shrink-0">
              {currentUser.photoURL ? (
                <img src={currentUser.photoURL} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gray-100 text-gray-400">
                  <User size={32} strokeWidth={1} />
                </div>
              )}
            </div>
            <div className="overflow-hidden">
              <h3 className="font-serif uppercase text-2xl truncate tracking-widest">{currentUser.displayName || 'Anonymous'}</h3>
              <p className="text-xs text-gray-500 truncate mb-3 tracking-widest">{currentUser.email}</p>
              <div className="bg-black text-white text-[10px] uppercase px-3 py-1 inline-block tracking-widest">
                Creator
              </div>
            </div>
          </div>

          {/* Uploads Section */}
          <div className="mb-10">
            <div className="flex justify-between items-end mb-6 border-b border-gray-300 pb-3">
              <h4 className="font-serif uppercase tracking-widest text-lg flex items-center gap-2">
                <BookOpen size={20} strokeWidth={1} /> My Uploads
              </h4>
              <span className="text-xs text-gray-500 uppercase tracking-widest">{userComics.length} comics</span>
            </div>

            {loading ? (
              <div className="flex justify-center p-10">
                <div className="w-8 h-8 border-2 border-black border-t-transparent rounded-full animate-spin" />
              </div>
            ) : userComics.length === 0 ? (
              <div className="text-center py-10 bg-white border border-gray-200">
                <p className="text-xs uppercase text-gray-500 tracking-widest">No comics uploaded yet.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {userComics.map(comic => (
                  <div key={comic.id} className="relative flex gap-4 p-3 bg-white border border-gray-200 hover:border-gray-400 transition-colors cursor-pointer shadow-sm group">
                    <div className="w-16 aspect-[3/4] bg-gray-100 overflow-hidden shrink-0">
                      <img src={comic.coverImage} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex flex-col justify-center overflow-hidden flex-1 pr-8">
                      <h5 className="font-serif uppercase text-sm truncate tracking-widest mb-1">{comic.title}</h5>
                      <p className="text-[10px] text-gray-400 uppercase tracking-widest">
                        {comic.views} views • {comic.likes} likes
                      </p>
                    </div>
                    <button 
                      onClick={(e) => handleDelete(comic.id, e)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-full opacity-0 group-hover:opacity-100 transition-all"
                      title="Delete Comic"
                    >
                      <Trash2 size={18} strokeWidth={1.5} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="mt-auto">
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-3 bg-red-50 text-red-600 py-4 font-serif text-sm uppercase tracking-widest hover:bg-red-100 transition-colors"
            >
              <LogOut size={18} strokeWidth={1} /> Logout
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
