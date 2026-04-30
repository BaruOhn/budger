"use client";

import React, { useState, useEffect } from "react";
import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Tag } from "../types";

interface TagModalProps {
  isOpen: boolean;
  onClose: () => void;
  tag?: Tag | null;
}

export default function TagModal({ isOpen, onClose, tag }: TagModalProps) {
  const [name, setName] = useState("");
  const [color, setColor] = useState("#3B82F6");

  useEffect(() => {
    if (tag) {
      setName(tag.name);
      setColor(tag.color || "#3B82F6");
    } else {
      setName("");
      setColor("#3B82F6");
    }
  }, [tag, isOpen]);

  const isEditing = !!tag;

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <form className="flex flex-col gap-8">
        <h2 className="text-2xl font-black text-foreground text-center">
          {isEditing ? "Upravit štítek" : "Nový štítek"}
        </h2>

        <Field label="Název štítku" htmlFor="tag-name">
          <input
            id="tag-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-transparent font-bold text-foreground outline-none"
            placeholder="Např. Dovolená, Vedlejšák..."
          />
        </Field>

        <Field label="Barva štítku" htmlFor="tag-color">
          <div className="flex items-center gap-4 w-full">
            <input
              id="tag-color"
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-10 w-20 cursor-pointer rounded-lg border-none bg-transparent"
            />
            <span className="font-mono text-sm text-foreground-muted">{color.toUpperCase()}</span>
          </div>
        </Field>

        <Button variant="primary" type="submit" className="h-16">
          {isEditing ? "Uložit změny" : "Vytvořit štítek"}
        </Button>
      </form>
    </Modal>
  );
}