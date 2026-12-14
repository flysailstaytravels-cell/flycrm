import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function AuthSplitShell({
  headline,
  subcopy,
  children,
}: {
  headline: string;
  subcopy: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#f5f5f7]">
      {/* Left Editorial Dark Panel */}
      <div className="hidden lg:flex lg:col-span-5 relative bg-[#0c0c0e] text-white flex-col justify-between p-10 overflow-hidden">
        <Image
          src="/images/hero-founder.jpg"
          alt="FlyCRM studio workspace"
          fill
          priority
          sizes="42vw"
          className="object-cover object-right opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/75" />

        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-white text-black flex items-center justify-center">
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M22 2L11 13" />
                <path d="M22 2L15 22l-4-9-9-4 20-7z" />
              </svg>
            </span>
            <span className="font-black text-xl tracking-[-0.04em]">FlyCRM</span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-widest uppercase text-white/75 hover:text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Home
          </Link>
        </div>

        <div className="relative z-10 space-y-4 max-w-md">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#80ff2e] text-black font-mono text-[10px] font-bold tracking-widest uppercase">
            LEAD WORKSPACE
          </span>
          <h2 className="text-4xl font-black tracking-[-0.04em] leading-[0.98]">
            {headline}
          </h2>
          <p className="text-sm text-white/75 leading-relaxed">{subcopy}</p>
        </div>
      </div>

      {/* Right Form Area */}
      <div className="lg:col-span-7 flex flex-col items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-md mb-4 flex items-center justify-between lg:hidden">
          <Link href="/" className="inline-flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-[#0c0c0e] text-white flex items-center justify-center">
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M22 2L11 13" />
                <path d="M22 2L15 22l-4-9-9-4 20-7z" />
              </svg>
            </span>
            <span className="font-black text-lg tracking-[-0.04em] text-black">
              FlyCRM
            </span>
          </Link>
          <Link
            href="/"
            className="font-mono text-[11px] uppercase tracking-wider text-neutral-500 hover:text-black"
          >
            ← Home
          </Link>
        </div>
        {children}
      </div>
    </div>
  );
}
