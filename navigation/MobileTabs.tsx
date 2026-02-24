import React from 'react';

export type MobileTabView = 'borrow' | 'lend' | 'trade' | 'profile';

interface MobileTabsProps {
  activeView: MobileTabView;
  onChangeView: (view: MobileTabView) => void;
}

const TAB_CONFIG: { view: MobileTabView; label: string; icon: React.ReactNode }[] = [
  {
    view: 'borrow',
    label: 'Borrow',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    view: 'lend',
    label: 'Marketplace',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
      </svg>
    ),
  },
  {
    view: 'trade',
    label: 'Trade',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
      </svg>
    ),
  },
  {
    view: 'profile',
    label: 'Profile',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>
    ),
  },
];

export const MobileTabs: React.FC<MobileTabsProps> = ({ activeView, onChangeView }) => {
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around bg-[#0a0a0a]/95 border-t border-zinc-800 backdrop-blur-md"
      style={{
        paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
        paddingTop: 12,
      }}
    >
      {TAB_CONFIG.map(({ view, label, icon }) => {
        const isActive = activeView === view;
        return (
          <button
            key={view}
            type="button"
            onClick={() => onChangeView(view)}
            className="flex flex-col items-center justify-center gap-1 min-w-[64px] min-h-[44px] rounded-lg active:opacity-80 transition-opacity"
            aria-label={label}
            aria-current={isActive ? 'page' : undefined}
          >
            <span className={isActive ? 'text-[#00e599]' : 'text-zinc-500'}>
              {icon}
            </span>
            <span className={`text-[10px] font-medium ${isActive ? 'text-[#00e599]' : 'text-zinc-500'}`}>
              {label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
