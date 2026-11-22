"use client"

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react"
import { CircleAlert } from "lucide-react"
import { AnimatedBeam } from "@/components/ui/animated-beam"

export function AlertBeams() {
  const containerRef = useRef<HTMLDivElement>(null)
  const crashRef = useRef<HTMLDivElement>(null)
  const alertyRef = useRef<HTMLDivElement>(null)
  const emailRef = useRef<HTMLDivElement>(null)
  const slackRef = useRef<HTMLDivElement>(null)
  const telegramRef = useRef<HTMLDivElement>(null)
  const discordRef = useRef<HTMLDivElement>(null)
  const webhookRef = useRef<HTMLDivElement>(null)
  const channelRefs = [emailRef, slackRef, telegramRef, discordRef, webhookRef]
  const [reduce, setReduce] = useState(false)

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const apply = () => setReduce(media.matches)
    apply()
    media.addEventListener("change", apply)
    return () => media.removeEventListener("change", apply)
  }, [])

  return (
    <div ref={containerRef} className="relative flex h-72 items-center px-2 sm:px-6" aria-hidden="true">
      <div className="flex w-full items-center justify-between gap-3">
        <div ref={crashRef} className="z-10">
          <IconCircle>
            <CircleAlert className="size-5 text-down" strokeWidth={1.75} />
          </IconCircle>
        </div>
        <div ref={alertyRef} className="z-10 size-16 overflow-hidden rounded-[1.15rem]">
          <img src="/alerty-icon.jpg" alt="" className="size-full scale-125 object-cover" />
        </div>
        <div className="flex flex-col gap-3">
          {CHANNELS.map((channel, index) => (
            <div key={channel.name} ref={channelRefs[index]} className="z-10">
              <IconCircle>{channel.icon}</IconCircle>
            </div>
          ))}
        </div>
      </div>
      <Beam containerRef={containerRef} fromRef={crashRef} toRef={alertyRef} reduce={reduce} />
      {CHANNELS.map((channel, index) => (
        <Beam
          key={channel.name}
          containerRef={containerRef}
          fromRef={alertyRef}
          toRef={channelRefs[index]}
          curvature={channel.curve}
          reduce={reduce}
          delay={index * 0.3}
        />
      ))}
    </div>
  )
}

function Beam({
  containerRef,
  fromRef,
  toRef,
  curvature = 0,
  delay = 0,
  reduce,
}: {
  containerRef: RefObject<HTMLDivElement | null>
  fromRef: RefObject<HTMLElement | null>
  toRef: RefObject<HTMLElement | null>
  curvature?: number
  delay?: number
  reduce: boolean
}) {
  return (
    <AnimatedBeam
      containerRef={containerRef}
      fromRef={fromRef}
      toRef={toRef}
      curvature={curvature}
      pathColor="var(--border-strong)"
      pathOpacity={0.55}
      pathWidth={1.5}
      gradientStartColor="var(--brand)"
      gradientStopColor="var(--brand-text)"
      duration={reduce ? 0 : 4.5}
      delay={delay}
      repeat={reduce ? 0 : Infinity}
    />
  )
}

function IconCircle({ children }: { children: ReactNode }) {
  return (
    <div className="flex size-11 items-center justify-center rounded-full border border-border bg-surface">
      <div className="opacity-60">{children}</div>
    </div>
  )
}

function GmailIcon() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden="true">
      <path fill="#4caf50" d="M45 16.2l-5 2.75-5 4.75L35 40h7c1.657 0 3-1.343 3-3V16.2z" />
      <path fill="#1e88e5" d="M3 16.2l3.614 1.71L13 23.7V40H6c-1.657 0-3-1.343-3-3V16.2z" />
      <polygon fill="#e53935" points="35,11.2 24,19.45 13,11.2 12,17 13,23.7 24,31.95 35,23.7 36,17" />
      <path
        fill="#c62828"
        d="M3 12.298V16.2l10 7.5V11.2L9.876 8.859C9.132 8.301 8.228 8 7.298 8h0C4.924 8 3 9.924 3 12.298z"
      />
      <path
        fill="#fbc02d"
        d="M45 12.298V16.2l-10 7.5V11.2l3.124-2.341C38.868 8.301 39.772 8 40.702 8h0C43.076 8 45 9.924 45 12.298z"
      />
    </svg>
  )
}

function SlackIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path
        fill="#E01E5A"
        d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52zm1.271 0a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522z"
      />
      <path
        fill="#36C5F0"
        d="M8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52zm0 1.271a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521z"
      />
      <path
        fill="#2EB67D"
        d="M18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522zm-1.268 0a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522z"
      />
      <path
        fill="#ECB22E"
        d="M15.165 18.956a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.522zm0-1.268a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523z"
      />
    </svg>
  )
}

function TelegramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path
        fill="#2AABEE"
        d="M21.6 4.3 2.8 11.5c-.9.4-.9.8-.2 1l4.6 1.4 1.8 5.5c.2.6.1.8.7.8.4 0 .6-.2.8-.4l2.6-2.5 4.6 3.4c.7.4 1.2.2 1.4-.7l2.9-14.1c.3-1.1-.4-1.6-1.4-1.2Z"
      />
    </svg>
  )
}

function DiscordIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path
        fill="#5865F2"
        d="M18.6 5.6A16 16 0 0 0 14.9 4l-.4.9a14 14 0 0 1 3.5 1.5 15 15 0 0 0-12 0A12 12 0 0 1 9.5 4.9 16 16 0 0 0 5.4 5.6C2.6 9.7 1.8 13.7 2.2 17.6A16 16 0 0 0 7.1 19.4l.8-1.2a10 10 0 0 1-1.6-.8l.4-.3a13 13 0 0 0 10.6 0l.4.3a10 10 0 0 1-1.6.8l.8 1.2a16 16 0 0 0 4.9-1.8c.5-4.5-.7-8.5-2.2-12ZM8.8 15.2c-1 0-1.8-1-1.8-2.1s.8-2.1 1.8-2.1 1.8.9 1.8 2.1-.8 2.1-1.8 2.1Zm6.4 0c-1 0-1.8-1-1.8-2.1s.8-2.1 1.8-2.1 1.8.9 1.8 2.1-.8 2.1-1.8 2.1Z"
      />
    </svg>
  )
}

function WebhookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 text-text-muted" fill="none" aria-hidden="true">
      <path
        d="M18 16.98h-5.99c-1.1 0-1.95.94-2.48 1.9A4 4 0 0 1 2 17c.01-.7.2-1.4.57-2"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="m6 17 3.13-5.78c.53-.97.1-2.18-.5-3.1a4 4 0 1 1 6.89-4.06"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="m12 6 3.13 5.73C15.66 12.7 16.9 13 18 13a4 4 0 0 1 0 8"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

const CHANNELS: { name: string; curve: number; icon: ReactNode }[] = [
  { name: "Gmail", curve: 72, icon: <GmailIcon /> },
  { name: "Slack", curve: 36, icon: <SlackIcon /> },
  { name: "Telegram", curve: 0, icon: <TelegramIcon /> },
  { name: "Discord", curve: -36, icon: <DiscordIcon /> },
  { name: "Webhook", curve: -72, icon: <WebhookIcon /> },
]
