import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 rounded-control border border-input bg-card px-3 py-2 text-body text-foreground transition-[border-color,box-shadow,background-color] outline-none",
        "file:mr-3 file:inline-flex file:h-6 file:items-center file:border-0 file:bg-transparent file:text-body-sm file:text-foreground",
        "placeholder:text-muted-foreground/75",
        "hover:border-muted-foreground/35",
        "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25",
        "disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-muted/60 disabled:opacity-60",
        "aria-invalid:border-danger aria-invalid:ring-3 aria-invalid:ring-danger/20",
        "dark:bg-input/30 dark:hover:border-muted-foreground/45 dark:disabled:bg-input/60 dark:aria-invalid:border-danger/70",
        className
      )}
      {...props}
    />
  )
}

export { Input }
