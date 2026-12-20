import React from 'react';
import { Button } from './Button';
import { LucideIcon, Search, CalendarX, Users, BellOff, MessageSquareOff, BookmarkCheck } from 'lucide-react';

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  actionText?: string;
  onAction?: () => void;
  secondaryActionText?: string;
  onSecondaryAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon = Search,
  title,
  description,
  actionText,
  onAction,
  secondaryActionText,
  onSecondaryAction,
}) => {
  return (
    <div className="w-full flex flex-col items-center justify-center p-8 sm:p-12 text-center bg-white border-2 border-black rounded-2xl shadow-retro">
      <div className="w-16 h-16 rounded-2xl bg-[#FFF7D6] border-2 border-black flex items-center justify-center mb-4 shadow-retro-sm">
        <Icon className="w-8 h-8 text-black" />
      </div>
      <h3 className="text-xl font-black uppercase tracking-tight text-[#0A0A0A] mb-2">
        {title}
      </h3>
      <p className="text-sm font-medium text-gray-600 max-w-md mb-6 leading-relaxed">
        {description}
      </p>
      {(actionText || secondaryActionText) && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {actionText && onAction && (
            <Button variant="primary" size="md" onClick={onAction}>
              {actionText}
            </Button>
          )}
          {secondaryActionText && onSecondaryAction && (
            <Button variant="outline" size="md" onClick={onSecondaryAction}>
              {secondaryActionText}
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
