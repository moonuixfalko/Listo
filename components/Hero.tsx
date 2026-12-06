"use client";

import TopNav from "./TopNav";
import { IconPlus } from "./icons";
import { useShell } from "./shell-context";

export default function Hero() {
  const { openCreate } = useShell();

  return (
    <section className="relative isolate flex min-h-[100dvh] flex-col overflow-hidden bg-espresso-deep">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/hero-still-life.webp"
        alt="Susunan kosmetik dan botol di atas meja dengan cahaya hangat"
        fetchPriority="high"
        className="absolute inset-0 -z-20 h-full w-full object-cover"
      />

      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(18,10,5,0.78)_0%,rgba(18,10,5,0.28)_28%,rgba(18,10,5,0.12)_46%,rgba(18,10,5,0.55)_72%,rgba(18,10,5,0.9)_100%)]"
      />

      <TopNav tone="overImage" />

      <div className="flex flex-1 items-end justify-center pb-[6.5vh] pt-24">
        <div className="w-full max-w-[1440px] px-6 md:px-14">
          <div className="mx-auto max-w-[1180px] text-center">
            <div className="flex animate-rise justify-center md:justify-start md:pl-[22%]">
              <span className="inline-flex items-center rounded-full bg-paper px-6 py-2 font-display text-[17px] leading-none text-espresso shadow-[0_10px_30px_-18px_rgba(10,6,3,0.9)]">
                Falko Mineia
              </span>
            </div>

            <h1 className="clamp-title animate-rise mt-4 font-brand leading-[0.8] tracking-[0.015em] text-cream [animation-delay:120ms] [text-shadow:0_22px_60px_rgba(12,7,3,0.5)] md:mt-5">
              WiShLiST
            </h1>

            <p className="clamp-script animate-rise mt-3 text-right font-display italic leading-[0.9] text-cream [animation-delay:320ms] [text-shadow:0_18px_50px_rgba(12,7,3,0.55)] md:mt-8 md:pr-[16%]">
              Stuff
            </p>

            <button
              type="button"
              onClick={() => openCreate()}
              className="animate-rise mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-tan px-7 font-sans text-[13px] tracking-[0.02em] text-espresso transition-colors duration-500 ease-[var(--ease-listo)] hover:bg-tan-deep [animation-delay:460ms] md:mt-10"
            >
              <IconPlus className="h-4 w-4" />
              Add To Cart
            </button>
          </div>
        </div>
      </div>

      <div className="px-6 pb-20 md:px-14 md:pb-[5.5rem]">
        <div className="mx-auto max-w-[1440px] border-t rule-cream" />
      </div>
    </section>
  );
}
