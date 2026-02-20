import React, { useRef } from 'react';

const PULL_THRESHOLD = 70;

interface PullToRefreshProps {
  onRefresh: () => void | Promise<void>;
  children: React.ReactNode;
  className?: string;
}

export const PullToRefresh: React.FC<PullToRefreshProps> = ({
  onRefresh,
  children,
  className = '',
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const startY = useRef(0);
  const pulled = useRef(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    startY.current = e.touches[0].clientY;
    pulled.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const el = scrollRef.current;
    if (!el || el.scrollTop > 0) return;
    const delta = e.touches[0].clientY - startY.current;
    if (delta > PULL_THRESHOLD) pulled.current = true;
  };

  const handleTouchEnd = () => {
    if (pulled.current) {
      pulled.current = false;
      void Promise.resolve(onRefresh());
    }
  };

  return (
    <div
      ref={scrollRef}
      className={`flex-1 overflow-y-auto overflow-x-hidden min-h-0 ${className}`}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {children}
    </div>
  );
};
