import { ArrowRight } from "lucide-react"
import Link from "next/link"

import { cn } from "@/lib/utils"

export function InteractiveHoverButton({
  children,
  className,
  href,
  documentLink = false,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  href?: string
  documentLink?: boolean
}) {
  const classes = cn(
    "group relative inline-flex min-h-11 w-auto cursor-pointer items-center overflow-hidden rounded-none border border-border bg-background p-2 px-6 text-center text-sm font-semibold text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
    className
  )
  const content = (
    <>
      <div className="flex items-center justify-center gap-2">
        <div className="bg-primary h-2 w-2 rounded-full transition-all duration-300 group-hover:scale-[100.8]"></div>
        <span className="inline-block transition-all duration-300 group-hover:translate-x-12 group-hover:opacity-0">
          {children}
        </span>
      </div>
      <div aria-hidden="true" className="text-primary-foreground absolute top-0 z-10 flex h-full w-full translate-x-12 items-center justify-center gap-2 opacity-0 transition-all duration-300 group-hover:-translate-x-5 group-hover:opacity-100">
        <span>{children}</span>
        <ArrowRight aria-hidden="true" className="size-4" />
      </div>
    </>
  )

  if (href && documentLink) {
    return (
      <a href={href} className={classes}>
        {content}
      </a>
    )
  }

  if (href) {
    return (
      <Link href={href} className={classes}>
        {content}
      </Link>
    )
  }

  return (
    <button className={classes} {...props}>
      {content}
    </button>
  )
}
