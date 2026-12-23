"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { AddPlantModal } from "./AddPlantModal";

export function AddPlantButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>+ Ajouter une plante</Button>
      <AddPlantModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
