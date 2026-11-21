import { type ComponentPropsWithoutRef, type ReactNode } from "react"

import { cn } from "@/lib/utils"

interface BentoGridProps extends ComponentPropsWithoutRef<"div"> {
  children: ReactNode
  className?: string
}

interface BentoCardProps extends ComponentPropsWithoutRef<"div"> {
  name: string
  className?: string
  background: ReactNode
  Icon: React.ElementType
  description: string
}

const BentoGrid = ({ children, className, ...props }: BentoGridProps) => {
  return (
    <div
      className={cn("grid w-full grid-cols-1 gap-4 lg:grid-cols-3", className)}
      {...props}
    >
      {children}
    </div>
  )
}

const BentoCard = ({
  name,
  className,
  background,
  Icon,
  description,
  ...props
}: BentoCardProps) => (
  <div
    className={cn(
      "relative col-span-1 flex flex-col justify-between overflow-hidden rounded-lg border border-border bg-surface lg:col-span-1",
      className,
    )}
    {...props}
  >
    <div>{background}</div>
    <div className="flex flex-col gap-1 p-4">
      <Icon className="size-5 text-text-muted" />
      <h3 className="text-xl font-semibold text-text">{name}</h3>
      <p className="max-w-lg text-sm leading-6 text-text-muted">{description}</p>
    </div>
  </div>
)

export { BentoCard, BentoGrid }
