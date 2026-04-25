'use client';

import React, { useEffect, useState } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import Navbar from '@/components/Navbar';
import AuthModal from '@/components/AuthModal';
import ComicGrid from '@/components/ComicGrid';
import CreateComicModal from '@/components/CreateComicModal';
import ComicReader from '@/components/ComicReader';
import ProfileModal from '@/components/ProfileModal';
import AnimatedCharacter from '@/components/AnimatedCharacter';

// Reusable mini card for the scroll animation
function FloatingMiniCard({ img, title, align, onClick }) {
  return (
    <div 
      className={`relative group overflow-hidden w-20 md:w-24 lg:w-32 hover:w-32 md:hover:w-48 lg:hover:w-56 h-[250px] md:h-[350px] transition-all duration-700 ease-[cubic-bezier(0.25,1,0.5,1)] pointer-events-auto cursor-pointer ${align === 'right' ? 'ml-auto' : ''}`}
      onClick={onClick}
    >
      <img src={img} alt={title} className="w-full h-full object-cover transition-all duration-700 filter grayscale opacity-60 group-hover:grayscale-0 group-hover:opacity-100 group-hover:scale-105" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-end p-6">
        <h3 className="text-white font-serif text-lg md:text-xl uppercase tracking-widest translate-y-4 group-hover:translate-y-0 transition-transform duration-500 text-center w-full">{title}</h3>
      </div>
    </div>
  );
}

