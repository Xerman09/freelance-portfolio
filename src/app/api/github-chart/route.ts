import { NextResponse } from "next/server"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const color = searchParams.get("color") || "10b981"
  const username = searchParams.get("user") || "Xerman09"

  try {
    const res = await fetch(`https://ghchart.rshah.org/${color}/${username}`, {
      next: { revalidate: 3600 }, // Cache for 1 hour
    })

    if (!res.ok) throw new Error("Failed to fetch chart")

    const svg = await res.text()

    return new NextResponse(svg, {
      headers: {
        "Content-Type": "image/svg+xml",
        "Cache-Control": "public, max-age=3600",
      },
    })
  } catch {
    // Return a minimal empty SVG on error
    return new NextResponse(
      `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="128"><text x="20" y="64" fill="#666" font-family="sans-serif" font-size="14">Could not load contribution chart</text></svg>`,
      { headers: { "Content-Type": "image/svg+xml" } }
    )
  }
}
