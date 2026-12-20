import React from 'react';

const TICKER_ITEMS = [
  'DISCOVER EVENTS',
  'FIND OPPORTUNITIES',
  'CONNECT ACROSS CAMPUSES',
  'JOIN HACKATHONS',
  'MEET STUDENTS',
  'NEVER MISS AN EVENT',
  'BUILD YOUR NETWORK',
  'CROSS-COLLEGE COLLABORATIONS',
  'VERIFIED CAMPUS EXPERIENCES',
];

export const Ticker: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      className={`relative w-full overflow-hidden bg-[#0A0A0A] py-3.5 border-y-3 border-black select-none ${className}`}
      aria-label="Campus Connect Announcement Ticker"
    >
      <div className="flex w-max animate-marquee">
        {/* First set */}
        <div className="flex items-center gap-6 whitespace-nowrap">
          {TICKER_ITEMS.map((item, index) => (
            <React.Fragment key={`ticker-1-${index}`}>
              <span className="text-white text-xs sm:text-sm font-black tracking-widest uppercase">
                {item}
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-[#FFC83D] flex-shrink-0" />
            </React.Fragment>
          ))}
        </div>

        {/* Duplicate set for seamless continuous loop */}
        <div className="flex items-center gap-6 whitespace-nowrap ml-6">
          {TICKER_ITEMS.map((item, index) => (
            <React.Fragment key={`ticker-2-${index}`}>
              <span className="text-white text-xs sm:text-sm font-black tracking-widest uppercase">
                {item}
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-[#FFC83D] flex-shrink-0" />
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
};
