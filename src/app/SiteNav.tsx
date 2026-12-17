"use client";

import { useState } from "react";

import { Button, NavBar, PhoneMenu, assets } from "@/brand";

const LINKS = [
  { label: "Home", href: "/" },
  { label: "Games", href: "/games" },
  { label: "School", href: "/school" },
  { label: "Staff Room", href: "/staff" },
  { label: "Brand", href: "/brand" },
];

export function SiteNav({ current }: { current: "Home" | "Games" | "Staff Room" | "Brand" }) {
  const [open, setOpen] = useState(false);
  const action = <Button href="/school">Enter the School</Button>;
  return (
    <>
      <NavBar
        logo={assets.logo}
        home="/"
        links={LINKS}
        current={current}
        // One violet button per view: the home page, games and staff room have their own.
        action={current === "Brand" ? action : undefined}
        onMenu={() => setOpen(true)}
      />
      {open ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-card">
          <PhoneMenu logo={assets.logo} links={LINKS} action={action} onClose={() => setOpen(false)} />
        </div>
      ) : null}
    </>
  );
}
