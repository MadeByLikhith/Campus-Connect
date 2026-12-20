import React from 'react';
import { cn } from '../../lib/utils';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, helperText, id, ...props }, ref) => {
    const textareaId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label htmlFor={textareaId} className="text-xs font-bold uppercase tracking-wider text-[#0A0A0A]">
            {label}
            {props.required && <span className="text-[#EF4444] ml-1">*</span>}
          </label>
        )}
        <textarea
          id={textareaId}
          ref={ref}
          className={cn(
            'w-full px-3.5 py-2.5 bg-white text-sm font-medium text-[#0A0A0A] placeholder-gray-400 rounded-xl border-2 border-[#0A0A0A] shadow-retro-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#4F78FF] focus:border-[#0A0A0A] disabled:bg-gray-100 disabled:cursor-not-allowed min-h-[100px] resize-y',
            error && 'border-[#EF4444] focus:ring-[#EF4444]',
            className
          )}
          {...props}
        />
        {error && <p className="text-xs font-semibold text-[#EF4444] mt-0.5">{error}</p>}
        {helperText && !error && <p className="text-xs text-gray-500 mt-0.5">{helperText}</p>}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
