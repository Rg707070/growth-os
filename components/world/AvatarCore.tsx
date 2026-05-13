"use client";

import { motion } from "framer-motion";

export default function AvatarCore() {
  return (
    <motion.div
      whileHover={{
        scale: 1.03
      }}
      className="
        relative
        w-40
        h-40
        rounded-full
        backdrop-blur-xl
        border
        border-white/40
        flex
        items-center
        justify-center
        shadow-2xl
      "
      style={{
        background: "rgba(255,255,255,0.55)",
        boxShadow: "0 0 60px rgba(14,165,233,0.35)"
      }}
    >

      {/* glow ring */}
      <div className="absolute inset-0 rounded-full border border-cyan-200 animate-pulse" />

      {/* avatar body */}
      <div
        className="
          w-24
          h-24
          rounded-full
          bg-gradient-to-br
          from-sky-400
          to-cyan-200
        "
      />

      {/* level */}
      <div
        className="
          absolute
          -bottom-4
          px-4
          py-1
          rounded-full
          bg-white/70
          backdrop-blur-lg
          text-sm
          font-medium
        "
      >
        Level 12
      </div>

    </motion.div>
  );
}