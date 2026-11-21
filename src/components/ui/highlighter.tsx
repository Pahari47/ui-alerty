"use client"

import { useLayoutEffect, useRef } from "react"
import type React from "react"
import { useInView } from "motion/react"
import { annotate, annotationGroup } from "rough-notation"
import { type RoughAnnotation } from "rough-notation/lib/model"

type AnnotationAction =
  | "highlight"
  | "underline"
  | "box"
  | "circle"
  | "strike-through"
  | "crossed-off"
  | "bracket"

interface HighlighterProps {
  children: React.ReactNode
  action?: AnnotationAction
  color?: string
  strokeWidth?: number
  animationDuration?: number
  iterations?: number
  padding?: number
  multiline?: boolean
  isView?: boolean
  underline?: boolean
  underlineColor?: string
}

export function Highlighter({
  children,
  action = "highlight",
  color = "var(--marker)",
  strokeWidth = 1.5,
  animationDuration = 600,
  iterations = 2,
  padding = 2,
  multiline = true,
  isView = false,
  underline = false,
  underlineColor = "var(--brand)",
}: HighlighterProps) {
  const elementRef = useRef<HTMLSpanElement>(null)

  const isInView = useInView(elementRef, {
    once: true,
    margin: "-10%",
  })

  // If isView is false, always show. If isView is true, wait for inView
  const shouldShow = !isView || isInView

  useLayoutEffect(() => {
    const element = elementRef.current
    if (!shouldShow || !element) return

    let annotations: RoughAnnotation[] = []
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    const markerColor = (value: string) => {
      if (!value.includes("var(")) return value
      const previous = element.style.color
      element.style.color = value
      const resolved = getComputedStyle(element).color
      element.style.color = previous
      if (resolved.startsWith("#")) return resolved
      const channels = resolved.match(/[\d.]+/g)?.slice(0, 3).map(Number)
      if (!channels || channels.length < 3) return resolved
      const scale = resolved.includes("srgb") ? 255 : 1
      const hex = channels
        .map((channel) => Math.round(channel * scale).toString(16).padStart(2, "0"))
        .join("")
      return `#${hex}`
    }

    const draw = () => {
      annotations.forEach((annotation) => annotation.remove())
      const shared = {
        animationDuration: reduceMotion ? 0 : animationDuration,
        iterations: reduceMotion ? 1 : iterations,
        padding,
        multiline,
      }
      annotations = [
        annotate(element, {
          ...shared,
          type: action,
          color: markerColor(color),
          strokeWidth,
        }),
      ]
      if (underline && action !== "underline") {
        annotations.push(
          annotate(element, {
            ...shared,
            type: "underline",
            color: markerColor(underlineColor),
            strokeWidth: 2,
          }),
        )
      }
      annotationGroup(annotations).show()
    }

    draw()

    const resizeObserver = new ResizeObserver(() => {
      annotations.forEach((annotation) => {
        annotation.hide()
        annotation.show()
      })
    })
    resizeObserver.observe(element)

    const themeObserver = new MutationObserver(draw)
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    })
    const scheme = window.matchMedia("(prefers-color-scheme: dark)")
    scheme.addEventListener("change", draw)

    return () => {
      annotations.forEach((annotation) => annotation.remove())
      resizeObserver.disconnect()
      themeObserver.disconnect()
      scheme.removeEventListener("change", draw)
    }
  }, [
    shouldShow,
    action,
    color,
    strokeWidth,
    animationDuration,
    iterations,
    padding,
    multiline,
    underline,
    underlineColor,
  ])

  return (
    <span ref={elementRef} className="relative inline bg-transparent">
      {children}
    </span>
  )
}
