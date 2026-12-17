import * as React from "react"

import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-20 w-full rounded-control border border-input bg-card px-3 py-2 text-body text-foreground transition-[border-color,box-shadow,background-color] outline-none",
        "placeholder:text-muted-foreground/75",
        "hover:border-muted-foreground/35",
        "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25",
        "disabled:cursor-not-allowed disabled:bg-muted/60 disabled:opacity-60",
        "aria-invalid:border-danger aria-invalid:ring-3 aria-invalid:ring-danger/20",
        "dark:bg-input/30 dark:hover:border-muted-foreground/45 dark:disabled:bg-input/60 dark:aria-invalid:border-danger/70",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
