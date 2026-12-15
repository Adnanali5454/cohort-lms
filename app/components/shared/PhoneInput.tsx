"use client";

interface PhoneInputProps {
  value: string;
  onChange: (digits: string) => void;
  error?: string;
  className?: string;
}

/**
 * India phone number input with fixed +91 prefix.
 * `value` and `onChange` deal only with the 10-digit part.
 * The full number (+91XXXXXXXXXX) is composed by the parent before sending to the API.
 */
export default function PhoneInput({ value, onChange, error, className = "" }: PhoneInputProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
    onChange(digits);
  };

  const isInvalid = value.length > 0 && value.length < 10;

  return (
    <div className={className}>
      <div className="flex">
        <span className="flex items-center rounded-l-lg border border-r-0 border-stone-200 bg-stone-100 px-3 py-2 text-sm font-medium text-stone-600 select-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-400">
          +91
        </span>
        <input
          type="tel"
          inputMode="numeric"
          value={value}
          onChange={handleChange}
          maxLength={10}
          placeholder="9876543210"
          className={`w-full rounded-r-lg border px-3 py-2 text-sm focus:outline-none dark:bg-stone-800 dark:text-white ${
            isInvalid || error
              ? "border-red-400 focus:border-red-500 dark:border-red-500"
              : "border-stone-200 focus:border-blue-500 dark:border-stone-700"
          }`}
        />
      </div>
      {(isInvalid || error) && (
        <p className="mt-1 text-xs text-red-500">
          {error ?? "Phone number must be exactly 10 digits"}
        </p>
      )}
    </div>
  );
}
