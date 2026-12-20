import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Profile } from '../../types';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { UserPlus, Check, Clock, GraduationCap, MapPin } from 'lucide-react';
import { connectionService } from '../../services/connectionService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export interface StudentCardProps {
  student: Profile;
  initialConnectionStatus?: 'none' | 'pending_sent' | 'pending_received' | 'connected';
}

export const StudentCard: React.FC<StudentCardProps> = ({
  student,
  initialConnectionStatus = 'none',
}) => {
  const { user } = useAuth();
  const toast = useToast();
  const [status, setStatus] = useState(initialConnectionStatus);
  const [isLoading, setIsLoading] = useState(false);

  const isSelf = user?.id === student.id;

  const handleConnect = async () => {
    if (!user) {
      toast.error('Please log in to connect with students.');
      return;
    }
    if (isSelf) return;

    try {
      setIsLoading(true);
      const res = await connectionService.sendConnectionRequest(user.id, student.id);
      if (res.success) {
        setStatus('pending_sent');
        toast.success(`Connection request sent to ${student.full_name}!`);
      } else {
        toast.info(res.message);
      }
    } catch {
      toast.error('Failed to send connection request.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col bg-white border-2 border-[#0A0A0A] rounded-2xl p-5 shadow-retro hover:-translate-x-1 hover:-translate-y-1 hover:shadow-retro-lg transition-all duration-200">
      {/* Top Header */}
      <div className="flex items-start gap-3.5 mb-3.5">
        <Avatar src={student.avatar_url} name={student.full_name} id={student.id} size="lg" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h4 className="text-base font-black text-[#0A0A0A] truncate">
              {student.full_name}
            </h4>
            {student.is_verified && <Badge variant="verified" size="sm" />}
          </div>
          <p className="text-xs font-semibold text-gray-700 truncate mt-0.5">
            {student.degree} {student.branch ? `• ${student.branch}` : ''}
          </p>
          <div className="flex items-center gap-1 text-[11px] font-medium text-gray-500 mt-0.5 truncate">
            <GraduationCap className="w-3.5 h-3.5 text-[#4F78FF] flex-shrink-0" />
            <span className="truncate">{student.college_name || 'Campus Student'}</span>
          </div>
        </div>
      </div>

      {/* Bio */}
      {student.bio && (
        <p className="text-xs font-medium text-gray-600 line-clamp-2 mb-3.5 leading-relaxed">
          {student.bio}
        </p>
      )}

      {/* Skills Chips */}
      <div className="mb-4">
        <p className="text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1.5">
          TOP SKILLS
        </p>
        <div className="flex flex-wrap gap-1.5">
          {(student.skills || []).slice(0, 4).map((skill, i) => (
            <span
              key={i}
              className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#EEF3FF] text-[#4F78FF] border border-[#4F78FF]/30"
            >
              {skill}
            </span>
          ))}
          {(student.skills || []).length > 4 && (
            <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-gray-100 text-gray-600">
              +{(student.skills || []).length - 4}
            </span>
          )}
          {(!student.skills || student.skills.length === 0) && (
            <span className="text-[11px] text-gray-400 italic">No skills listed</span>
          )}
        </div>
      </div>

      {/* Bottom Actions */}
      <div className="pt-3 border-t-2 border-gray-100 flex items-center gap-2 mt-auto">
        <Link to={`/profile/${student.id}`} className="flex-1">
          <Button variant="outline" size="sm" className="w-full">
            VIEW PROFILE
          </Button>
        </Link>

        {!isSelf && (
          <div className="flex-1">
            {status === 'connected' ? (
              <Button variant="green" size="sm" className="w-full" disabled>
                <Check className="w-3.5 h-3.5 mr-1" /> CONNECTED
              </Button>
            ) : status === 'pending_sent' ? (
              <Button variant="outline" size="sm" className="w-full bg-[#FFF7D6]" disabled>
                <Clock className="w-3.5 h-3.5 mr-1" /> SENT
              </Button>
            ) : status === 'pending_received' ? (
              <Link to="/connections">
                <Button variant="primary" size="sm" className="w-full">
                  RESPOND
                </Button>
              </Link>
            ) : (
              <Button
                variant="primary"
                size="sm"
                className="w-full"
                onClick={handleConnect}
                isLoading={isLoading}
                leftIcon={<UserPlus className="w-3.5 h-3.5" />}
              >
                CONNECT
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
