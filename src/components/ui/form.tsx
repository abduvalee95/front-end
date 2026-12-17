import * as React from "react"

import { cn } from "@/lib/utils"
import { Label } from "@/components/ui/label"
import { DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

/**
 * Shared form-field layout: label, required mark, control, then either an
 * error or a hint. Keeps field rhythm and validation feedback identical in
 * every modal and settings form.
 */
function FormField({
  label,
  htmlFor,
  required,
  error,
  hint,
  icon,
  className,
  children,
}: {
  label: React.ReactNode
  htmlFor?: string
  required?: boolean
  error?: React.ReactNode
  hint?: React.ReactNode
  icon?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <div data-slot="form-field" className={cn("space-y-1.5", className)}>
      <Label htmlFor={htmlFor} className="gap-1.5 text-h4 text-foreground">
        {icon ? (
          <span aria-hidden="true" className="text-muted-foreground [&_svg]:size-3.5">
            {icon}
          </span>
        ) : null}
        <span>{label}</span>
        {required ? (
          <>
            {' '}
            <span aria-hidden="true" className="text-danger">*</span>
          </>
        ) : null}
      </Label>
      {children}
      {error ? (
        <p role="alert" className="text-caption text-danger-emphasis">
          {error}
        </p>
      ) : hint ? (
        <p className="text-caption text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}

function FormSection({
  title,
  icon,
  className,
  children,
}: {
  title?: React.ReactNode
  icon?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <section data-slot="form-section" className={cn("space-y-4", className)}>
      {title ? (
        <div className="flex items-center gap-1.5 text-caption uppercase tracking-wider text-muted-foreground [&_svg]:size-3.5">
          {icon}
          <span>{title}</span>
        </div>
      ) : null}
      {children}
    </section>
  )
}

function FormModalHeader({
  icon,
  title,
  description,
  tone = "primary",
}: {
  icon: React.ReactNode
  title: React.ReactNode
  description?: React.ReactNode
  tone?: "primary" | "success" | "danger"
}) {
  const tones = {
    primary: "bg-primary-muted text-primary-emphasis",
    success: "bg-success-muted text-success-emphasis",
    danger: "bg-danger-muted text-danger-emphasis",
  }
  return (
    <DialogHeader>
      <div className="flex items-start gap-3.5">
        <div
          aria-hidden="true"
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-control [&_svg]:size-5",
            tones[tone]
          )}
        >
          {icon}
        </div>
        <div className="min-w-0 space-y-1">
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </div>
      </div>
    </DialogHeader>
  )
}

export { FormField, FormSection, FormModalHeader }
