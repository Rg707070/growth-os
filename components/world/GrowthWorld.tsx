"use client";

import { motion } from "framer-motion";
import AvatarCore from "./AvatarCore";
import OrbitMap from "./OrbitMap";

export default function GrowthWorld() {
  return (
    <main className="relative w-full h-screen overflow-hidden">

      {/* ocean glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(14,165,233,0.15),transparent_60%)]" />

      {/* floating ambient lights */}
      <div className="absolute inset-0 opacity-40">

        <div
          className="
            absolute
            top-20
            left-20
            w-72
            h-72
            bg-cyan-200
            blur-3xl
            rounded-full
          "
        />

        <div
          className="
            absolute
            bottom-20
            right-20
            w-96
            h-96
            bg-sky-100
            blur-3xl
            rounded-full
          "
        />

      </div>

      {/* center world */}
      <div className="relative z-10 flex items-center justify-center h-full">

        <div className="relative">

          <OrbitMap />

          <motion.div
            animate={{
              scale: [1, 1.04, 1]
            }}
            transition={{
              duration: 4,
              repeat: Infinity
            }}
          >
            <AvatarCore />
          </motion.div>

        </div>

      </div>

    </main>
  );
}