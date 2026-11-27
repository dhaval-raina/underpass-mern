"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

/**
 * Sonner toast provider configured with theme-aware styling and custom icons.
 * Renders up to 6 visible toasts with expand behavior, positioned at top-center.
 *
 * Every toast type sits on the popover surface with a hairline border; the
 * semantic color lives only in the icon. The rich-color variables are mapped
 * back to the neutral tokens so `richColors` does not tint the whole toast.
 */
const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      expand
      visibleToasts={6}
      offset={16}
      icons={{
        success: (
          <CircleCheckIcon className="size-4 text-positive" strokeWidth={1.5} />
        ),
        info: (
          <InfoIcon className="size-4 text-muted-foreground" strokeWidth={1.5} />
        ),
        warning: (
          <TriangleAlertIcon className="size-4 text-foreground" strokeWidth={1.5} />
        ),
        error: (
          <OctagonXIcon className="size-4 text-destructive" strokeWidth={1.5} />
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin text-muted-foreground" strokeWidth={1.5} />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--success-bg": "var(--popover)",
          "--success-text": "var(--popover-foreground)",
          "--success-border": "var(--border)",
          "--info-bg": "var(--popover)",
          "--info-text": "var(--popover-foreground)",
          "--info-border": "var(--border)",
          "--warning-bg": "var(--popover)",
          "--warning-text": "var(--popover-foreground)",
          "--warning-border": "var(--border)",
          "--error-bg": "var(--popover)",
          "--error-text": "var(--popover-foreground)",
          "--error-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast shadow-[0_8px_24px_rgba(0,0,0,0.06)]!",
          title: "font-medium",
          description: "text-subtle-foreground!",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
