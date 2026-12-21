"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useRef, useState } from "react";

/** Landing-page demo video: autoplay, loop, muted by default (sound can be turned on). */
export function DemoVideo({ src, poster }: { src: string; poster: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);

  const toggleSound = () => {
    const v = ref.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
    if (v.paused) void v.play();
  };

  return (
    <div className="relative overflow-hidden rounded-[22px] bg-ink-990">
      <video
        ref={ref}
        src={src}
        poster={poster}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        className="block aspect-video w-full"
        aria-label="Démonstration de NORIA : import et validation de documents, quatre exemples de questions, tableau de bord administrateur"
      />
      <button
        onClick={toggleSound}
        className="absolute bottom-4 right-4 inline-flex h-9 items-center gap-2 rounded-full bg-black/40 px-3.5 text-[12.5px] font-medium text-white backdrop-blur transition hover:bg-black/60"
        aria-label={muted ? "Activer le son" : "Couper le son"}
      >
        {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
        {muted ? "Son coupé" : "Son activé"}
      </button>
    </div>
  );
}
