import React, { useState } from 'react';
import { cn, getAvatarData } from '../../lib/utils';

export interface AvatarProps {
  src?: string | null;
  name?: string;
  id?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name = 'Student',
  id = '',
  size = 'md',
  className,
}) => {
  const [imageError, setImageError] = useState(false);
  const { initials, color } = getAvatarData(name, id);

  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-lg',
    xl: 'w-20 h-20 text-2xl',
  };

  const hasValidImage = src && !imageError;

  return (
    <div
      className={cn(
        'relative inline-flex items-center justify-center font-black rounded-xl border-2 border-[#0A0A0A] overflow-hidden flex-shrink-0 select-none shadow-retro-sm',
        sizeClasses[size],
        !hasValidImage && color.bg,
        !hasValidImage && color.text,
        className
      )}
    >
      {hasValidImage ? (
        <img
          src={src}
          alt={name}
          onError={() => setImageError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
};
