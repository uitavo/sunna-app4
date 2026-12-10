import React from "react";

interface IconProps {
  className?: string;
}

/** Logotipo orgánico de pétalos y llama inspirado en la línea visual de Sunna */
export function LotusFlameIcon({ className = "w-6 h-6" }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path
        d="M16 4.5C13.4 9.1 11.5 13.1 11.5 17.3C11.5 20.6 13.5 23.2 16 24.5C18.5 23.2 20.5 20.6 20.5 17.3C20.5 13.1 18.6 9.1 16 4.5Z"
        fill="currentColor"
      />
      <path
        d="M10.2 12.2C6.4 13.1 4 15.8 4 19.6C4 22.9 7.8 25.1 13.2 25.2C10.9 23.2 9.7 20.4 9.7 17.1C9.7 15.4 9.9 13.8 10.2 12.2Z"
        fill="currentColor"
        fillOpacity="0.82"
      />
      <path
        d="M21.8 12.2C25.6 13.1 28 15.8 28 19.6C28 22.9 24.2 25.1 18.8 25.2C21.1 23.2 22.3 20.4 22.3 17.1C22.3 15.4 22.1 13.8 21.8 12.2Z"
        fill="currentColor"
        fillOpacity="0.82"
      />
    </svg>
  );
}

export function HomeIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M3 10.5L12 3l9 7.5" />
      <path d="M5.5 9.5V20a1 1 0 001 1h11a1 1 0 001-1V9.5" />
      <path d="M9.5 21v-6h5v6" />
    </svg>
  );
}

export function FlaskIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M9 3h6" />
      <path d="M10 3v5.4L4.8 17.6A2 2 0 006.5 20.5h11a2 2 0 001.7-2.9L14 8.4V3" />
      <path d="M7.5 15h9" />
    </svg>
  );
}

export function VesselIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M12 2.5c1.3 1.7 2 3 2 4.2a2 2 0 11-4 0c0-1.2.7-2.5 2-4.2z" />
      <path d="M6 10h12l-1.1 9.2A2 2 0 0114.9 21H9.1a2 2 0 01-2-1.8L6 10z" />
      <path d="M12 8.5V10" />
    </svg>
  );
}

export function QuoteIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="4" y="3" width="16" height="18" rx="3" />
      <path d="M8 8h8" />
      <path d="M8 12h5" />
      <path d="M8 16h3" />
      <circle cx="15.5" cy="15.5" r="1.5" fill="currentColor" />
    </svg>
  );
}

export function BoxIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M12 2.8L20 7.2v9.6l-8 4.4-8-4.4V7.2l8-4.4z" />
      <path d="M12 12l8-4.8" />
      <path d="M12 12v9.2" />
      <path d="M12 12L4 7.2" />
    </svg>
  );
}

export function WrenchIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M14.7 6.3a4.5 4.5 0 00-5.9 5.9L4.2 16.8a1.8 1.8 0 002.5 2.5l4.6-4.6a4.5 4.5 0 005.9-5.9l-2.6 2.6-2.1-2.1 2.2-3z" />
    </svg>
  );
}

export function PlusIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className={className}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function PlayArrowIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M7.5 5.6c0-1.1 1.2-1.8 2.1-1.2l10.2 6.4c.9.5.9 1.9 0 2.4L9.6 19.6c-.9.6-2.1-.1-2.1-1.2V5.6z" />
    </svg>
  );
}

export function TrashIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M4 7h16" />
      <path d="M9 7V4.5A1.5 1.5 0 0110.5 3h3A1.5 1.5 0 0115 4.5V7" />
      <path d="M6.5 7l.8 12a2 2 0 002 1.9h5.4a2 2 0 002-1.9l.8-12" />
    </svg>
  );
}

export function EditIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M16.5 3.8a2.2 2.2 0 013.1 3.1L7.8 18.7 3.5 20l1.3-4.3L16.5 3.8z" />
    </svg>
  );
}

export function CopyIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="9" y="9" width="11" height="11" rx="2.5" />
      <path d="M5 15V6.5A2.5 2.5 0 017.5 4H16" />
    </svg>
  );
}

export function SearchIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.6-3.6" />
    </svg>
  );
}

export function PrinterIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M7 8V4h10v4" />
      <rect x="3" y="8" width="18" height="8" rx="2.5" />
      <rect x="7" y="14" width="10" height="6" rx="1" />
    </svg>
  );
}

export function SparkIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 2.5l2.2 6.3 6.3 2.2-6.3 2.2L12 19.5l-2.2-6.3-6.3-2.2 6.3-2.2L12 2.5z" />
    </svg>
  );
}

export function SlidersIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" className={className}>
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </svg>
  );
}

export function CheckIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export function CloseIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}
