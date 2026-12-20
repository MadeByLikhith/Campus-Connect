import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Compass, ArrowLeft } from 'lucide-react';

export const NotFound: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col items-center justify-center p-6 text-center select-none">
      <div className="max-w-md w-full bg-white border-3 border-black rounded-3xl p-8 sm:p-12 shadow-retro-xl space-y-6">
        <div className="w-20 h-20 rounded-3xl bg-[#FFF7D6] border-3 border-black flex items-center justify-center mx-auto shadow-retro">
          <Compass className="w-10 h-10 text-black animate-spin duration-1000" />
        </div>

        <div className="space-y-2">
          <span className="text-6xl sm:text-7xl font-black text-black font-display tracking-tight">
            404
          </span>
          <h1 className="text-2xl font-black uppercase text-black font-display">
            CAMPUS NOT FOUND.
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-gray-600 leading-relaxed">
            The page or opportunity you are looking for has been moved, graduated, or does not exist.
          </p>
        </div>

        <div>
          <Link to="/">
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              leftIcon={<ArrowLeft className="w-4 h-4" />}
            >
              BACK TO CAMPUS CONNECT
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
