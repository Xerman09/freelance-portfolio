import { NextResponse } from "next/server"
import * as cheerio from "cheerio"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const user = searchParams.get("user")

  if (!user) {
    return NextResponse.json({ error: "User is required" }, { status: 400 })
  }

  try {
    const res = await fetch(`https://github.com/users/${user}/contributions`)
    const html = await res.text()
    
    const $ = cheerio.load(html)
    const data: { date: string; count: number; level: number }[] = []
    
    $('td.ContributionCalendar-day').each((i, el) => {
      const date = $(el).attr('data-date')
      const level = parseInt($(el).attr('data-level') || "0")
      const id = $(el).attr('id')
      
      const tooltipText = $(`tool-tip[for="${id}"]`).text().trim()
      const countMatch = tooltipText.match(/^(\d+)/)
      const count = countMatch ? parseInt(countMatch[1]) : 0
      
      if (date && !isNaN(level)) {
        data.push({ date, count, level })
      }
    })

    // GitHub's table lists days row by row (all Sundays, then all Mondays…); the calendar needs them in date order.
    data.sort((a, b) => a.date.localeCompare(b.date))

    return NextResponse.json(data)
  } catch (error) {
    console.error("Failed to fetch GitHub contributions:", error)
    return NextResponse.json({ error: "Failed to fetch contributions" }, { status: 500 })
  }
}
