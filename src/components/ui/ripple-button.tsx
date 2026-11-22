"use client"

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react"

import Link from "next/link"

import { cn } from "@/lib/utils"

interface RippleButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  href?: string
  documentLink?: boolean
  rippleColor?: string
  duration?: string
}

type RippleItem = {
  x: number
  y: number
  size: number
  key: number
}

function ButtonRipple({
  ripple,
  duration,
  rippleColor,
  onDone,
}: {
  ripple: RippleItem
  duration: string
  rippleColor: string
  onDone: (key: number) => void
}) {
  useEffect(() => {
    const timeout = setTimeout(
      () => {
        onDone(ripple.key)
      },
      parseInt(duration, 10)
    )

    return () => {
      clearTimeout(timeout)
    }
  }, [duration, onDone, ripple.key])

  return (
    <span
      className="animate-rippling bg-background absolute rounded-full opacity-30"
      style={
        {
          width: `${ripple.size}px`,
          height: `${ripple.size}px`,
          top: `${ripple.y}px`,
          left: `${ripple.x}px`,
          backgroundColor: rippleColor,
          transform: `scale(0)`,
          "--duration": duration,
        } as React.CSSProperties
      }
    />
  )
}

export const RippleButton = React.forwardRef<
  HTMLButtonElement,
  RippleButtonProps
>(
  (
    {
      className,
      children,
      href,
      documentLink = false,
      rippleColor = "var(--on-accent)",
      duration = "600ms",
      onClick,
      onMouseEnter,
      ...props
    },
    ref
  ) => {
    const [buttonRipples, setButtonRipples] = useState<Array<RippleItem>>([])
    const nextKeyRef = useRef(0)

    const removeRipple = useCallback((key: number) => {
      setButtonRipples((prevRipples) =>
        prevRipples.filter((ripple) => ripple.key !== key)
      )
    }, [])

    const createRipple = (event: {
      currentTarget: HTMLElement
      clientX: number
      clientY: number
    }) => {
      const button = event.currentTarget
      const rect = button.getBoundingClientRect()
      const size = Math.max(rect.width, rect.height)
      const x = event.clientX - rect.left - size / 2
      const y = event.clientY - rect.top - size / 2

      nextKeyRef.current += 1
      const newRipple = { x, y, size, key: nextKeyRef.current }
      setButtonRipples((prevRipples) => [...prevRipples, newRipple])
    }

    const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
      createRipple(event)
      onClick?.(event)
    }

    const handleMouseEnter = (event: MouseEvent<HTMLElement>) => {
      createRipple(event)
      onMouseEnter?.(event as MouseEvent<HTMLButtonElement>)
    }

    const classes = cn(
      "relative flex min-h-11 cursor-pointer items-center justify-center overflow-hidden rounded-none border border-transparent bg-accent px-5 text-center text-sm font-semibold text-on-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
      className
    )
    const content = (
      <>
        <div className="relative z-10">{children}</div>
        <span className="pointer-events-none absolute inset-0">
          {buttonRipples.map((ripple) => (
            <ButtonRipple
              key={ripple.key}
              duration={duration}
              onDone={removeRipple}
              ripple={ripple}
              rippleColor={rippleColor}
            />
          ))}
        </span>
      </>
    )

    if (href && documentLink) {
      return (
        <a
          href={href}
          className={classes}
          onClick={createRipple}
          onMouseEnter={handleMouseEnter}
        >
          {content}
        </a>
      )
    }

    if (href) {
      return (
        <Link
          href={href}
          className={classes}
          onClick={createRipple}
          onMouseEnter={handleMouseEnter}
        >
          {content}
        </Link>
      )
    }

    return (
      <button
        className={classes}
        onClick={handleClick}
        onMouseEnter={handleMouseEnter}
        ref={ref}
        {...props}
      >
        {content}
      </button>
    )
  }
)

RippleButton.displayName = "RippleButton"
