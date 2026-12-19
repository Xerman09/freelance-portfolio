"use client"

import { useEffect, useState } from "react"
import { useTheme } from "next-themes"
import { cn, stagger } from "@/lib/utils"
import dynamic from "next/dynamic"
import PageHeader from "@/components/PageHeader"
import "react-activity-calendar/tooltips.css"

interface GitHubEvent {
  type: string
  created_at: string
  repo: { name: string }
  payload: { size?: number; ref_type?: string; action?: string }
}

interface HeatmapDay {
  date: string
  count: number
  level: number
}

interface MonthBucket {
  commits: number
  pushRepos: Set<string>
  createdRepos: Set<string>
  pullRequests: number
  prRepos: Set<string>
}

const ActivityCalendar = dynamic(
  () => import("react-activity-calendar").then((mod) => mod.ActivityCalendar),
  { ssr: false }
)
interface Repo {
  id: number
  name: string
  full_name: string
  html_url: string
  description: string | null
  language: string | null
  stargazers_count: number
  forks_count: number
  open_issues_count: number
  updated_at: string
  created_at: string
  pushed_at: string
  size: number
  topics: string[]
  visibility: string
  fork: boolean
  default_branch: string
  has_pages: boolean
  homepage: string | null
}

interface Profile {
  login: string
  name: string
  bio: string | null
  avatar_url: string
  public_repos: number
  public_gists: number
  followers: number
  following: number
  html_url: string
  blog: string | null
  location: string | null
  created_at: string
  company: string | null
}

