"use client";

import { motion } from "framer-motion";

export default function DomainNode({ domain }: any) {
  return (
    <motion.div
      initial={{
        opacity: 0,
        scale: 0.7
      }}
      animate={{
        opacity: 1,
        scale: 1
      }}
      whileHover={{
        scale: 1.08
      }}
      transition={{
        duration: 0.4
      }}
      className="absolute cursor-pointer"
      style={{
        left: `calc(50% + ${domain.x}px)`,
        top: `calc(50% + ${domain.y}px)`
      }}
    >

      <div
        className="
          w-32
          h-32
          rounded-3xl
          backdrop-blur-xl
          border
          border-white/40
          flex
          flex-col
          items-center
          justify-center
          shadow-xl
        "
        style={{
          background: "rgba(255,255,255,0.55)"
        }}
      >

        {/* title */}
        <div className="text-lg font-semibold">
          {domain.name}
        </div>

        {/* progress bar */}
        <div
          className="
            mt-3
            w-20
            h-2
            bg-slate-200
            rounded-full
            overflow-hidden
          "
        >
          <div
            className="h-full bg-cyan-400"
            style={{
              width: `${domain.progress}%`
            }}
          />
        </div>

        {/* percent */}
        <div className="mt-2 text-sm text-slate-500">
          {domain.progress}%
        </div>

      </div>

    </motion.div>
  );
}