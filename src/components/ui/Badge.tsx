import React from 'react';
import { cn } from '../../lib/utils';
import { Check } from 'lucide-react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'blue' | 'yellow' | 'purple' | 'green' | 'red' | 'gray' | 'verified';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'blue',
  size = 'sm',
  children,
  ...props
}) => {
  const base =
    'inline-flex items-center gap-1 font-bold uppercase tracking-wider rounded-lg border-2 border-[#0A0A0A] select-none';

  const sizes = {
    sm: 'px-2 py-0.5 text-[11px] leading-tight',
    md: 'px-2.5 py-1 text-xs',
  };

  const variants = {
    blue: 'bg-[#EEF3FF] text-[#4F78FF]',
    yellow: 'bg-[#FFF7D6] text-[#0A0A0A]',
    purple: 'bg-[#F4ECFF] text-[#A855F7]',
    green: 'bg-[#EDFCF2] text-[#22C55E]',
    red: 'bg-[#FEE2E2] text-[#EF4444]',
    gray: 'bg-gray-100 text-gray-700',
    verified: 'bg-[#4F78FF] text-white',
  };

  if (variant === 'verified') {
    return (
      <span className={cn(base, sizes[size], variants.verified, className)} {...props}>
        <Check className="w-3 h-3 stroke-[3]" />
        <span>VERIFIED CAMPUS</span>
      </span>
    );
  }

  return (
    <span className={cn(base, sizes[size], variants[variant], className)} {...props}>
      {children}
    </span>
  );
};
