// Re-mounts on every navigation, so each page fades in. Opacity only: a transform here
// would become the containing block for fixed-position modals inside the page.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
