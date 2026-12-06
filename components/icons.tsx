type IconProps = { className?: string };

function svgProps(className?: string) {
  return {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.25,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    focusable: false,
    className: className ?? "h-4 w-4",
  };
}

export function IconMenu({ className }: IconProps) {
  return (
    <svg {...svgProps(className)}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

export function IconClose({ className }: IconProps) {
  return (
    <svg {...svgProps(className)}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function IconHome({ className }: IconProps) {
  return (
    <svg {...svgProps(className)}>
      <path d="M4 10.5 12 4l8 6.5V20H4z" />
      <path d="M9.5 20v-5.5h5V20" />
    </svg>
  );
}

export function IconSearch({ className }: IconProps) {
  return (
    <svg {...svgProps(className)}>
      <circle cx="11" cy="11" r="6.25" />
      <path d="M15.6 15.6 20 20" />
    </svg>
  );
}

export function IconCategory({ className }: IconProps) {
  return (
    <svg {...svgProps(className)}>
      <rect x="4" y="4" width="7" height="7" rx="1" />
      <rect x="13" y="4" width="7" height="7" rx="1" />
      <rect x="4" y="13" width="7" height="7" rx="1" />
      <rect x="13" y="13" width="7" height="7" rx="1" />
    </svg>
  );
}

export function IconGrid({ className }: IconProps) {
  return (
    <svg {...svgProps(className)}>
      <rect x="4" y="4" width="7" height="7" rx="0.5" />
      <rect x="13" y="4" width="7" height="7" rx="0.5" />
      <rect x="4" y="13" width="7" height="7" rx="0.5" />
      <rect x="13" y="13" width="7" height="7" rx="0.5" />
    </svg>
  );
}

export function IconList({ className }: IconProps) {
  return (
    <svg {...svgProps(className)}>
      <path d="M9 6.5h11M9 12h11M9 17.5h11" />
      <path d="M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" strokeWidth={2} />
    </svg>
  );
}

export function IconPlus({ className }: IconProps) {
  return (
    <svg {...svgProps(className)}>
      <path d="M12 5.5v13M5.5 12h13" />
    </svg>
  );
}

export function IconArrowUpRight({ className }: IconProps) {
  return (
    <svg {...svgProps(className)}>
      <path d="M7 17 17 7" />
      <path d="M9 7h8v8" />
    </svg>
  );
}

export function IconCheck({ className }: IconProps) {
  return (
    <svg {...svgProps(className)}>
      <path d="M5 12.5l4.5 4.5L19 7" />
    </svg>
  );
}

export function IconTrash({ className }: IconProps) {
  return (
    <svg {...svgProps(className)}>
      <path d="M4.5 7h15" />
      <path d="M9.5 7V5.5A1.5 1.5 0 0 1 11 4h2a1.5 1.5 0 0 1 1.5 1.5V7" />
      <path d="M6.5 7l.8 12a1.5 1.5 0 0 0 1.5 1.4h6.4a1.5 1.5 0 0 0 1.5-1.4l.8-12" />
    </svg>
  );
}

export function IconPin({ className }: IconProps) {
  return (
    <svg {...svgProps(className)}>
      <path d="M9 4h6l-.7 5.2 3.2 3.1H6.5l3.2-3.1z" />
      <path d="M12 12.3V20" />
    </svg>
  );
}

export function IconPencil({ className }: IconProps) {
  return (
    <svg {...svgProps(className)}>
      <path d="M4.5 19.5l.6-4.2L16.4 4.5a1.6 1.6 0 0 1 2.3 0l.8.8a1.6 1.6 0 0 1 0 2.3L8.7 18.9z" />
      <path d="M14.8 6l3.2 3.2" />
    </svg>
  );
}

export function IconArchive({ className }: IconProps) {
  return (
    <svg {...svgProps(className)}>
      <rect x="3.75" y="4.5" width="16.5" height="4" rx="1" />
      <path d="M5.25 8.5v9a2 2 0 0 0 2 2h9.5a2 2 0 0 0 2-2v-9" />
      <path d="M10 12.5h4" />
    </svg>
  );
}

export function IconBag({ className }: IconProps) {
  return (
    <svg {...svgProps(className)}>
      <path d="M5.5 8h13l-.9 11.1a1.6 1.6 0 0 1-1.6 1.4H8a1.6 1.6 0 0 1-1.6-1.4z" />
      <path d="M8.75 8V6.4a3.25 3.25 0 0 1 6.5 0V8" />
    </svg>
  );
}

export function IconDownload({ className }: IconProps) {
  return (
    <svg {...svgProps(className)}>
      <path d="M12 4v10" />
      <path d="M8 10.5 12 14.5l4-4" />
      <path d="M5 18.5h14" />
    </svg>
  );
}

export function IconUpload({ className }: IconProps) {
  return (
    <svg {...svgProps(className)}>
      <path d="M12 14.5V4" />
      <path d="M8 8 12 4l4 4" />
      <path d="M5 18.5h14" />
    </svg>
  );
}

export function IconCalendar({ className }: IconProps) {
  return (
    <svg {...svgProps(className)}>
      <rect x="4" y="5.5" width="16" height="14" rx="1.5" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </svg>
  );
}

export function IconLink({ className }: IconProps) {
  return (
    <svg {...svgProps(className)}>
      <path d="M10 14.5a4 4 0 0 0 5.7 0l2.8-2.8a4 4 0 0 0-5.7-5.7L11.5 7.3" />
      <path d="M14 9.5a4 4 0 0 0-5.7 0l-2.8 2.8a4 4 0 0 0 5.7 5.7l1.3-1.3" />
    </svg>
  );
}

export function IconCoins({ className }: IconProps) {
  return (
    <svg {...svgProps(className)}>
      <ellipse cx="9" cy="8" rx="5" ry="2.5" />
      <path d="M4 8v4c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5V8" />
      <path d="M13 16.2c2.3-.2 4-1.2 4-2.4v-3" />
      <ellipse cx="17" cy="10.5" rx="3" ry="1.8" />
    </svg>
  );
}

export function IconChevronDown({ className }: IconProps) {
  return (
    <svg {...svgProps(className)}>
      <path d="M6 9.5 12 15.5 18 9.5" />
    </svg>
  );
}
