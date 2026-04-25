'use client';

export default function Navbar({ onOpenAuth, onOpenProfile, currentUser }) {
  return (
    <nav className="fixed top-0 left-0 w-full px-4 md:p-6 py-4 flex justify-between items-center z-[60] mix-blend-difference text-white">
      <div className="font-black text-xl md:text-2xl tracking-tighter uppercase cursor-pointer hover:opacity-80 transition-opacity">
        ComicSphere
      </div>
      <div className="flex gap-3 items-center">
        {currentUser ? (
          <button 
            onClick={onOpenProfile}
            className="flex items-center gap-2 bg-white text-black px-3 md:px-4 py-2 rounded-full font-bold text-xs md:text-sm uppercase tracking-wide hover:bg-gray-200 transition-colors"
          >
            {currentUser.photoURL && (
              <img src={currentUser.photoURL} alt="" className="w-5 h-5 md:w-6 md:h-6 rounded-full border border-black" />
            )}
            <span className="hidden sm:inline">My Account</span>
            <span className="sm:hidden">Profile</span>
          </button>
        ) : (
          <button 
            onClick={onOpenAuth}
            className="bg-white text-black px-4 md:px-6 py-2 md:py-2.5 rounded-full font-bold text-xs md:text-sm uppercase tracking-wide hover:bg-gray-200 transition-colors"
          >
            <span className="hidden sm:inline">Login / Sign Up</span>
            <span className="sm:hidden">Login</span>
          </button>
        )}
      </div>
    </nav>
  );
}
