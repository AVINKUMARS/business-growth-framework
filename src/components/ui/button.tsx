import type { ButtonHTMLAttributes } from "react";


export function Button({
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`inline-flex items-center justify-center px-4 py-2 rounded-lg font-medium transition ${className}`}
      {...props}
    />
  );
}
