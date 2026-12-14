"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Award, ArrowLeft, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/primitives";

export function WonCelebration({
  open,
  leadName,
  returnHref,
  onClose,
}: {
  open: boolean;
  leadName: string;
  returnHref: string;
  onClose: () => void;
}) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open || prefersReducedMotion) return;

    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
      colors: ["#4f46e5", "#10b981", "#f59e0b", "#0ea5e9"],
    });
  }, [open, prefersReducedMotion]);

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
          />
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: 12 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 8 }}
            transition={{ duration: 0.22 }}
            className="relative z-10 w-full max-w-md bg-white rounded-3xl border border-emerald-200 shadow-2xl p-8 text-center"
          >
            <div className="mx-auto w-16 h-16 rounded-2xl bg-[#0c0c0e] text-[#80ff2e] flex items-center justify-center mb-4">
              <Award className="w-8 h-8" />
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#80ff2e]/25 text-neutral-950 font-mono text-[11px] font-bold uppercase tracking-wider mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              Deal Closed
            </div>
            <h2 className="text-2xl font-black tracking-tight text-neutral-950">
              Congratulations! You closed this lead.
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              <span className="font-semibold text-slate-900">{leadName}</span> has been
              saved as <span className="font-semibold text-emerald-700">Won / Closed</span>.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row gap-2.5 justify-center">
              <Link href={returnHref} className="w-full sm:w-auto">
                <Button variant="success" className="w-full">
                  <ArrowLeft className="w-4 h-4" />
                  Return to Lead List
                </Button>
              </Link>
              <Button variant="outline" onClick={onClose} className="w-full sm:w-auto">
                Stay on Lead
              </Button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
