"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import {
  FileText,
  Sparkles,
  Trophy,
  Terminal,
  BarChart3,
  Layers,
  LayoutDashboard,
  Shield,
  ChevronRight,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface TerminalLine {
  text: string;
  type: "command" | "output" | "success" | "failed" | "blank";
}

const SCENES: TerminalLine[][] = [
  [
    { text: "$ devblitz init cntst_a3x9k2", type: "command" },
    { text: "Fetching contest info...", type: "output" },
    { text: "Contest: Build a REST API", type: "output" },
    { text: "Chapters: 4  |  Tests: 14", type: "output" },
    { text: "", type: "blank" },
    { text: "✓ Initialized in ./build-a-rest-api", type: "success" },
    { text: "✓ Test files downloaded", type: "success" },
  ],
  [
    { text: "$ devblitz run ch_8f2b1d", type: "command" },
    { text: "", type: "blank" },
    { text: "test case 1 -> passed", type: "success" },
    { text: "test case 2 -> passed", type: "success" },
    { text: "test case 3 -> passed", type: "success" },
    { text: "test case 4 -> passed", type: "success" },
    { text: "test case 5 -> passed", type: "success" },
    { text: "test case 6 -> passed", type: "success" },
    { text: "test case 7 -> failed", type: "failed" },
    { text: "test case 8 -> passed", type: "success" },
    { text: "test case 9 -> failed", type: "failed" },
    { text: "test case 10 -> passed", type: "success" },
    { text: "", type: "blank" },
    { text: "total: 8 passed / 2 failed", type: "output" },
    { text: "", type: "blank" },
    { text: "submitting result.", type: "output" },
  ],
  [
    { text: "$ devblitz status cntst_a3x9k2", type: "command" },
    { text: "", type: "blank" },
    { text: "  Leaderboard", type: "output" },
    { text: "  #1  you      ████████████  380pts", type: "success" },
    { text: "  #2  alice    █████████░░░  290pts", type: "output" },
    { text: "  #3  bob      ███████░░░░░  210pts", type: "output" },
    { text: "", type: "blank" },
    { text: "  Rank #1 of 47 participants", type: "success" },
  ],
];