const LANG_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Vue: "#41b883",
  PHP: "#4f5d95",
  HTML: "#e34c26",
  CSS: "#563d7c",
  Python: "#3572A5",
  Go: "#00add8",
  Rust: "#dea584",
  Java: "#b07219",
  "C#": "#239120",
  Ruby: "#701516",
  Swift: "#F05138",
  Kotlin: "#A97BFF",
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) return "today"
  if (days === 1) return "yesterday"
  if (days < 30) return `${days}d ago`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months}mo ago`
  return `${Math.floor(months / 12)}y ago`
}

function formatSize(kb: number) {
  if (kb < 1024) return `${kb} KB`
  return `${(kb / 1024).toFixed(1)} MB`
}

const CONTRIBUTIONS = [
  {
    org: "RC2 Technologies",
    role: "Lead Developer",
    description: "Built and maintained enterprise-grade internal systems including CRM, inventory management, and employee stock purchase modules.",
    tech: ["Next.js", "TypeScript", "Supabase", "PostgreSQL"],
    type: "Private",
    year: "2025–Present",
  },
  {
    org: "Attendance System",
    role: "Full Stack Developer",
    description: "Developed a biometric-integrated NFC tap attendance system with real-time reporting and shift management features.",
    tech: ["Vue.js", "Node.js", "MySQL"],
    type: "Private",
    year: "2025",
  },
  {
    org: "Industrial Dealership System",
    role: "Developer",
    description: "Comprehensive dealership management platform covering inventory tracking, sales pipelines, customer records, and financial reporting.",
    tech: ["TypeScript", "React", "Next.js"],
    type: "Public",
    year: "2025",
    url: "https://github.com/Xerman09/industrial-dealership-system",
  },
  {
    org: "Unified HR System",
    role: "Developer",
    description: "HR management system with payroll processing, employee records, leave management, and performance tracking.",
    tech: ["TypeScript", "Next.js", "Prisma"],
    type: "Public",
    year: "2025",
    url: "https://github.com/Xerman09/Unified-HR",
  },
  {
    org: "eLearning Platform v2",
    role: "Developer",
    description: "Full-featured eLearning platform with course management, student tracking, and assessment tools.",
    tech: ["JavaScript", "HTML", "CSS"],
    type: "Public",
    year: "2024",
    url: "https://github.com/Xerman09/eLearningv2",
  },
  {
    org: "INV Durable Medical Equipment",
    role: "Developer",
    description: "Inventory management system for medical equipment tracking, procurement, and reporting.",
    tech: ["PHP", "MySQL"],
    type: "Private",
    year: "2025",
  },
]

export default function GitHubClient() {
  const [repos, setRepos] = useState<Repo[]>([])
  const [profile, setProfile] = useState<Profile | null>(null)
  const [events, setEvents] = useState<GitHubEvent[]>([])
  const [heatmapData, setHeatmapData] = useState<HeatmapDay[]>([])
  const [loading, setLoading] = useState(true)
  const [heatmapLoading, setHeatmapLoading] = useState(true)
  const [apiError, setApiError] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [langFilter, setLangFilter] = useState<string | null>(null)
  const [sortBy, setSortBy] = useState<"updated" | "name" | "stars" | "size">("updated")
  const [expanded, setExpanded] = useState<number | null>(null)
  const { resolvedTheme } = useTheme()
  const dark = resolvedTheme === "dark"

  const fetchData = async () => {
    setLoading(true)
    setHeatmapLoading(true)
    setApiError(null)
    try {
      const [reposResult, profileResult, eventsResult, heatmapResult] = await Promise.allSettled([
        fetch("https://api.github.com/users/Xerman09/repos?per_page=100&sort=updated"),
        fetch("https://api.github.com/users/Xerman09"),
        fetch("https://api.github.com/users/Xerman09/events?per_page=100"),
        fetch("/api/github-contributions?user=Xerman09"),
      ])

      if (reposResult.status === "fulfilled" && reposResult.value.ok) {
        const reposData = await reposResult.value.json()
        if (Array.isArray(reposData)) {
          setRepos(reposData.filter((r: Repo) => !r.fork))
        }
      } else if (reposResult.status === "fulfilled" && reposResult.value.status === 403) {
        setApiError("GitHub API rate limit reached. Try refreshing in a moment.")
      }

      if (profileResult.status === "fulfilled" && profileResult.value.ok) {
        const profileData = await profileResult.value.json()
        if (profileData && profileData.login) {
          setProfile(profileData)
        }
      }

      if (eventsResult.status === "fulfilled" && eventsResult.value.ok) {
        const eventsData = await eventsResult.value.json()
        setEvents(Array.isArray(eventsData) ? eventsData : [])
      }

      if (heatmapResult.status === "fulfilled" && heatmapResult.value.ok) {
        const heatmapJson = await heatmapResult.value.json()
        setHeatmapData(Array.isArray(heatmapJson) ? heatmapJson : [])
      }
    } catch (e) {
      console.error(e)
      setApiError("Could not reach GitHub right now.")
    } finally {
      setLoading(false)
      setHeatmapLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  // Process timeline events
  const groupEvents = () => {
    if (!events || !Array.isArray(events)) return []
    const months: Record<string, MonthBucket> = {}
    
    events.forEach(e => {
      const date = new Date(e.created_at)
      const monthKey = date.toLocaleString('default', { month: 'long', year: 'numeric' })
      if (!months[monthKey]) {
        months[monthKey] = {
          commits: 0,
          pushRepos: new Set<string>(),
          createdRepos: new Set<string>(),
          pullRequests: 0,
          prRepos: new Set<string>(),
        }
      }
      
      const m = months[monthKey]
      if (e.type === 'PushEvent') {
        m.commits += e.payload.size || 1
        m.pushRepos.add(e.repo.name)
      } else if (e.type === 'CreateEvent' && e.payload.ref_type === 'repository') {
        m.createdRepos.add(e.repo.name)
      } else if (e.type === 'PullRequestEvent' && e.payload.action === 'opened') {
        m.pullRequests += 1
        m.prRepos.add(e.repo.name)
      }
    })
    
    return Object.keys(months).map(key => ({
      month: key,
      data: months[key]
    }))
  }
  
  const activityTimeline = groupEvents()

  const languages = [...new Set(repos.map(r => r.language).filter(Boolean))] as string[]
  const langBreakdown = languages.map(lang => ({
    lang,
    count: repos.filter(r => r.language === lang).length,
    color: LANG_COLORS[lang] || "#666",
  })).sort((a, b) => b.count - a.count)

  const totalRepos = repos.length
  const totalStars = repos.reduce((a, r) => a + r.stargazers_count, 0)
  const totalForks = repos.reduce((a, r) => a + r.forks_count, 0)
  const totalIssues = repos.reduce((a, r) => a + r.open_issues_count, 0)
  const mostUsedLang = langBreakdown[0]?.lang ?? "—"

  const filtered = repos
    .filter(r => {
      const q = search.toLowerCase()
      const matchSearch = !q || r.name.toLowerCase().includes(q) || (r.description || "").toLowerCase().includes(q)
      const matchLang = !langFilter || r.language === langFilter
      return matchSearch && matchLang
    })
    .sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name)
      if (sortBy === "stars") return b.stargazers_count - a.stargazers_count
      if (sortBy === "size") return b.size - a.size
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    })

  const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })

  return (
    <div className="max-w-6xl mx-auto px-5 md:px-8 pt-28 md:pt-36 pb-12">
      <PageHeader
        meta={profile ? `@${profile.login}${profile.location ? ` · ${profile.location}` : ""}` : "GitHub"}
        title="GitHub"
        intro={
          <>
            {profile?.bio && <p>{profile.bio}</p>}
            <p className={profile?.bio ? "mt-4" : ""}>
              Public repositories and recent activity, pulled live from the GitHub API.{" "}
              {profile && (
                <a href={profile.html_url} target="_blank" rel="noopener noreferrer" className="ink-link text-foreground">
                  Open profile ↗
                </a>
              )}
            </p>
          </>
        }
      />

      {/* Totals */}
      <dl className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 border-y border-rule">
        {[
          { label: "Repositories", value: totalRepos.toLocaleString(), isLoading: loading },
          { label: "Stars", value: totalStars.toLocaleString(), isLoading: loading },
          { label: "Forks", value: totalForks.toLocaleString(), isLoading: loading },
          { label: "Open issues", value: totalIssues.toLocaleString(), isLoading: loading },
          { label: "Followers", value: profile ? profile.followers.toLocaleString() : "—", isLoading: loading && !profile },
          { label: "Top language", value: mostUsedLang, isLoading: loading },
        ].map(({ label, value, isLoading }) => (
          <div key={label} className="py-4 pr-4">
            <dt className="text-xs text-slate-500">{label}</dt>
            <dd className="font-display text-2xl mt-1">
              {isLoading ? (
                <span className="inline-block h-7 w-14 bg-surface border border-rule animate-pulse align-middle" aria-label={`Loading ${label}`} />
              ) : (
                value
              )}
            </dd>
          </div>
        ))}
      </dl>

      {apiError && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-rule-strong bg-surface/60 px-4 py-2.5 font-mono text-xs text-slate-300">
          <span>{apiError}</span>
          <button type="button" onClick={fetchData} className="text-accent hover:underline cursor-pointer">
            Retry
          </button>
        </div>
      )}

      {/* Contribution calendar */}
      <section className="mt-16">
        <h2 className="label-comment font-mono text-sm lowercase text-slate-500 mb-6">Contributions, last 12 months</h2>
        <div className="overflow-x-auto">
          {heatmapLoading ? (
            <div className="border border-rule bg-surface/35 p-5" aria-busy="true" aria-label="Loading contribution calendar">
              <div className="grid grid-cols-[repeat(26,minmax(0,1fr))] gap-1.5">
                {Array.from({ length: 26 * 7 }, (_, idx) => (
                  <span
                    key={idx}
                    style={{ animationDelay: `${(idx % 13) * 60}ms` }}
                    className="aspect-square bg-rule/70 animate-pulse"
                  />
                ))}
              </div>
              <p className="mt-4 font-mono text-xs text-slate-500">
                Fetching contribution activity from GitHub…
              </p>
            </div>
          ) : heatmapData.length > 0 ? (
            <ActivityCalendar
              data={heatmapData}
              theme={{
                light: ["#ece6d6", "#e3d09a", "#c9a84f", "#a5842a", "#8a6a12"],
                dark: ["#15130d", "#3d3214", "#6b5618", "#a5842a", "#d4af37"],
              }}
              colorScheme={dark ? "dark" : "light"}
              blockRadius={0}
              labels={{ totalCount: "{{count}} contributions in the last year" }}
              tooltips={{
                activity: { text: (activity: HeatmapDay) => `${activity.count} contributions on ${activity.date}` },
              }}
            />
          ) : (
            <div className="border border-rule bg-surface/30 px-5 py-8 flex items-center justify-between gap-4">
              <p className="font-mono text-xs text-slate-500">Contribution calendar unavailable right now.</p>
              <button type="button" onClick={fetchData} className="font-mono text-xs text-accent hover:underline cursor-pointer">
                Retry
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Languages */}
      {loading ? (
        <section className="mt-16" aria-busy="true" aria-label="Loading languages">
          <h2 className="label-comment font-mono text-sm lowercase text-slate-500 mb-6">Languages, by repository</h2>
          <div className="h-2 w-full bg-surface border border-rule animate-pulse mb-5" />
          <div className="flex gap-4">
            {Array.from({ length: 4 }, (_, i) => (
              <span key={i} className="h-4 w-20 bg-surface border border-rule animate-pulse" />
            ))}
          </div>
        </section>
      ) : langBreakdown.length > 0 && (
        <section className="mt-16">
          <h2 className="label-comment font-mono text-sm lowercase text-slate-500 mb-6">Languages, by repository</h2>
          <div className="flex h-2 mb-5 gap-px">
            {langBreakdown.map(({ lang, count, color }) => (
              <div key={lang} style={{ width: `${(count / totalRepos) * 100}%`, backgroundColor: color }} title={`${lang}: ${count} repos`} />
            ))}
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {langBreakdown.map(({ lang, count, color }) => (
              <button
                key={lang}
                onClick={() => setLangFilter(langFilter === lang ? null : lang)}
                aria-pressed={langFilter === lang}
                className={cn(
                  "flex items-center gap-2 text-sm transition-colors",
                  langFilter === lang ? "text-foreground underline decoration-accent decoration-2 underline-offset-4" : "text-slate-500 hover:text-foreground"
                )}
              >
                <span className="w-2 h-2 shrink-0" style={{ backgroundColor: color }} />
                {lang} <span className="font-mono text-xs">{count}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Monthly activity */}
      {activityTimeline.length > 0 && (
        <section className="mt-16">
          <h2 className="label-comment font-mono text-sm lowercase text-slate-500 mb-2">Recent activity</h2>
          <ul className="divide-y divide-rule">
            {activityTimeline.map((block, i) => (
              <li key={block.month} style={stagger(i)} className="reveal grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-1 sm:gap-6 py-4">
                <p className="text-sm text-slate-500">{block.month}</p>
                <div className="space-y-1">
                  {block.data.commits > 0 && (
                    <p>{block.data.commits} commits across {block.data.pushRepos.size} {block.data.pushRepos.size === 1 ? "repository" : "repositories"}</p>
                  )}
                  {block.data.pullRequests > 0 && (
                    <p>{block.data.pullRequests} pull requests opened in {block.data.prRepos.size} {block.data.prRepos.size === 1 ? "repository" : "repositories"}</p>
                  )}
                  {block.data.createdRepos.size > 0 && (
                    <p>
                      Created{" "}
                      {Array.from(block.data.createdRepos as Set<string>).map((repo, i, arr) => (
                        <span key={repo}>
                          <a href={`https://github.com/${repo}`} target="_blank" rel="noopener noreferrer" className="ink-link font-mono text-sm">{repo.split("/")[1]}</a>
                          {i < arr.length - 1 ? ", " : ""}
                        </span>
                      ))}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Work outside public repos */}
      <section className="mt-16">
        <h2 className="label-comment font-mono text-sm lowercase text-slate-500 mb-2">Other project work</h2>
        <ul className="divide-y divide-rule">
          {CONTRIBUTIONS.map((item, i) => (
            <li key={item.org} style={stagger(i)} className="reveal grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-1 sm:gap-6 py-5">
              <p className="font-mono text-xs text-slate-500 sm:pt-1">
                {item.year}
                <span className="block mt-1">{item.type.toLowerCase()}</span>
              </p>
              <div>
                <h3 className="font-display text-xl leading-tight">
                  {item.url ? (
                    <a href={item.url} target="_blank" rel="noopener noreferrer" className="hover:text-accent transition-colors">{item.org} ↗</a>
                  ) : item.org}
                </h3>
                <p className="text-sm text-slate-500 mt-0.5">{item.role}</p>
                <p className="mt-2 text-slate-400 leading-relaxed max-w-2xl">{item.description}</p>
                <p className="mt-2 font-mono text-xs text-slate-500">{item.tech.join(" / ")}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Repositories */}
      <section className="mt-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-rule pb-3">
          <h2 className="label-comment font-mono text-sm lowercase text-slate-500">
            Repositories{!loading && ` · ${filtered.length}`}
            {langFilter && ` · ${langFilter}`}
          </h2>
          <div className="flex flex-wrap gap-6 items-end">
            <label className="block">
              <span className="sr-only">Search repositories</span>
              <input
                type="search"
                placeholder="Search"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-40 sm:w-56 bg-transparent border-0 border-b border-rule-strong px-0 py-1 text-sm text-foreground placeholder:text-slate-400 focus:outline-none focus:border-accent"
              />
            </label>
            <label className="block">
              <span className="sr-only">Sort by</span>
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value as typeof sortBy)}
                className="bg-transparent border-0 border-b border-rule-strong py-1 text-sm text-foreground cursor-pointer transition-colors duration-300 hover:border-accent focus:outline-none focus:border-accent"
              >
                <option value="updated">Recently updated</option>
                <option value="name">Name</option>
                <option value="stars">Stars</option>
                <option value="size">Size</option>
              </select>
            </label>
            <button onClick={fetchData} className="font-mono text-xs text-slate-500 hover:text-foreground pb-1.5">Refresh</button>
          </div>
        </div>

        {loading ? (
          <ul className="divide-y divide-rule" aria-busy="true" aria-label="Loading repositories">
            {Array.from({ length: 4 }, (_, i) => (
              <li key={i} className="py-5 space-y-2.5">
                <div className="h-5 w-48 bg-surface border border-rule animate-pulse" />
                <div className="h-4 w-full max-w-xl bg-surface/70 border border-rule animate-pulse" />
                <div className="h-3 w-36 bg-surface/50 border border-rule animate-pulse" />
              </li>
            ))}
          </ul>
        ) : (
          <ul className="divide-y divide-rule">
            {filtered.map((repo, i) => {
              const isOpen = expanded === repo.id
              return (
                <li key={repo.id} className="reveal py-5" style={stagger(i)}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="font-mono text-base break-all">
                        <a href={repo.html_url} target="_blank" rel="noopener noreferrer" className="hover:text-accent transition-colors">{repo.name}</a>
                        {repo.has_pages && <span className="ml-2 text-xs text-accent">live</span>}
                      </h3>
                      <p className="mt-1 text-slate-400 leading-relaxed max-w-2xl">
                        {repo.description || <span className="text-slate-600">No description</span>}
                      </p>
                      <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        {repo.language && (
                          <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2" style={{ backgroundColor: LANG_COLORS[repo.language] || "#888" }} />
                            {repo.language}
                          </span>
                        )}
                        {repo.stargazers_count > 0 && <span>★ {repo.stargazers_count}</span>}
                        {repo.forks_count > 0 && <span>{repo.forks_count} forks</span>}
                        {repo.open_issues_count > 0 && <span>{repo.open_issues_count} issues</span>}
                        <span>updated {timeAgo(repo.pushed_at)}</span>
                        {repo.topics?.length > 0 && <span className="font-mono">{repo.topics.slice(0, 5).join(" · ")}</span>}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpanded(isOpen ? null : repo.id)}
                      aria-expanded={isOpen}
                      className="min-h-[44px] px-2 inline-flex items-center font-mono text-xs text-slate-400 hover:text-foreground shrink-0 cursor-pointer"
                    >
                      {isOpen ? "− less" : "+ more"}
                    </button>
                  </div>

                  {isOpen && (
                    <dl className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm border-l border-rule pl-4">
                      <div><dt className="text-xs text-slate-500">Size</dt><dd>{formatSize(repo.size)}</dd></div>
                      <div><dt className="text-xs text-slate-500">Default branch</dt><dd className="font-mono">{repo.default_branch}</dd></div>
                      <div><dt className="text-xs text-slate-500">Created</dt><dd>{fmtDate(repo.created_at)}</dd></div>
                      <div><dt className="text-xs text-slate-500">Last pushed</dt><dd>{fmtDate(repo.pushed_at)}</dd></div>
                      <div className="col-span-2 md:col-span-4 flex flex-wrap gap-x-6 gap-y-1">
                        {repo.homepage && <a href={repo.homepage} target="_blank" rel="noopener noreferrer" className="ink-link break-all">{repo.homepage}</a>}
                        <a href={`${repo.html_url}/commits`} target="_blank" rel="noopener noreferrer" className="ink-link">Commit history ↗</a>
                      </div>
                    </dl>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        {!loading && filtered.length === 0 && (
          <p className="py-16 text-slate-500">No repositories match that search.</p>
        )}
      </section>
    </div>
  )
}
