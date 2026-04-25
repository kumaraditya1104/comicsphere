'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, Maximize2, Minimize2, Heart } from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, increment } from 'firebase/firestore';

export default function ComicReader({ comic, onClose }) {
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [likesCount, setLikesCount] = useState(comic?.likes || 0);
  const [hasLiked, setHasLiked] = useState(false);

  useEffect(() => {
    if (comic) setLikesCount(comic.likes || 0);
  }, [comic]);

  const handleLike = async () => {
    if (!comic?.id || hasLiked) return;
    setHasLiked(true);
    setLikesCount(prev => prev + 1);
    try {
      await updateDoc(doc(db, 'comics', comic.id), {
        likes: increment(1)
      });
    } catch (err) {
      console.error("Error liking comic", err);
      setHasLiked(false);
      setLikesCount(prev => prev - 1);
    }
  };

  useEffect(() => {
    if (!comic?.id) return;
    
    // If the comic has a pdfURL, we don't need to fetch pages.
    if (comic.pdfURL) {
      setLoading(false);
      return;
    }

    // Fallback: Fetch legacy image pages
    const q = query(collection(db, 'comics', comic.id, 'pages'), orderBy('pageNumber', 'asc'));
    const unsub = onSnapshot(q, (snap) => {
      setPages(snap.docs.map(doc => doc.data()));
      setLoading(false);
    });
    return () => unsub();
  }, [comic?.id, comic?.pdfURL]);

  if (!comic) return null;

  return (
    <AnimatePresence>
      <motion.div 
        className="fixed inset-0 z-[150] bg-[#e5e5e5] flex flex-col font-sans" 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        exit={{ opacity: 0 }}
      >
        {/* Elegant Top Bar */}
        <div className="bg-[#f1f1f0] border-b border-gray-300 p-4 md:px-8 flex justify-between items-center z-10 shadow-sm shrink-0">
          <div className="flex items-center gap-4">
            <button onClick={onClose} className="text-black hover:text-gray-500 transition-colors p-2">
              <ChevronLeft size={24} strokeWidth={1.5} />
            </button>
            <h2 className="font-serif uppercase tracking-widest text-xl leading-none">{comic.title}</h2>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleLike} className={`flex items-center gap-2 p-2 transition-colors ${hasLiked ? 'text-red-500' : 'text-black hover:text-red-500'}`}>
              <Heart size={20} strokeWidth={1.5} fill={hasLiked ? 'currentColor' : 'transparent'} />
              <span className="font-sans text-sm tracking-widest font-bold">{likesCount}</span>
            </button>
            <div className="w-px h-6 bg-gray-300 mx-2 hidden md:block"></div>
            <button onClick={() => setIsFullscreen(!isFullscreen)} className="text-black hover:text-gray-500 transition-colors p-2 hidden md:block">
              {isFullscreen ? <Minimize2 size={20} strokeWidth={1.5} /> : <Maximize2 size={20} strokeWidth={1.5} />}
            </button>
            <button onClick={onClose} className="text-black hover:text-gray-500 transition-colors p-2">
              <X size={24} strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* Reader Area */}
        <div className={`flex-1 overflow-y-auto p-4 md:p-8 flex flex-col items-center ${isFullscreen ? 'p-0 md:p-0' : ''}`}>
          {loading ? (
            <div className="flex flex-col items-center justify-center h-full gap-6">
              <div className="w-10 h-10 border-2 border-gray-400 border-t-black rounded-full animate-spin" />
              <p className="text-gray-500 font-sans text-sm uppercase tracking-widest">Loading Comic...</p>
            </div>
          ) : comic.pdfURL ? (
            // Render PDF directly
            <motion.div 
              className={`w-full h-full max-w-5xl bg-white shadow-xl overflow-hidden flex flex-col ${isFullscreen ? 'max-w-none' : ''}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <iframe 
                src={`${comic.pdfURL}#toolbar=0&navpanes=0&scrollbar=0`} 
                className="w-full h-full flex-1 border-0" 
                title={comic.title}
              />
            </motion.div>
          ) : (
            // Render legacy image pages
            <div className="flex flex-col items-center w-full gap-8">
              {pages.map((page, index) => (
                <motion.div
                  key={index}
                  className={`w-full max-w-4xl bg-white shadow-xl overflow-hidden ${isFullscreen ? 'max-w-none shadow-none' : ''}`}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                >
                  <img
                    src={page.imageURL}
                    alt={`Page ${page.pageNumber}`}
                    className="w-full h-auto object-contain"
                    loading="lazy"
                  />
                </motion.div>
              ))}

              {pages.length === 0 && (
                <div className="flex flex-col items-center justify-center py-32 text-center">
                  <p className="text-gray-500 text-lg font-serif uppercase tracking-widest mb-6">No pages found for this comic.</p>
                  <button onClick={onClose} className="bg-black text-white px-8 py-3 font-serif text-sm uppercase tracking-widest hover:bg-gray-800 transition-colors">
                    Go Back
                  </button>
                </div>
              )}

              {pages.length > 0 && (
                <div className="py-24 text-center">
                  <p className="text-gray-400 font-sans text-xs uppercase tracking-[0.2em] mb-4">You've reached the end</p>
                  <h3 className="text-black text-3xl font-serif uppercase tracking-widest mb-8">Thanks for Reading!</h3>
                  <button
                    onClick={onClose}
                    className="bg-black text-white px-12 py-4 font-serif text-sm uppercase tracking-widest hover:bg-gray-800 transition-colors shadow-lg"
                  >
                    Close Reader
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
