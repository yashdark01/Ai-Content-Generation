"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

type Props = {
  onSubmit: (prompt: string) => void;
  disabled?: boolean;
};

export function ChatInput({ onSubmit, disabled }: Props) {
  const [value, setValue] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSubmit(trimmed);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <Label htmlFor="prompt">Prompt</Label>
      <Textarea
        id="prompt"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Describe the report you want to generate..."
        rows={5}
        disabled={disabled}
        className="min-h-[120px] resize-y"
      />
      <Button type="submit" disabled={disabled || !value.trim()}>
        Generate
      </Button>
    </form>
  );
}
