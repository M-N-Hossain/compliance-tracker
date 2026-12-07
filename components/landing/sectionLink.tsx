"use client";

import { isPlainLeftClick } from "@/utils/landing";

// A link to a section of the landing page. It is a real anchor, so it still works without
// JavaScript, can be copied, and opens in a new tab with Ctrl+click.
//
// A plain anchor adds a history entry on every click, so after three clicks the Back button
// needs four presses to leave the page. Here a plain left click scrolls by itself and REPLACES the
// current entry, so the address bar shows the section and one Back leaves the page.
export default function SectionLink({
  id,
  className,
  onNavigate,
  children,
}: {
  id: string;
  className?: string;
  onNavigate?: () => void;
  children: React.ReactNode;
}) {
  function handleClick(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!isPlainLeftClick(event)) return;

    // No such section: let the browser handle the link, so it is never a dead click.
    const section = document.getElementById(id);
    if (!section) return;

    event.preventDefault();
    // Respects the page's own smooth scrolling and the section's scroll margin below the header.
    section.scrollIntoView();
    window.history.replaceState(null, "", `#${id}`);
    // A native anchor moves keyboard focus to its target, and preventDefault takes that away.
    // The sections are focusable by script only (tabIndex -1), so Tab goes on from here.
    section.focus({ preventScroll: true });
    onNavigate?.();
  }

  return (
    <a href={`#${id}`} onClick={handleClick} className={className}>
      {children}
    </a>
  );
}
