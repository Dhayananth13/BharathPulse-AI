import React from 'react';
import { Mic, CheckCircle2, Loader2 } from 'lucide-react';
import { PulseOrb, OrbMood } from './PulseOrb';

export type VoiceOrbStatus =
  | 'idle'
  | 'connecting'
  | 'listening'
  | 'transcribing'
  | 'thinking'
  | 'coordinating'
  | 'acting'
  | 'speaking'
  | 'complete'
  | 'error';

interface VoiceOrbProps {
  status: VoiceOrbStatus;
  audioLevel?: number;
  recordingSeconds?: number;
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg';
}

export const VoiceOrb: React.FC<VoiceOrbProps> = ({
  status,
  audioLevel = 0.2,
  recordingSeconds = 0,
  onClick,
  size = 'lg',
}) => {
  const isConnecting = status === 'connecting';
  const isListening = status === 'listening';
  const isTranscribing = status === 'transcribing';
  const isThinking = status === 'thinking';
  const isCoordinating = status === 'coordinating' || status === 'acting';
  const isSpeaking = status === 'speaking';
  const isComplete = status === 'complete';
  const isError = status === 'error';

  const sizeClasses = {
    sm: 'w-24 h-24',
    md: 'w-36 h-36',
    lg: 'w-48 h-48 sm:w-56 sm:h-56',
  };

  const getStatusText = () => {
    switch (status) {
      case 'connecting':
        return 'Connecting...';
      case 'listening':
        return recordingSeconds > 0 ? `Listening... (${recordingSeconds}s)` : 'Listening...';
      case 'transcribing':
      case 'thinking':
        return 'BharatPulse Understanding...';
      case 'coordinating':
      case 'acting':
        return 'Coordinating with City Grid...';
      case 'speaking':
        return 'BharatPulse Speaking...';
      case 'complete':
        return 'Incident Coordinated';
      case 'error':
        return 'Voice temporarily unavailable';
      default:
        return 'Tap to talk';
    }
  };

  const mood: OrbMood = isListening
    ? 'listening'
    : isConnecting || isTranscribing || isThinking
    ? 'thinking'
    : isCoordinating
    ? 'acting'
    : isSpeaking
    ? 'speaking'
    : isComplete
    ? 'done'
    : isError
    ? 'error'
    : 'calm';
  const hasSound = isListening || isSpeaking;

  return (
    <div className="flex flex-col items-center justify-center select-none">
      <div className="relative p-7">
        <svg className="bp-rings !inset-0 absolute" viewBox="0 0 400 400" aria-hidden="true">
          <circle cx="200" cy="200" r="194" className="dash" />
          <circle cx="200" cy="200" r="172" className="ticks" pathLength="360" />
        </svg>
        <div
          className={`relative rounded-full cursor-pointer transition-transform duration-300 hover:scale-[1.03] active:scale-[0.98] ${sizeClasses[size]}`}
          onClick={onClick}
          role="button"
          tabIndex={0}
          aria-label={getStatusText()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onClick?.();
            }
          }}
        >
          <PulseOrb mood={mood} level={hasSound ? audioLevel : 0.1} className="w-full" />
          <span className="absolute inset-0 grid place-items-center text-white drop-shadow-[0_1px_6px_rgb(0_0_0/0.45)]">
            {isComplete ? (
              <CheckCircle2 className="w-9 h-9" strokeWidth={1.6} />
            ) : hasSound ? (
              <span className="flex items-center gap-1 h-9">
                {[0.4, 0.8, 0.5, 0.95, 0.6, 0.7, 0.35].map((val, idx) => (
                  <span
                    key={idx}
                    className="w-1 bg-white rounded-full transition-[height] duration-100"
                    style={{ height: `${Math.max(5, val * audioLevel * 36)}px` }}
                  />
                ))}
              </span>
            ) : mood === 'thinking' || mood === 'acting' ? (
              <Loader2 className="w-9 h-9 animate-spin" strokeWidth={1.6} />
            ) : (
              <Mic className="w-9 h-9" strokeWidth={1.6} />
            )}
          </span>
        </div>
      </div>

      {/* Status Label */}
      <div className="mt-4 text-center max-w-sm px-2">
        <p
          className={`text-lg tracking-tight ${isError ? 'text-rose-600' : 'text-slate-900'}`}
        >
          {getStatusText()}
        </p>
        <p className="text-xs text-slate-500 mt-0.5">
          {status === 'idle'
            ? 'Or use the button below'
            : isConnecting
            ? 'Opening a secure session'
            : isListening
            ? 'Speak naturally, in any of the languages above'
            : isError
            ? 'You can type your report below'
            : 'Powered by Gemini Live'}
        </p>
      </div>
    </div>
  );
};
