"use client";

import "react-phone-number-input/style.css";
import PhoneInput from "react-phone-number-input";
import flags from "react-phone-number-input/flags";
import { cn } from "@/lib/utils";

interface PhoneNumberFieldProps {
  id: string;
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  ariaInvalid?: boolean;
  className?: string;
}

export function PhoneNumberField({
  id,
  value,
  onChange,
  placeholder = "+880 1711-000000",
  required = false,
  disabled = false,
  ariaInvalid = false,
  className,
}: PhoneNumberFieldProps) {
  return (
    <PhoneInput
      id={id}
      international
      flags={flags}
      defaultCountry="BD"
      countryCallingCodeEditable={false}
      placeholder={placeholder}
      required={required}
      disabled={disabled}
      aria-invalid={ariaInvalid ? "true" : "false"}
      value={value || undefined}
      onChange={(nextVal) => onChange(nextVal ? String(nextVal) : "")}
      className={cn(
        "kcalio-phone-input",
        ariaInvalid && "border-destructive",
        className,
      )}
    />
  );
}