export default function Home() {
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [selectedComic, setSelectedComic] = useState(null);
  const { scrollYProgress } = useScroll();

  const [topComics, setTopComics] = useState([
    { id: 'scroll1', title: 'Space Pirates', coverImage: 'https://images.unsplash.com/photo-1614730321146-b6fa6a46bcb4?q=80&w=400&auto=format&fit=crop', genre: 'Adventure', creatorName: 'ComicSphere' },
    { id: 'scroll2', title: 'Cyber Samurai', coverImage: 'https://images.unsplash.com/photo-1542831371-29b0f74f9713?q=80&w=400&auto=format&fit=crop', genre: 'Action', creatorName: 'ComicSphere' },
    { id: 'scroll3', title: 'Neon Nights', coverImage: 'https://images.unsplash.com/photo-1605806616949-1e87b487cb2a?q=80&w=400&auto=format&fit=crop', genre: 'Sci-Fi', creatorName: 'ComicSphere' }
  ]);

  // Create a smoothed version of the scroll progress
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  const handleAuth = (user) => {
    setCurrentUser(user);
  };

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
    });

    const q = query(collection(db, 'comics'), orderBy('likes', 'desc'), limit(3));
    const unsubscribeComics = onSnapshot(q, (snap) => {
      if (!snap.empty) {
        const fetched = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        // Ensure we always have exactly 3 cards for the animation spots
        setTopComics(prev => {
          const finalComics = [...fetched];
          let i = 0;
          // Fallbacks for the initial render variables (Space Pirates, etc.)
          const fallbacks = [
            { id: 'scroll1', title: 'Space Pirates', coverImage: 'https://images.unsplash.com/photo-1614730321146-b6fa6a46bcb4?q=80&w=400&auto=format&fit=crop', genre: 'Adventure', creatorName: 'ComicSphere' },
            { id: 'scroll2', title: 'Cyber Samurai', coverImage: 'https://images.unsplash.com/photo-1542831371-29b0f74f9713?q=80&w=400&auto=format&fit=crop', genre: 'Action', creatorName: 'ComicSphere' },
            { id: 'scroll3', title: 'Neon Nights', coverImage: 'https://images.unsplash.com/photo-1605806616949-1e87b487cb2a?q=80&w=400&auto=format&fit=crop', genre: 'Sci-Fi', creatorName: 'ComicSphere' }
          ];
          while (finalComics.length < 3 && i < fallbacks.length) {
            finalComics.push(fallbacks[i]);
            i++;
          }
          return finalComics;
        });
      }
    });

    return () => {
      unsubscribeAuth();
      unsubscribeComics();
    };
  }, []);

  // STRETCHED SCROLL TIMINGS (Using smoothProgress)
  const heroOpacity = useTransform(smoothProgress, [0, 0.1], [1, 0]);
  const heroY = useTransform(smoothProgress, [0, 0.1], [0, -100]);
  const sec2Opacity = useTransform(smoothProgress, [0.15, 0.25, 0.4, 0.5], [0, 1, 1, 0]);
  const sec2Y = useTransform(smoothProgress, [0.15, 0.25, 0.4, 0.5], [100, 0, 0, -100]);
  const sec2CardY = useTransform(smoothProgress, [0.15, 0.5], [200, -200]);
  const sec3Opacity = useTransform(smoothProgress, [0.55, 0.65, 0.75, 0.85], [0, 1, 1, 0]);
  const sec3Scale = useTransform(smoothProgress, [0.55, 0.65, 0.75, 0.85], [0.8, 1, 1, 1.2]);
  const cardLeftY = useTransform(smoothProgress, [0.55, 0.85], [200, -200]);
  const cardRightY = useTransform(smoothProgress, [0.55, 0.85], [300, -100]);

  return (
    <main className="relative font-sans bg-[#f1f1f1]">
      <Navbar 
        onOpenAuth={() => setIsAuthModalOpen(true)} 
        onOpenProfile={() => setIsProfileModalOpen(true)}
        currentUser={currentUser} 
      />
      
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} onAuth={handleAuth} />
      <CreateComicModal isOpen={isUploadModalOpen} onClose={() => setIsUploadModalOpen(false)} currentUser={currentUser} />
      <ProfileModal isOpen={isProfileModalOpen} onClose={() => setIsProfileModalOpen(false)} currentUser={currentUser} />
      
      {selectedComic && (
        <ComicReader comic={selectedComic} onClose={() => setSelectedComic(null)} />
      )}

      {/* FIXED CONTENT AREA */}
      <div className="fixed inset-0 w-full h-[100vh] pointer-events-none">
        <div className="absolute inset-0 z-10 flex flex-col justify-center items-center w-full h-full p-8">
          
          {/* SECTION 1: HERO */}
          <motion.div style={{ opacity: heroOpacity, y: heroY }} className="absolute inset-0 flex flex-col justify-between p-4 md:p-8 pt-24 md:pt-32 pb-16">
            <div className="text-center w-full mt-10">
              <h1 className="text-4xl md:text-[7vw] font-serif uppercase tracking-widest text-black leading-tight md:leading-[0.85]">
                <span className="text-outline-black text-transparent">ComicSphere</span> IS THE<br />
                REAL STORY IN THE<br />
                METAVERSE.
              </h1>
            </div>
          </motion.div>

          {/* SECTION 2: KEYWORDS */}
          <motion.div style={{ opacity: sec2Opacity, y: sec2Y }} className="absolute inset-0 flex items-center justify-between p-6 md:p-12 max-w-7xl mx-auto w-full">
            <div className="flex flex-col gap-8 w-1/3">
              <h2 className="text-3xl md:text-[6vw] leading-tight md:leading-[0.85] font-serif uppercase tracking-widest text-black text-left">LET'S<br />PLAY</h2>
            </div>
            <motion.div style={{ y: sec2CardY }} className="w-1/3 flex justify-end">
              <FloatingMiniCard 
                img={topComics[0].coverImage} 
                title={topComics[0].title} 
                align="right" 
                onClick={() => setSelectedComic(topComics[0])}
              />
            </motion.div>
          </motion.div>

          {/* SECTION 3: MOTIVE */}
          <motion.div style={{ opacity: sec3Opacity, scale: sec3Scale }} className="absolute inset-0 flex items-center justify-between p-6 md:p-12 max-w-7xl mx-auto w-full">
            <motion.div style={{ y: cardLeftY }} className="w-1/3">
              <FloatingMiniCard 
                img={topComics[1].coverImage} 
                title={topComics[1].title} 
                onClick={() => setSelectedComic(topComics[1])}
              />
            </motion.div>
            <div className="flex flex-col items-center justify-center text-center w-1/3 z-10">
              {/* Removed "CREATE YOUR WORLD" text to avoid overlap with character */}
            </div>
            <motion.div style={{ y: cardRightY }} className="w-1/3 flex justify-end">
              <FloatingMiniCard 
                img={topComics[2].coverImage} 
                title={topComics[2].title} 
                align="right" 
                onClick={() => setSelectedComic(topComics[2])}
              />
            </motion.div>
          </motion.div>
        </div>

        {/* CHARACTER ANIMATION */}
        <div className="absolute inset-0 z-20">
          <AnimatedCharacter />
        </div>
      </div>

      <div className="h-[700vh] w-full" />

      {/* GRID SECTION */}
      <div className="relative z-30 bg-[#f1f1f1] w-full min-h-[100vh] p-4 md:p-8 pb-32">
        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-transparent to-[#f1f1f1] -translate-y-full" />
        <ComicGrid 
          currentUser={currentUser} 
          onUploadClick={() => setIsUploadModalOpen(true)} 
          onReadClick={(comic) => setSelectedComic(comic)}
        />
      </div>
    </main>
  );
}
