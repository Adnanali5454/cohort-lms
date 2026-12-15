"use client";

import { motion } from "framer-motion";
import { cn } from "@/app/lib/utils";

export const AnimatedCard = ({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      whileHover={{ scale: 1.02, transition: { duration: 0.2 } }}
      className={cn(
        "rounded-xl border border-stone-200 bg-white p-6 shadow-none transition-shadow hover:shadow-sm dark:border-stone-800 dark:bg-stone-900",
        className
      )}
    >
      {children}
    </motion.div>
  );
};

export const AnimatedGridItem = ({
  children,
  className,
  index = 0,
}: {
  children: React.ReactNode;
  className?: string;
  index?: number;
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{
        duration: 0.3,
        delay: index * 0.1,
        ease: "easeOut",
      }}
      whileHover={{ y: -5, transition: { duration: 0.2 } }}
      className={cn(className)}
    >
      {children}
    </motion.div>
  );
};
