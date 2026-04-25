'use client';

import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, UploadCloud, ImagePlus, FileText, Trash2 } from 'lucide-react';
import { db, storage } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

const GENRES = ['Anime', 'Manga', 'Action', 'Adventure', 'Sci-Fi', 'Fantasy', 'Horror', 'Romance', 'Mecha', 'Slice of Life', 'Mystery', 'Comedy'];

export default function CreateComicModal({ isOpen, onClose, currentUser }) {
  const [step, setStep] = useState(1); // 1: Details, 2: PDF, 3: Uploading
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [genre, setGenre] = useState('Action');
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [pdfFile, setPdfFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState('');
  const coverInputRef = useRef();
  const pdfInputRef = useRef();

  if (!isOpen) return null;

  const handleCoverSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const handlePdfSelect = (e) => {
    const file = e.target.files[0];
    if (!file || file.type !== 'application/pdf') {
      alert("Please upload a valid PDF file.");
      return;
    }
    setPdfFile(file);
  };

  const removePdf = () => {
    setPdfFile(null);
  };

  const uploadToImageKit = async (file) => {
    return new Promise(async (resolve, reject) => {
      try {
        // 1. Get Auth Params from our server route
        const authRes = await fetch('/api/imagekit-auth');
        if (!authRes.ok) throw new Error("Failed to get ImageKit auth");
        const authData = await authRes.json();

        // 2. Prepare FormData for ImageKit API
        const formData = new FormData();
        formData.append("file", file);
        formData.append("publicKey", process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY);
        formData.append("signature", authData.signature);
        formData.append("expire", authData.expire);
        formData.append("token", authData.token);
        formData.append("fileName", file.name);
        formData.append("useUniqueFileName", "true");
        formData.append("folder", "/comicsphere");

        // 3. Upload with XMLHttpRequest for real progress tracking
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "https://upload.imagekit.io/api/v1/files/upload");

        xhr.upload.addEventListener("progress", (evt) => {
          if (evt.lengthComputable) {
            const pct = Math.round((evt.loaded / evt.total) * 100);
            setUploadProgress(pct);
          }
        });

        xhr.addEventListener("load", () => {
          if (xhr.status === 200) {
            const response = JSON.parse(xhr.responseText);
            resolve(response.url); // ImageKit returns the public URL
          } else {
            console.error("ImageKit upload error:", xhr.responseText);
            reject(new Error("ImageKit upload failed"));
          }
        });

        xhr.addEventListener("error", () => reject(new Error("Network Error during upload")));
        xhr.send(formData);
      } catch (err) {
        reject(err);
      }
    });
  };

  const handleSubmit = async () => {
    if (!currentUser) return;
    if (!title || !coverFile || !pdfFile) return;

    try {
      setStep(3);
      const comicId = `${Date.now()}_${currentUser.uid.slice(0, 6)}`;

      // 1. Upload cover
      setUploadStatus('Uploading cover image...');
      setUploadProgress(0);
      const coverURL = await uploadToImageKit(coverFile);

      // 2. Upload PDF
      setUploadStatus('Uploading comic PDF...');
      setUploadProgress(0);
      const pdfURL = await uploadToImageKit(pdfFile);

      // 3. Write comic doc
      setUploadStatus('Saving comic data...');
      await addDoc(collection(db, 'comics'), {
        title,
        description,
        genre,
        coverImage: coverURL,
        pdfURL: pdfURL,
        creatorId: currentUser.uid,
        creatorName: currentUser.displayName || 'Anonymous',
        createdAt: serverTimestamp(),
        likes: 0,
        views: 0,
        tags: [genre.toLowerCase()],
      });

      setUploadStatus('Comic published successfully!');
      setTimeout(() => {
        // Reset and close
        setTitle(''); setDescription(''); setGenre('Action');
        setCoverFile(null); setCoverPreview(null); setPdfFile(null);
        setStep(1); setUploadProgress(0); setUploadStatus('');
        onClose();
      }, 1500);
    } catch (err) {
      console.error('Upload error', err);
      setUploadStatus('Upload failed. Please try again.');
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      >
        <motion.div
          className="bg-[#f1f1f0] w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-gray-300 shadow-2xl relative font-sans"
          initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}
        >
          {/* Header */}
          <div className="sticky top-0 z-10 flex items-center justify-between p-5 md:p-8 pb-6 border-b border-gray-300 bg-[#f1f1f0]">
            <div>
              <div className="bg-black text-white text-[10px] font-bold py-1 px-3 inline-block uppercase tracking-widest mb-3">
                {step === 3 ? 'Publishing' : `Step ${step} of 2`}
              </div>
              <h2 className="text-xl md:text-3xl font-serif uppercase tracking-widest">
                {step === 1 ? 'Comic Details' : step === 2 ? 'Upload PDF' : 'Publishing...'}
              </h2>
            </div>
            <button onClick={onClose} className="p-2 text-black hover:text-gray-500 transition-colors">
              <X size={24} strokeWidth={1} />
            </button>
          </div>

          {/* STEP 1: Details */}
          {step === 1 && (
            <div className="p-5 md:p-8 flex flex-col gap-6">
              {/* Cover Image */}
              <div>
                <label className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-2 block">Cover Image *</label>
                <div
                  onClick={() => coverInputRef.current.click()}
                  className="border border-gray-300 cursor-pointer aspect-[3/2] flex items-center justify-center bg-white hover:bg-gray-50 transition-colors shadow-sm overflow-hidden"
                >
                  {coverPreview ? (
                    <img src={coverPreview} alt="Cover" className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex flex-col items-center gap-3 text-gray-400">
                      <ImagePlus size={32} strokeWidth={1} />
                      <span className="font-bold text-xs uppercase tracking-widest">Select Cover</span>
                    </div>
                  )}
                </div>
                <input ref={coverInputRef} type="file" accept="image/*" className="hidden" onChange={handleCoverSelect} />
              </div>

              {/* Title */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Title *</label>
                <input
                  type="text" value={title} onChange={e => setTitle(e.target.value)}
                  className="p-3 border border-gray-300 bg-white focus:outline-none focus:ring-1 focus:ring-black font-sans shadow-sm"
                  placeholder="e.g. Dark Hero Chronicles"
                />
              </div>

              {/* Genre */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Genre</label>
                <select
                  value={genre} onChange={e => setGenre(e.target.value)}
                  className="p-3 border border-gray-300 bg-white focus:outline-none uppercase text-sm tracking-widest shadow-sm"
                >
                  {GENRES.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>

              {/* Description */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Description</label>
                <textarea
                  value={description} onChange={e => setDescription(e.target.value)} rows={3}
                  className="p-3 border border-gray-300 bg-white focus:outline-none focus:ring-1 focus:ring-black resize-none font-sans shadow-sm"
                  placeholder="Tell readers what this comic is about..."
                />
              </div>

              <button
                onClick={() => { if (title && coverFile) setStep(2); }}
                disabled={!title || !coverFile}
                className="mt-4 bg-black text-white py-4 font-serif text-sm uppercase tracking-widest hover:bg-gray-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
              >
                Next: Upload PDF
              </button>
            </div>
          )}

          {/* STEP 2: PDF Upload */}
          {step === 2 && (
            <div className="p-5 md:p-8 flex flex-col gap-6">
              {!pdfFile ? (
                <div
                  onClick={() => pdfInputRef.current.click()}
                  className="border border-gray-300 cursor-pointer p-12 flex flex-col items-center gap-4 bg-white hover:bg-gray-50 transition-colors shadow-sm"
                >
                  <UploadCloud size={40} strokeWidth={1} className="text-gray-400" />
                  <span className="font-serif text-lg uppercase tracking-widest">Select PDF File</span>
                  <span className="text-xs text-gray-400 font-bold uppercase tracking-widest">.pdf documents only</span>
                </div>
              ) : (
                <div className="border border-gray-300 bg-white p-6 flex flex-col items-center justify-center gap-4 shadow-sm relative">
                  <FileText size={48} strokeWidth={1} className="text-black" />
                  <span className="font-sans text-sm font-bold truncate max-w-full px-4">{pdfFile.name}</span>
                  <span className="text-xs text-gray-500 uppercase tracking-widest">{(pdfFile.size / 1024 / 1024).toFixed(2)} MB</span>
                  <button
                    onClick={removePdf}
                    className="absolute top-4 right-4 p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-full transition-colors"
                  >
                    <Trash2 size={20} strokeWidth={1.5} />
                  </button>
                </div>
              )}
              
              <input ref={pdfInputRef} type="file" accept="application/pdf" className="hidden" onChange={handlePdfSelect} />

              <div className="flex flex-col sm:flex-row gap-4 mt-4">
                <button
                  onClick={() => setStep(1)}
                  className="flex-1 py-4 font-serif text-sm uppercase tracking-widest border border-gray-300 hover:bg-gray-50 transition-colors shadow-sm"
                >
                  Back
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={!pdfFile}
                  className="flex-1 bg-black text-white py-4 font-serif text-sm uppercase tracking-widest hover:bg-gray-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
                >
                  Publish Comic
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Uploading */}
          {step === 3 && (
            <div className="p-12 flex flex-col items-center gap-8 min-h-[300px] justify-center">
              <div className="w-full border border-gray-300 bg-white h-2 overflow-hidden rounded-full shadow-inner">
                <motion.div
                  className="h-full bg-black"
                  animate={{ width: `${uploadProgress}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
              <p className="font-serif uppercase text-lg tracking-widest text-center">{uploadStatus}</p>
              <p className="text-3xl font-sans font-light tracking-tighter text-gray-400">{uploadProgress}%</p>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
