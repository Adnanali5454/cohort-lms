"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Quote, Star } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const testimonials = [
  {
    id: 1,
    quote:
      "Cohort LMS OS transformed our bootcamp operations. We went from managing spreadsheets to having a professional LMS in days. Our NPS jumped from 45 to 72.",
    author: "Priya Mehta",
    role: "Founder & CEO @ CodeCraft Academy",
    rating: 5,
    bgColor: "bg-pink-100 dark:bg-pink-900/30",
    textColor: "text-pink-900 dark:text-pink-100",
    accentColor: "text-pink-500",
  },
  {
    id: 2,
    quote:
      "The cohort-based model is perfect for our corporate training programs. We can now train 500+ employees across 10 batches simultaneously with just 5 trainers.",
    author: "Rahul Sharma",
    role: "Head of L&D @ TechCorp India",
    rating: 5,
    bgColor: "bg-indigo-100 dark:bg-indigo-900/30",
    textColor: "text-indigo-900 dark:text-indigo-100",
    accentColor: "text-indigo-500",
  },
  {
    id: 3,
    quote:
      "White-labeling was a game changer. Our clients see our brand, not a third-party platform. The AI assistant handles 60% of student queries automatically.",
    author: "Sneha Reddy",
    role: "Director of Training @ SkillBridge",
    rating: 5,
    bgColor: "bg-emerald-100 dark:bg-emerald-900/30",
    textColor: "text-emerald-900 dark:text-emerald-100",
    accentColor: "text-emerald-500",
  },
  {
    id: 4,
    quote:
      "We migrated from three different tools to Cohort LMS OS. The unified dashboard and real-time analytics give us insights we never had before.",
    author: "Amit Patel",
    role: "COO @ LearnFirst Education",
    rating: 4,
    bgColor: "bg-amber-100 dark:bg-amber-900/30",
    textColor: "text-amber-900 dark:text-amber-100",
    accentColor: "text-amber-500",
  },
];

export function TestimonialCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(0);

  const goToPrevious = () => {
    setDirection(-1);
    setActiveIndex((current) => (current - 1 + testimonials.length) % testimonials.length);
  };

  const goToNext = () => {
    setDirection(1);
    setActiveIndex((current) => (current + 1) % testimonials.length);
  };

  const currentTestimonial = testimonials[activeIndex];

  const variants = {
    enter: (direction: number) => {
      return {
        x: direction > 0 ? 1000 : -1000,
        opacity: 0,
        rotate: direction > 0 ? 10 : -10,
        scale: 0.9,
      };
    },
    center: {
      zIndex: 1,
      x: 0,
      opacity: 1,
      rotate: 0,
      scale: 1,
    },
    exit: (direction: number) => {
      return {
        zIndex: 0,
        x: direction < 0 ? 1000 : -1000,
        opacity: 0,
        rotate: direction < 0 ? 10 : -10,
        scale: 0.9,
      };
    },
  };

  return (
    <section className="bg-[#fafafa] py-32 dark:bg-[#0a0a0a] overflow-hidden relative">
      {/* Background blobs */}
      <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/2 w-[600px] h-[600px] rounded-full bg-pink-100/50 blur-3xl dark:bg-pink-900/10 pointer-events-none" />
      <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-indigo-100/50 blur-3xl dark:bg-indigo-900/10 pointer-events-none" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section header */}
        <div className="text-center">
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-4xl font-extrabold tracking-tight text-neutral-900 dark:text-white sm:text-5xl"
          >
            Don't just take our word for it
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="mx-auto mt-6 max-w-2xl text-xl text-stone-600 dark:text-stone-400"
          >
            Join hundreds of forward-thinking organizations delivering better learning experiences.
          </motion.p>
        </div>

        {/* Carousel Container */}
        <div className="mt-20 relative h-[500px] sm:h-[400px] max-w-4xl mx-auto flex items-center justify-center">
          <AnimatePresence initial={false} custom={direction}>
            <motion.div
              key={activeIndex}
              custom={direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{
                x: { type: "spring", stiffness: 300, damping: 30 },
                opacity: { duration: 0.2 },
                rotate: { type: "spring", stiffness: 200, damping: 20 },
                scale: { type: "spring", stiffness: 300, damping: 30 }
              }}
              className={`absolute w-full max-w-3xl rounded-[3rem] p-10 sm:p-14 shadow-2xl ${currentTestimonial.bgColor} backdrop-blur-md border border-white/50 dark:border-white/10`}
            >
              <Quote className={`mb-6 h-12 w-12 opacity-50 ${currentTestimonial.accentColor}`} />
              
              <div className="flex gap-1 mb-6">
                {[...Array(5)].map((_, i) => (
                  <Star 
                    key={i} 
                    className={`h-5 w-5 ${i < currentTestimonial.rating ? currentTestimonial.accentColor : "text-stone-300 dark:text-stone-600"} fill-current`} 
                  />
                ))}
              </div>

              <blockquote className={`text-2xl sm:text-3xl font-bold leading-tight ${currentTestimonial.textColor}`}>
                &ldquo;{currentTestimonial.quote}&rdquo;
              </blockquote>

              <div className="mt-10 flex items-center gap-4">
                <div className={`flex h-14 w-14 items-center justify-center rounded-3xl bg-white shadow-sm text-xl font-bold ${currentTestimonial.accentColor} dark:bg-black/50`}>
                  {currentTestimonial.author.charAt(0)}
                </div>
                <div>
                  <p className={`text-lg font-bold ${currentTestimonial.textColor}`}>
                    {currentTestimonial.author}
                  </p>
                  <p className={`font-medium opacity-80 ${currentTestimonial.textColor}`}>
                    {currentTestimonial.role}
                  </p>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Navigation Controls */}
          <div className="absolute top-1/2 -translate-y-1/2 -left-4 sm:-left-12 z-20">
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={goToPrevious}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-xl text-neutral-900 border border-stone-100 hover:bg-stone-50 dark:bg-stone-900 dark:text-white dark:border-stone-800 dark:hover:bg-stone-800"
              aria-label="Previous testimonial"
            >
              <ChevronLeft className="h-6 w-6" />
            </motion.button>
          </div>
          
          <div className="absolute top-1/2 -translate-y-1/2 -right-4 sm:-right-12 z-20">
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={goToNext}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-xl text-neutral-900 border border-stone-100 hover:bg-stone-50 dark:bg-stone-900 dark:text-white dark:border-stone-800 dark:hover:bg-stone-800"
              aria-label="Next testimonial"
            >
              <ChevronRight className="h-6 w-6" />
            </motion.button>
          </div>
        </div>

        {/* Dots indicator */}
        <div className="mt-10 flex justify-center gap-3">
          {testimonials.map((_, index) => (
            <motion.button
              key={index}
              onClick={() => {
                setDirection(index > activeIndex ? 1 : -1);
                setActiveIndex(index);
              }}
              whileHover={{ scale: 1.2 }}
              className={`h-3 rounded-full transition-all duration-300 ${
                index === activeIndex
                  ? "w-10 bg-indigo-500 dark:bg-indigo-400"
                  : "w-3 bg-stone-300 hover:bg-stone-400 dark:bg-stone-700 dark:hover:bg-stone-600"
              }`}
              aria-label={`Go to testimonial ${index + 1}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
