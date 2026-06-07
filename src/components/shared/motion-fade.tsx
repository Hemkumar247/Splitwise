"use client";

import type { HTMLMotionProps } from "framer-motion";
import { motion } from "framer-motion";

export function MotionFade({
  children,
  ...props
}: HTMLMotionProps<"div">) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.36, ease: "easeOut" }}
      {...props}
    >
      {children}
    </motion.div>
  );
}
