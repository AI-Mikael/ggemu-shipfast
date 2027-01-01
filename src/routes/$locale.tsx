import { createFileRoute, Outlet } from '@tanstack/react-router'

// Only the index route needs the home feed.
export const Route = createFileRoute('/$locale')({ component: Outlet })
