import type { InputHTMLAttributes } from "react";

export function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none w-full ${className}`}
      {...props}
    />
  );
}
