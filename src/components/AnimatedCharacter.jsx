'use client';

import React, { useEffect, useRef } from 'react';
import { useScroll, useTransform, useSpring } from 'framer-motion';

const TOTAL_FRAMES = 300;

export default function AnimatedCharacter() {
  const canvasRef = useRef(null);
  const imagesRef = useRef([]);
  const { scrollYProgress } = useScroll();
  
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  const currentFrameIndex = useTransform(smoothProgress, [0, 1], [0, TOTAL_FRAMES - 1]);

  useEffect(() => {
    const imagePaths = Array.from({ length: TOTAL_FRAMES }, (_, i) => 
      `/frames/male${String(i + 1).padStart(4, '0')}.png`
    );

    const images = [];
    imagePaths.forEach((path, index) => {
      const img = new Image();
      img.src = path;
      img.onload = () => {
        images[index] = img;
        if (index === 0 && canvasRef.current) renderFrame(img);
      };
    });
    imagesRef.current = images;

    const unsubscribe = currentFrameIndex.on('change', (latestIndex) => {
      const frame = Math.round(latestIndex);
      if (imagesRef.current[frame]) renderFrame(imagesRef.current[frame]);
    });

    return () => unsubscribe();
  }, [currentFrameIndex]);

  const renderFrame = (image) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const canvasRatio = canvas.width / canvas.height;
    const imgRatio = image.width / image.height;
    
    let drawWidth, drawHeight, offsetX, offsetY;
    if (canvasRatio > imgRatio) {
      drawWidth = canvas.width;
      drawHeight = image.height * (canvas.width / image.width);
      offsetX = 0;
      offsetY = (canvas.height - drawHeight) / 2;
    } else {
      drawHeight = canvas.height;
      drawWidth = image.width * (canvas.height / image.height);
      offsetX = (canvas.width - drawWidth) / 2;
      offsetY = 0;
    }
    ctx.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);
  };

  return (
    <div className="fixed inset-0 pointer-events-none flex items-center justify-center z-10 w-full h-full">
      <canvas
        ref={canvasRef}
        width={1920}
        height={1080}
        className="w-full h-full object-cover"
      />
    </div>
  );
}
