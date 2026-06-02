import React, { useState } from 'react';
import { Hotel } from 'lucide-react';

export const Logo = ({ className = "w-full h-full" }: { className?: string }) => {
  const [failed, setFailed] = useState(false);
  const [src, setSrc] = useState('logo.png');

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      {!failed ? (
        <img 
          src={src} 
          className="w-full h-full object-contain" 
          referrerPolicy="no-referrer"
          onError={() => {
            if (src === 'logo.png') setSrc('logo.jpg');
            else setFailed(true);
          }}
        />
      ) : (
        <div className="flex flex-col items-center justify-center text-center scale-90">
          <div className="relative w-24 h-24 mb-4">
            {/* The "S" */}
            <span className="absolute inset-0 flex items-center justify-center text-[100px] font-black font-serif text-[#3b82f6] select-none leading-none">S</span>
            {/* The "B" */}
            <span className="absolute inset-0 flex items-center justify-center text-[90px] font-black font-serif text-black select-none leading-none translate-x-3 translate-y-2 opacity-90 mix-blend-multiply">B</span>
            {/* The Dot */}
            <div className="absolute top-[5%] left-[45%] w-3 h-3 bg-[#3b82f6] rounded-full" />
          </div>
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-2 mb-1" dir="ltr">
              <span className="text-sm font-black font-serif text-[#3b82f6] tracking-[0.1em]">SELAT</span>
              <span className="text-sm font-black font-serif text-black tracking-[0.1em]">AL BAIT</span>
            </div>
            <div className="w-full h-[1px] bg-zinc-200 mt-1 relative">
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-2">
                <div className="w-1.5 h-1.5 rotate-45 border border-zinc-300 bg-zinc-50" />
              </div>
            </div>
            <span className="text-xl font-black text-black mt-2 font-sans tracking-tight">صلة البيت</span>
          </div>
        </div>
      )}
    </div>
  );
};
