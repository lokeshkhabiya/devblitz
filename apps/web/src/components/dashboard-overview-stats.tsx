import React from 'react'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'

const stats = [
  {
    title: "Contests",
    value: "10",
    change: "+2",
    icon: <ArrowUpRight className="size-4 text-green-500 dark:text-green-400" />,
    trend: "2 new contests created this month",
    description: "Total number of contests in your organization"
  },
  {
    title: "Participants",
    value: "324",
    change: "-20",
    icon: <ArrowDownRight className="size-4 text-red-500 dark:text-red-400" />,
    trend: "Participant count is down",
    description: "Unique users enrolled in all contests"
  },
  {
    title: "Tests",
    value: "487",
    change: "+37",
    icon: <ArrowUpRight className="size-4 text-green-500 dark:text-green-400" />,
    trend: "New tests added this month",
    description: "Total tests across all chapters"
  },
  {
    title: "Chapters",
    value: "36",
    change: "+5",
    icon: <ArrowUpRight className="size-4 text-green-500 dark:text-green-400" />,
    trend: "Chapters expanded",
    description: "Sum of all chapters in your contests"
  }
]

interface Stat {
  title: string
  value: string
  change: string
  icon: React.ReactNode
  trend: string
  description: string
}

interface DashboardOverviewStatsProps {
  stats?: Stat[]
}

const DashboardOverviewStats = ({ stats: customStats }: DashboardOverviewStatsProps) => {
  const displayStats = customStats || stats
  return (
    <div className="grid gap-4 md:grid-cols-4">
      {displayStats.map((stat) => (
        <div
          key={stat.title}
          className="rounded-none border bg-white border-border dark:bg-[#121212] dark:border-zinc-800 p-5 shadow-md flex flex-col gap-2 min-w-0"
        >
          <div className="flex flex-row justify-between items-center mb-2">
            <span className="text-xs text-muted-foreground dark:text-zinc-400 tracking-wide font-medium">{stat.title}</span>
            <div className="flex flex-row items-center gap-1 rounded-none bg-muted dark:bg-zinc-800 p-1">
              <span
                className={`text-xs font-semibold ${
                  stat.change.startsWith('+')
                    ? "text-green-500 dark:text-green-400"
                    : "text-red-500 dark:text-red-400"
                }`}
              >
                {stat.change}
              </span>
              {stat.icon}
            </div>
          </div>
          <div className="text-4xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">{stat.value}</div>
          <div className="mt-2 text-base font-medium text-zinc-700 dark:text-zinc-200">{stat.trend}</div>
          <div className="text-xs text-muted-foreground dark:text-zinc-400">{stat.description}</div>
        </div>
      ))}
    </div>
  )
}

export default DashboardOverviewStats