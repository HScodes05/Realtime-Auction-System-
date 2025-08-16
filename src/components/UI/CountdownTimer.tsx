import React, { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';

interface CountdownTimerProps {
  endTime: string;
  onComplete?: () => void;
  className?: string;
}

export default function CountdownTimer({ endTime, onComplete, className = '' }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isExpired: false
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date().getTime();
      const target = new Date(endTime).getTime();
      const difference = target - now;

      if (difference > 0) {
        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((difference % (1000 * 60)) / 1000);

        setTimeLeft({ days, hours, minutes, seconds, isExpired: false });
      } else {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true });
        if (onComplete) {
          onComplete();
        }
        clearInterval(timer);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [endTime, onComplete]);

  if (timeLeft.isExpired) {
    return (
      <div className={`flex items-center space-x-2 text-red-600 ${className}`}>
        <Clock className="h-5 w-5" />
        <span className="font-medium">Auction Ended</span>
      </div>
    );
  }

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      <Clock className="h-5 w-5 text-indigo-600" />
      <div className="flex space-x-2 text-sm font-medium">
        {timeLeft.days > 0 && (
          <div className="bg-indigo-100 text-indigo-800 px-2 py-1 rounded">
            {timeLeft.days}d
          </div>
        )}
        <div className="bg-indigo-100 text-indigo-800 px-2 py-1 rounded">
          {timeLeft.hours.toString().padStart(2, '0')}h
        </div>
        <div className="bg-indigo-100 text-indigo-800 px-2 py-1 rounded">
          {timeLeft.minutes.toString().padStart(2, '0')}m
        </div>
        <div className="bg-indigo-100 text-indigo-800 px-2 py-1 rounded">
          {timeLeft.seconds.toString().padStart(2, '0')}s
        </div>
      </div>
    </div>
  );
}