function TerminalDemo() {
  const [sceneIndex, setSceneIndex] = useState(0);
  const [lineIndex, setLineIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [displayedLines, setDisplayedLines] = useState<TerminalLine[]>([]);
  const [isTyping, setIsTyping] = useState(true);

  const scene = SCENES[sceneIndex];

  const advanceScene = useCallback(() => {
    setSceneIndex((prev) => (prev + 1) % SCENES.length);
    setLineIndex(0);
    setCharIndex(0);
    setDisplayedLines([]);
    setIsTyping(true);
  }, []);

  useEffect(() => {
    if (!isTyping) return;

    const currentLine = scene[lineIndex];
    if (!currentLine) {
      setIsTyping(false);
      return;
    }

    if (currentLine.type === "blank") {
      const timeout = setTimeout(() => {
        setDisplayedLines((prev) => [...prev, currentLine]);
        setLineIndex((prev) => prev + 1);
        setCharIndex(0);
      }, 100);
      return () => clearTimeout(timeout);
    }

    if (charIndex >= currentLine.text.length) {
      const timeout = setTimeout(() => {
        setDisplayedLines((prev) => [...prev, currentLine]);
        setLineIndex((prev) => prev + 1);
        setCharIndex(0);
      }, currentLine.type === "command" ? 300 : 80);
      return () => clearTimeout(timeout);
    }

    const speed = currentLine.type === "command" ? 35 : 12;
    const timeout = setTimeout(() => {
      setCharIndex((prev) => prev + 1);
    }, speed);
    return () => clearTimeout(timeout);
  }, [scene, lineIndex, charIndex, isTyping, advanceScene]);

  useEffect(() => {
    if (isTyping || lineIndex < scene.length) return;
    const timeout = setTimeout(advanceScene, 2500);
    return () => clearTimeout(timeout);
  }, [isTyping, lineIndex, scene.length, advanceScene]);

  const currentLine = scene[lineIndex];
  const partialText = currentLine
    ? currentLine.text.slice(0, charIndex)
    : "";

  return (
    <div className="border border-border bg-card font-mono text-sm select-none">
      <div className="flex items-center gap-2 px-4 py-2 border-b border-border bg-muted/50">
        <div className="size-2 bg-destructive/60" />
        <div className="size-2 bg-primary/60" />
        <div className="size-2 bg-secondary/60" />
        <span className="text-xs text-muted-foreground ml-2">terminal</span>
      </div>
      <div className="p-4 space-y-0.5 min-h-[260px] bg-background dark:bg-[oklch(0.13_0_0)]">
        {displayedLines.map((line, i) => (
          <TerminalLineDisplay key={`${sceneIndex}-${i}`} line={line} />
        ))}
        {isTyping && currentLine && currentLine.type !== "blank" && (
          <div className="flex items-center">
            <span
              className={
                currentLine.type === "command"
                  ? "text-foreground"
                  : currentLine.type === "success"
                    ? "text-green-500 dark:text-green-400"
                    : currentLine.type === "failed"
                      ? "text-red-500 dark:text-red-400"
                      : "text-muted-foreground"
              }
            >
              {currentLine.type === "command" && (
                <span className="text-primary">$ </span>
              )}
              {currentLine.type === "command"
                ? partialText.replace(/^\$ /, "")
                : partialText}
            </span>
            <span className="inline-block w-2 h-4 bg-primary ml-0.5 animate-blink" />
          </div>
        )}
        {!isTyping && (
          <div className="flex items-center mt-1">
            <span className="text-primary">$ </span>
            <span className="inline-block w-2 h-4 bg-primary ml-0.5 animate-blink" />
          </div>
        )}
      </div>
    </div>
  );
}

function TerminalLineDisplay({ line }: { line: TerminalLine }) {
  if (line.type === "blank") return <div className="h-4" />;

  const colorClass =
    line.type === "command"
      ? "text-foreground"
      : line.type === "success"
        ? "text-green-500 dark:text-green-400"
        : line.type === "failed"
          ? "text-red-500 dark:text-red-400"
          : "text-muted-foreground";

  return (
    <div className={colorClass}>
      {line.type === "command" && <span className="text-primary">$ </span>}
      {line.type === "command" ? line.text.replace(/^\$ /, "") : line.text}
    </div>
  );
}

function HeroSection() {
  return (
    <section className="min-h-[calc(100svh-49px)] flex items-center bg-grid relative">
      <div className="absolute inset-0 bg-background/80 dark:bg-background/90" />
        <div className="relative max-w-6xl mx-auto px-6 py-16 w-full grid gap-12 md:grid-cols-2 md:items-center">
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="space-y-8 md:space-y-10"
        >
          <Badge
            variant="outline"
            className="tracking-wider uppercase text-primary border-primary/30"
          >
            AI-Powered Coding Contests
          </Badge>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tighter leading-[1.05]">
            From <span className="text-primary">PRD</span> to
            <br />
            Competition
            <br />
            in <span className="text-secondary">Minutes</span>.
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-md leading-relaxed">
            Upload your product requirements. AI generates chapters and test
            suites. Developers compete via CLI with real-time leaderboards.
          </p>
          <div className="flex flex-wrap gap-4 pt-2">
            <Link href="/signup">
              <Button size="lg">Start Competing</Button>
            </Link>
            <Link href="/org/signup">
              <Button variant="outline" size="lg">
                Create a Contest
              </Button>
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
          className="w-full"
        >
          <TerminalDemo />
        </motion.div>
      </div>
    </section>
  );
}

const STEPS = [
  {
    number: "01",
    icon: FileText,
    title: "Upload Your PRD",
    description:
      "Define what you want built. Drop a product requirements document and set your contest parameters.",
  },
  {
    number: "02",
    icon: Sparkles,
    title: "AI Generates Everything",
    description:
      "Chapters, test cases, and scoring thresholds are generated automatically. Review and publish when ready.",
  },
  {
    number: "03",
    icon: Trophy,
    title: "Developers Compete",
    description:
      "Participants init the contest, write code, and run tests from their terminal. Live leaderboards track every submission.",
  },
];

function HowItWorksSection() {
  return (
    <section className="py-24 px-6 border-t border-border">
      <div className="max-w-5xl mx-auto flex flex-col items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-center">
            How It Works
          </h2>
          <p className="text-muted-foreground text-center mt-4 max-w-2xl mx-auto">
            Three steps from idea to competition. No manual test writing
            required.
          </p>
        </motion.div>

        <div className="mt-16 space-y-0">
          {STEPS.map((step, index) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{
                delay: index * 0.12,
                duration: 0.5,
                ease: "easeOut",
              }}
              className="flex gap-6 md:gap-8"
            >
              <div className="flex flex-col items-center shrink-0">
                <div className="size-12 border-2 border-primary bg-primary/10 flex items-center justify-center font-bold text-primary text-sm">
                  {step.number}
                </div>
                {index < STEPS.length - 1 && (
                  <div className="w-px flex-1 bg-border my-0" />
                )}
              </div>

              <div className="pb-12 pt-1">
                <div className="flex items-center gap-3 mb-2">
                  <step.icon className="size-4 text-primary shrink-0" />
                  <h3 className="text-lg font-semibold">{step.title}</h3>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed max-w-md">
                  {step.description}
                </p>
                {index < STEPS.length - 1 && (
                  <ArrowRight className="size-4 text-primary/40 mt-4 hidden md:block" />
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

const FEATURES = [
  {
    icon: Sparkles,
    title: "AI-Powered Generation",
    description:
      "Upload a PRD and watch AI decompose it into chapters with comprehensive test suites.",
  },
  {
    icon: Terminal,
    title: "CLI-First Testing",
    description:
      "Participants code in their own editor, run tests via the DevBlitz CLI. No browser IDE.",
  },
  {
    icon: BarChart3,
    title: "Real-Time Leaderboards",
    description:
      "Live scoring powered by Redis. Watch rankings shift as participants submit solutions.",
  },
  {
    icon: Layers,
    title: "Multi-Chapter Contests",
    description:
      "Progressive chapters that build on each other. Unlock the next by passing the threshold.",
  },
  {
    icon: LayoutDashboard,
    title: "Organizer Dashboard",
    description:
      "Monitor live submissions, track participant progress, view chapter completion rates.",
  },
  {
    icon: Shield,
    title: "Secure Downloads",
    description:
      "Time-limited presigned test file downloads. Participants get exactly what they need.",
  },
];

function FeaturesSection() {
  return (
    <section className="py-24 px-6 bg-foreground text-background dark:bg-muted/30 dark:text-foreground">
      <div className="max-w-5xl mx-auto">
        <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-center">
          Built for Serious Developers
        </h2>
        <p className="text-center mt-4 max-w-2xl mx-auto opacity-70">
          No browser IDEs. No hand-holding. Real tools, real code, real
          competition.
        </p>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-px mt-16 border border-background/10 dark:border-border bg-background/10 dark:bg-border">
          {FEATURES.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.08, duration: 0.4 }}
              className="p-6 bg-foreground dark:bg-background"
            >
              <feature.icon className="size-5 text-primary mb-4" />
              <h3 className="text-sm font-semibold tracking-wide uppercase mb-2">
                {feature.title}
              </h3>
              <p className="text-sm opacity-70 leading-relaxed">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function DualPortalSection() {
  return (
    <section className="py-24 px-6">
      <div className="max-w-5xl mx-auto">
        <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-center">
          Choose Your Path
        </h2>
        <p className="text-center text-muted-foreground mt-4">
          Two sides of the same platform.
        </p>

        <div className="grid md:grid-cols-2 gap-6 mt-16">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="border border-border p-8 md:p-10 hover:border-primary/50 transition-colors"
          >
            <Badge
              variant="outline"
              className="mb-6 text-primary border-primary/30"
            >
              Participants
            </Badge>
            <h3 className="text-2xl md:text-3xl font-bold tracking-tight">
              Solve. Ship.
              <br />
              Climb.
            </h3>
            <p className="text-muted-foreground mt-4 leading-relaxed">
              Join contests, write code in your editor, run tests from your
              terminal. Prove your skills on the leaderboard.
            </p>
            <ul className="mt-6 space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <ChevronRight className="size-3 text-primary shrink-0" />
                Browse and join open contests
              </li>
              <li className="flex items-center gap-2">
                <ChevronRight className="size-3 text-primary shrink-0" />
                Run tests locally via CLI
              </li>
              <li className="flex items-center gap-2">
                <ChevronRight className="size-3 text-primary shrink-0" />
                Track progress on live leaderboards
              </li>
            </ul>
            <div className="flex gap-3 mt-8">
              <Link href="/signup">
                <Button size="lg">Sign Up</Button>
              </Link>
              <Link href="/login">
                <Button variant="outline" size="lg">
                  Sign In
                </Button>
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="border border-border p-8 md:p-10 hover:border-secondary/50 transition-colors"
          >
            <Badge variant="secondary" className="mb-6">
              Organizers
            </Badge>
            <h3 className="text-2xl md:text-3xl font-bold tracking-tight">
              Create. Launch.
              <br />
              Monitor.
            </h3>
            <p className="text-muted-foreground mt-4 leading-relaxed">
              Upload a PRD, let AI generate the contest structure, publish and
              watch developers compete in real-time.
            </p>
            <ul className="mt-6 space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <ChevronRight className="size-3 text-secondary shrink-0" />
                AI-generated chapters and tests
              </li>
              <li className="flex items-center gap-2">
                <ChevronRight className="size-3 text-secondary shrink-0" />
                Manage contest lifecycle
              </li>
              <li className="flex items-center gap-2">
                <ChevronRight className="size-3 text-secondary shrink-0" />
                Live monitoring dashboard
              </li>
            </ul>
            <div className="flex gap-3 mt-8">
              <Link href="/org/signup">
                <Button variant="secondary" size="lg">
                  Sign Up
                </Button>
              </Link>
              <Link href="/org/login">
                <Button variant="outline" size="lg">
                  Sign In
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function FooterSection() {
  return (
    <footer className="border-t border-border py-8 px-6">
      <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Image
            src="/logo.svg"
            alt="DevBlitz"
            width={80}
            height={36}
            className="w-auto h-8 object-contain"
          />
          <span className="text-xs text-muted-foreground">
            AI-powered coding contests
          </span>
        </div>
        <div className="text-xs text-muted-foreground">
          Built with precision. No fluff.
        </div>
      </div>
    </footer>
  );
}

export default function LandingSections() {
  return (
    <>
      <HeroSection />
      <HowItWorksSection />
      <FeaturesSection />
      <DualPortalSection />
      <FooterSection />
    </>
  );
}
