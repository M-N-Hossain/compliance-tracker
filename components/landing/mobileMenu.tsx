"use client";

import { useState } from "react";
import type { NAV_SECTIONS } from "@/utils/landing";
import SectionLink from "./sectionLink";

// A phone has no room for five links in the bar, so they open under a button.
// It closes on a click, because the page scrolls underneath it.
export default function MobileMenu({ sections }: { sections: typeof NAV_SECTIONS }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="landing-menu"
        onClick={() => setOpen((value) => !value)}
        className="border-line text-body hover:bg-canvas inline-flex min-h-11 items-center rounded-md border px-3.5"
      >
        {open ? "Close" : "Menu"}
      </button>
      {open && (
        <ul
          id="landing-menu"
          className="border-line absolute inset-x-0 top-full flex flex-col border-b bg-white px-6 py-2 shadow-md"
        >
          {sections.map(({ id, label }) => (
            <li key={id}>
              <SectionLink
                id={id}
                onNavigate={() => setOpen(false)}
                className="text-body hover:text-ink flex min-h-11 items-center"
              >
                {label}
              </SectionLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
