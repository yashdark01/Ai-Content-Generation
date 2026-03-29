"use client";

import { GEMINI_MODELS } from "@/lib/models";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setSelectedModel } from "@/store/slices/uiSlice";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function ModelSelector() {
  const dispatch = useAppDispatch();
  const selected = useAppSelector((s) => s.ui.selectedModel);
  const meta = GEMINI_MODELS.find((m) => m.id === selected);

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="model">Gemini model</Label>
      <Select
        value={selected}
        onValueChange={(v) => {
          if (v) dispatch(setSelectedModel(v));
        }}
      >
        <SelectTrigger id="model" className="w-full max-w-md">
          <SelectValue placeholder="Choose model" />
        </SelectTrigger>
        <SelectContent>
          {GEMINI_MODELS.map((m) => (
            <SelectItem key={m.id} value={m.id}>
              {m.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {meta && <p className="text-muted-foreground text-xs">{meta.badge}</p>}
    </div>
  );
}
