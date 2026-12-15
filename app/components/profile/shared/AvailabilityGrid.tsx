"use client";

import { useState } from "react";
import { Plus, X, Clock } from "lucide-react";

type TimeSlot = {
  start: string;
  end: string;
};

type AvailabilityData = {
  [day: string]: TimeSlot[];
};

interface AvailabilityGridProps {
  availability: AvailabilityData;
  onChange: (availability: AvailabilityData) => void;
  disabled?: boolean;
}

const DAYS = [
  { key: "monday", label: "Monday" },
  { key: "tuesday", label: "Tuesday" },
  { key: "wednesday", label: "Wednesday" },
  { key: "thursday", label: "Thursday" },
  { key: "friday", label: "Friday" },
  { key: "saturday", label: "Saturday" },
  { key: "sunday", label: "Sunday" },
];

const TIME_OPTIONS = [
  "06:00", "06:30", "07:00", "07:30", "08:00", "08:30", "09:00", "09:30",
  "10:00", "10:30", "11:00", "11:30", "12:00", "12:30", "13:00", "13:30",
  "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30",
  "18:00", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00", "21:30",
  "22:00", "22:30", "23:00",
];

export default function AvailabilityGrid({
  availability,
  onChange,
  disabled = false,
}: AvailabilityGridProps) {
  const [editingDay, setEditingDay] = useState<string | null>(null);
  const [newSlot, setNewSlot] = useState<TimeSlot>({ start: "09:00", end: "17:00" });

  const addSlot = (day: string) => {
    const currentSlots = availability[day] || [];
    onChange({
      ...availability,
      [day]: [...currentSlots, { ...newSlot }],
    });
    setEditingDay(null);
    setNewSlot({ start: "09:00", end: "17:00" });
  };

  const removeSlot = (day: string, index: number) => {
    const currentSlots = availability[day] || [];
    onChange({
      ...availability,
      [day]: currentSlots.filter((_, i) => i !== index),
    });
  };

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(":");
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? "PM" : "AM";
    const formattedHour = hour % 12 || 12;
    return `${formattedHour}:${minutes} ${ampm}`;
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1 text-sm text-stone-500 dark:text-stone-400">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4" />
          <span>Set your weekly availability windows</span>
        </div>
        <p className="text-xs text-stone-400 dark:text-stone-500 ml-6">
          Add wide blocks like 9:00 AM – 2:30 PM. The system automatically
          splits each window into 30-minute slots that learners can book.
        </p>
      </div>

      <div className="space-y-3">
        {DAYS.map(({ key, label }) => {
          const daySlots = availability[key] || [];
          const isEditing = editingDay === key;

          return (
            <div
              key={key}
              className="rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-700 dark:bg-stone-800"
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-stone-900 dark:text-white">
                  {label}
                </span>
                {!disabled && !isEditing && (
                  <button
                    type="button"
                    onClick={() => setEditingDay(key)}
                    className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400"
                  >
                    <Plus className="h-4 w-4" />
                    Add window
                  </button>
                )}
              </div>

              {/* Existing slots */}
              {daySlots.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {daySlots.map((slot, index) => (
                    <div
                      key={index}
                      className="inline-flex items-center gap-2 rounded-full bg-green-100 px-3 py-1 text-sm text-green-700 dark:bg-green-900/30 dark:text-green-400"
                    >
                      {formatTime(slot.start)} - {formatTime(slot.end)}
                      {!disabled && (
                        <button
                          type="button"
                          onClick={() => removeSlot(key, index)}
                          className="rounded-full p-0.5 hover:bg-green-200 dark:hover:bg-green-800"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {daySlots.length === 0 && !isEditing && (
                <p className="mt-2 text-sm text-stone-400">No availability set</p>
              )}

              {/* Add slot form */}
              {isEditing && (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <select
                      value={newSlot.start}
                      onChange={(e) =>
                        setNewSlot({ ...newSlot, start: e.target.value })
                      }
                      className="rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-sm dark:border-stone-600 dark:bg-stone-700 dark:text-white"
                    >
                      {TIME_OPTIONS.map((time) => (
                        <option key={time} value={time}>
                          {formatTime(time)}
                        </option>
                      ))}
                    </select>
                    <span className="text-stone-500">to</span>
                    <select
                      value={newSlot.end}
                      onChange={(e) =>
                        setNewSlot({ ...newSlot, end: e.target.value })
                      }
                      className="rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-sm dark:border-stone-600 dark:bg-stone-700 dark:text-white"
                    >
                      {TIME_OPTIONS.map((time) => (
                        <option key={time} value={time}>
                          {formatTime(time)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => addSlot(key)}
                      className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingDay(null)}
                      className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-600 dark:text-stone-300 dark:hover:bg-stone-700"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
