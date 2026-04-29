"use client";

import React, { useEffect } from "react";
import { cn } from "@/shared/lib/utils";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}

export default function Modal({ isOpen, onClose, children, className }: ModalProps) {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-background/70 backdrop-blur-[2px] transition-opacity" 
        onClick={onClose} 
      />

      {/* Container okna */}
      <div
        className={cn(
          "relative bg-surface shadow-2xl transition-all duration-300",
          "w-[min(680px,calc(100vw-2rem))] rounded-4xl", // Desktop
          "max-lg:fixed max-lg:bottom-0 max-lg:left-0 max-lg:right-0 max-lg:h-[85dvh] max-lg:w-full max-lg:rounded-b-none max-lg:rounded-t-4xl", // Mobile
          className
        )}
        role="dialog"
        aria-modal="true"
      >
        {/* Handle pro mobilní zařízení (vizuální prvek) */}
        <div className="mx-auto mt-3 h-1.5 w-12 rounded-full bg-border lg:hidden" />
        
        <div className="h-full overflow-y-auto p-5 pb-10 md:p-8">
          {children}
        </div>
      </div>
    </div>
  );
}