"use client";

import { PrinterIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintButton() {
  return (
    <Button variant="outline" className="h-10 px-4" onClick={() => window.print()}>
      <PrinterIcon /> Print or save as PDF
    </Button>
  );
}
