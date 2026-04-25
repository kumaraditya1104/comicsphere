'use client';

import React, { useEffect, useState } from 'react';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';

const FALLBACK_COMICS = [
  { id: '1', title: "Neon Nights", genre: "Sci-Fi", coverImage: "https://images.unsplash.com/photo-1605806616949-1e87b487cb2a?q=80&w=800&auto=format&fit=crop", likes: 120, views: 5400 },
  { id: '2', title: "Cyber Samurai", genre: "Action", coverImage: "https://images.unsplash.com/photo-1542831371-29b0f74f9713?q=80&w=800&auto=format&fit=crop", likes: 98, views: 3200 },
  { id: '3', title: "Space Pirates", genre: "Adventure", coverImage: "https://images.unsplash.com/photo-1614730321146-b6fa6a46bcb4?q=80&w=800&auto=format&fit=crop", likes: 77, views: 2900 },
  { id: '4', title: "Mecha Squad", genre: "Mecha", coverImage: "https://images.unsplash.com/photo-1535295972055-1c762f4483e5?q=80&w=800&auto=format&fit=crop", likes: 55, views: 1800 },
  { id: '5', title: "Tokyo Drift", genre: "Racing", coverImage: "https://images.unsplash.com/photo-1517409082379-3ba34b2ce428?q=80&w=800&auto=format&fit=crop", likes: 45, views: 1500 },
  { id: '6', title: "Pixel Hunter", genre: "Fantasy", coverImage: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=800&auto=format&fit=crop", likes: 33, views: 900 },
  { id: '7', title: "Virtual Horizon", genre: "VR", coverImage: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=800&auto=format&fit=crop", likes: 88, views: 2100 },
];

export default function ComicGrid({ onUploadClick, onReadClick, currentUser }) {
  const [comics, setComics] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'comics'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setComics(data);
      setLoading(false);
    }, (err) => {
      console.error('Firestore error:', err);
      setComics(FALLBACK_COMICS);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const displayComics = loading ? [] : (comics.length > 0 ? comics : FALLBACK_COMICS);

  return (
    <div className="w-full max-w-6xl mx-auto mt-24">
      {/* Section Header */}
      <div className="mb-12">
        <h2 className="text-4xl md:text-5xl font-serif uppercase tracking-widest text-center">
          {comics.length > 0 ? 'Latest Works' : 'Discover'}
        </h2>
      </div>

      {/* Loading skeleton */}
      {loading && (
        <div className="flex overflow-x-auto gap-4 pb-8 snap-x">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="min-w-[280px] md:min-w-[320px] h-[500px] bg-gray-200 animate-pulse snap-center" />
          ))}
        </div>
      )}

      {/* Comic Horizontal Strip Layout */}
      {!loading && (
        <div className="flex overflow-x-auto gap-4 pb-20 pt-10 snap-x hide-scrollbar items-center min-h-[550px] md:min-h-[700px] touch-pan-x">
          {displayComics.map((comic, i) => (
            <div 
              key={comic.id} 
              style={{ transform: `translateY(${i % 2 === 0 ? '-30px' : '30px'})` }}
              className="group cursor-pointer w-[100px] md:w-[120px] lg:w-[150px] hover:w-64 md:hover:w-80 lg:hover:w-96 flex-shrink-0 h-[450px] md:h-[550px] relative overflow-hidden snap-center bg-[#e5e5e5] transition-all duration-700 ease-[cubic-bezier(0.25,1,0.5,1)] hover:z-10" 
              onClick={() => onReadClick(comic)}
            >
              {/* Cover Image */}
              <img
                src={comic.coverImage}
                alt={comic.title}
                className="w-full h-full object-cover filter grayscale opacity-40 transition-all duration-700 group-hover:grayscale-0 group-hover:opacity-100 group-hover:scale-105"
              />
              
              {/* Content Overlay */}
              <div className="absolute inset-0 p-6 flex flex-col justify-end text-white opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-t from-black/80 via-transparent to-transparent">
                <div className="translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
                  <h3 className="text-xl md:text-2xl font-serif uppercase tracking-widest mb-1 text-center">{comic.title}</h3>
                  <p className="text-[10px] text-gray-300 uppercase tracking-widest text-center">{comic.genre || comic.category}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Bottom Controls */}
      <div className="flex justify-between items-center mt-8 px-4 border-t border-gray-300 pt-8">
        <div className="flex items-center gap-6">
          <button className="font-bold uppercase text-xs tracking-widest hover:text-gray-500 transition-colors flex items-center gap-2">
            <span className="text-lg">🔊</span> SEE ALL {displayComics.length} WORKS
          </button>
          
          {currentUser && (
            <button
              onClick={onUploadClick}
              className="font-bold uppercase text-xs tracking-widest hover:text-gray-500 transition-colors flex items-center gap-2"
            >
              <span className="text-lg">+</span> UPLOAD COMIC
            </button>
          )}
        </div>
      </div>

      {/* Empty state when user is logged in but no comics exist */}
      {!loading && comics.length === 0 && currentUser && (
        <div className="text-center py-20 border border-gray-300 mt-8">
          <p className="text-2xl font-serif uppercase tracking-widest mb-4">No Works Yet</p>
          <p className="text-sm text-gray-500 tracking-widest mb-6">Be the first to upload a comic.</p>
          <button onClick={onUploadClick} className="bg-black text-white px-8 py-4 font-serif uppercase tracking-widest hover:bg-gray-800 transition-colors">
            Upload Comic
          </button>
        </div>
      )}
    </div>
  );
}
