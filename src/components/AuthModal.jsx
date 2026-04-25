'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { auth, db } from '@/lib/firebase';
import { GoogleAuthProvider, signInWithPopup, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';

export default function AuthModal({ isOpen, onClose, onAuth }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    setError('');
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      await setDoc(doc(db, 'users', user.uid), {
        name: user.displayName,
        email: user.email,
        photoURL: user.photoURL,
        createdAt: new Date(),
        channelName: `${user.displayName?.split(' ')[0] || 'User'} Comics`
      }, { merge: true });
      onAuth(user);
      onClose();
    } catch (e) {
      console.error('Google login error', e);
      if (e.code === 'auth/configuration-not-found') {
        setError('Auth not enabled. Please enable Google in Firebase Console.');
      } else {
        setError(e.message);
      }
    }
  };

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setError('');
    try {
      let userCredential;
      if (isLogin) {
        userCredential = await signInWithEmailAndPassword(auth, email, password);
      } else {
        userCredential = await createUserWithEmailAndPassword(auth, email, password);
        if (username) {
          await updateProfile(userCredential.user, { displayName: username });
        }
      }
      const user = userCredential.user;
      await setDoc(doc(db, 'users', user.uid), {
        name: user.displayName || username || 'Anonymous',
        email: user.email,
        photoURL: user.photoURL || null,
        createdAt: new Date(),
        channelName: `${user.displayName?.split(' ')[0] || 'User'} Comics`
      }, { merge: true });
      onAuth(user);
      onClose();
    } catch (err) {
      console.error('Auth error', err);
      if (err.code === 'auth/configuration-not-found') {
        setError('Auth methods not enabled. Please enable Email/Password in Firebase Console.');
      } else {
        setError(err.message);
      }
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="bg-[#f1f1f0] w-full max-w-md p-6 md:p-10 relative shadow-2xl"
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 50, opacity: 0 }}
        >
          {/* Close */}
          <button onClick={onClose} className="absolute top-4 right-4 p-2 text-black hover:text-gray-500 transition-colors">
            <X size={24} strokeWidth={1} />
          </button>

          <h2 className="text-2xl md:text-4xl font-serif uppercase tracking-widest mb-6 md:mb-8 text-center mt-4">
            {isLogin ? 'Welcome Back' : 'Join ComicSphere'}
          </h2>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 bg-red-100 border-l-4 border-red-500 text-red-700 text-xs font-bold uppercase">
              {error}
            </div>
          )}

          {/* Google button */}
          <button onClick={handleGoogleLogin} className="w-full mb-6 bg-white text-black py-3 font-serif text-sm uppercase tracking-widest border border-gray-300 hover:bg-gray-100 transition shadow-sm">
            Continue with Google
          </button>

          <form className="flex flex-col gap-4" onSubmit={handleEmailAuth}>
            {!isLogin && (
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Username</label>
                <input type="text" value={username} onChange={e => setUsername(e.target.value)} className="p-3 border border-gray-300 bg-white focus:outline-none focus:ring-1 focus:ring-black font-sans" placeholder="Your Name" required />
              </div>
            )}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="p-3 border border-gray-300 bg-white focus:outline-none focus:ring-1 focus:ring-black font-sans" placeholder="you@example.com" required />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="p-3 border border-gray-300 bg-white focus:outline-none focus:ring-1 focus:ring-black font-sans" placeholder="••••••••" required />
            </div>
            <button type="submit" className="mt-6 bg-black text-white py-4 font-serif text-sm uppercase tracking-widest hover:bg-gray-800 transition-colors">
              {isLogin ? 'Login' : 'Sign Up'}
            </button>
          </form>

          <div className="mt-6 text-center text-xs font-bold uppercase tracking-widest text-gray-500">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button onClick={() => setIsLogin(!isLogin)} className="text-black hover:text-gray-600 transition-colors ml-1">
              {isLogin ? 'Sign Up' : 'Login'}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
