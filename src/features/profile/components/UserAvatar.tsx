"use client";

import React, { useTransition } from "react";
import { Camera, User } from "lucide-react";
import { updateAvatar } from "../actions";

export default function UserAvatar({ imageUrl, firstName }: { imageUrl?: string; firstName: string }) {
  const [isPending, startTransition] = useTransition();
  const initial = firstName ? firstName.charAt(0).toUpperCase() : "B";

  const handleChangeAvatar = () => {
    // Pro MVP aplikaci použijeme jednoduchý prompt pro zadání URL adresy obrázku.
    // Později to lze nahradit Cloudinary nebo AWS S3 uploadem.
    const newUrl = window.prompt("Zadejte URL adresu vašeho nového avataru (např. z internetu):", imageUrl || "");
    if (newUrl !== null) {
      startTransition(async () => {
        try {
          await updateAvatar(newUrl);
        } catch (error) {
          alert("Nepodařilo se aktualizovat avatar.");
        }
      });
    }
  };

  return (
    <div className="relative group">
      {/* Vlastní Avatar */}
      <div className="relative h-32 w-32 overflow-hidden rounded-4xl bg-linear-to-br from-accent to-accent/50 shadow-2xl shadow-accent/30 transition-all duration-500 ease-out group-hover:-translate-y-2 group-hover:scale-105 group-hover:shadow-accent/50 group-hover:rounded-full cursor-pointer" onClick={handleChangeAvatar}>
        {imageUrl ? (
          <img src={imageUrl} alt="Avatar" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-white">
            {firstName ? (
              <span className="text-5xl font-black">{initial}</span>
            ) : (
              <User size={48} strokeWidth={2.5} />
            )}
          </div>
        )}
        
        {/* Overlay po najetí myší */}
        <div className="absolute inset-0 bg-black/40 opacity-0 backdrop-blur-sm transition-opacity duration-300 flex items-center justify-center group-hover:opacity-100">
          <Camera className="text-white" size={32} />
        </div>
      </div>

      {/* Dekorativní bublinky */}
      <div className="absolute -bottom-2 -right-2 h-8 w-8 rounded-full bg-accent text-white flex items-center justify-center shadow-lg transition-transform duration-500 group-hover:scale-125 group-hover:rotate-12">
         <span className="text-lg">✨</span>
      </div>
    </div>
  );
}