import type { Ref } from "react";
import { TextInput, type TextInputInstance, type TextInputProps } from "react-native";

import { cn } from "@/lib/utils";
import { useThemeColors } from "@/lib/theme";

interface InputProps extends TextInputProps {
  className?: string;
  ref?: Ref<TextInputInstance>;
}

export function Input({ className, ref, placeholderTextColor, ...props }: InputProps) {
  const colors = useThemeColors();
  return (
    <TextInput
      ref={ref}
      placeholderTextColor={placeholderTextColor ?? colors.mutedForeground}
      className={cn(
        "min-h-[44px] rounded-control bg-input px-4 py-3 text-base text-foreground placeholder:text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}
