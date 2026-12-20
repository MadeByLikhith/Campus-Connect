import React from 'react';
import { cn } from '../../lib/utils';

export const Skeleton: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => {
  return (
    <div
      className={cn('animate-pulse rounded-xl bg-gray-200 border-2 border-gray-300', className)}
      {...props}
    />
  );
};

export const EventCardSkeleton: React.FC = () => {
  return (
    <div className="bg-white border-2 border-black rounded-2xl p-4 shadow-retro flex flex-col gap-3">
      <Skeleton className="w-full h-48 rounded-xl" />
      <div className="flex gap-2">
        <Skeleton className="w-20 h-6 rounded-lg" />
        <Skeleton className="w-28 h-6 rounded-lg" />
      </div>
      <Skeleton className="w-3/4 h-7 rounded-lg" />
      <Skeleton className="w-full h-12 rounded-lg" />
      <div className="flex justify-between items-center pt-3 border-t border-gray-100">
        <Skeleton className="w-32 h-5 rounded-md" />
        <Skeleton className="w-24 h-9 rounded-xl" />
      </div>
    </div>
  );
};

export const StudentCardSkeleton: React.FC = () => {
  return (
    <div className="bg-white border-2 border-black rounded-2xl p-5 shadow-retro flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Skeleton className="w-14 h-14 rounded-xl" />
        <div className="flex-1 flex flex-col gap-1.5">
          <Skeleton className="w-32 h-5 rounded-md" />
          <Skeleton className="w-48 h-4 rounded-md" />
        </div>
      </div>
      <Skeleton className="w-full h-10 rounded-lg" />
      <div className="flex gap-2 flex-wrap">
        <Skeleton className="w-16 h-6 rounded-md" />
        <Skeleton className="w-20 h-6 rounded-md" />
        <Skeleton className="w-14 h-6 rounded-md" />
      </div>
      <div className="pt-2 border-t border-gray-100 flex gap-2">
        <Skeleton className="w-1/2 h-9 rounded-xl" />
        <Skeleton className="w-1/2 h-9 rounded-xl" />
      </div>
    </div>
  );
};
