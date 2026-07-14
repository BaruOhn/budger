"use client";

import {
  useEffect,
  useState,
  useTransition,
} from "react";

import {
  Camera,
  User,
} from "lucide-react";

import { updateAvatar } from "../actions";

export default function UserAvatar({
  imageUrl,
  firstName,
}: {
  imageUrl?: string | null;
  firstName: string;
}) {
  const [
    currentImageUrl,
    setCurrentImageUrl,
  ] = useState(imageUrl ?? "");

  const [
    isPending,
    startTransition,
  ] = useTransition();

  useEffect(() => {
    setCurrentImageUrl(
      imageUrl ?? "",
    );
  }, [imageUrl]);

  const initial =
    firstName
      .trim()
      .charAt(0)
      .toUpperCase() || "B";

  const handleChangeAvatar = () => {
    const newUrl =
      window.prompt(
        "Zadejte URL profilového obrázku. Prázdná hodnota obrázek odstraní.",
        currentImageUrl,
      );

    if (newUrl === null) {
      return;
    }

    const normalizedUrl =
      newUrl.trim();

    startTransition(async () => {
      try {
        await updateAvatar(
          normalizedUrl,
        );

        setCurrentImageUrl(
          normalizedUrl,
        );
      } catch {
        alert(
          "Profilový obrázek se nepodařilo aktualizovat.",
        );
      }
    });
  };

  return (
    <button
      type="button"
      onClick={handleChangeAvatar}
      disabled={isPending}
      aria-label="Změnit profilový obrázek"
      className="
        group relative
        size-24 shrink-0
        overflow-hidden
        rounded-3xl
        bg-primary-subtle
        text-primary
        ring-1 ring-border
        transition-[opacity,transform,box-shadow]
        hover:scale-[1.02]
        hover:ring-primary/30
        focus-visible:outline-none
        focus-visible:ring-4
        focus-visible:ring-focus-ring/30
        disabled:pointer-events-none
        disabled:opacity-60
        md:size-28
      "
    >
      {currentImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={currentImageUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="size-full object-cover"
        />
      ) : (
        <span className="flex size-full items-center justify-center">
          {firstName ? (
            <span className="text-4xl font-black md:text-5xl">
              {initial}
            </span>
          ) : (
            <User
              size={40}
              aria-hidden
            />
          )}
        </span>
      )}

      <span
        className="
          absolute inset-0
          flex items-center justify-center
          bg-overlay
          text-white
          opacity-0
          transition-opacity
          group-hover:opacity-100
          group-focus-visible:opacity-100
        "
      >
        <Camera
          size={24}
          aria-hidden
        />
      </span>
    </button>
  );
}