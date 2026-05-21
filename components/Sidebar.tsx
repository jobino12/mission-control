'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
// Icons come from the "lucide-react" package. Browse them at https://lucide.dev
import {
  Sun, CheckSquare,
  Search, MessageSquare, FileCheck, Zap, Banknote, Settings,
  Target, UsersRound,
  Archive,
  ChevronDown, ChevronRight,
} from 'lucide-react';
import { colors, spacing, fontSize, fontWeight, shadows, layout } from '@/lib/tokens';

/* ------------------------------------------------------------------ *
 *  NAVIGATION CONFIG
 *
 *  This is the ONLY thing you edit to add a page to the sidebar.
 *  - A NavLink is a single clickable page:  { href, label, icon }
 *  - A NavGroup is an expandable folder of pages: { ..., children: [] }
 *  - Sections are the grey UPPERCASE headers that group everything.
 *
 *  To add a new page: create src/app/<name>/page.tsx, then add a
 *  { href: '/<name>', label: '...', icon: SomeIcon } line below.
 * ------------------------------------------------------------------ */

interface NavLink {
  href: string;
  label: string;
  icon: React.ElementType;
}

interface NavGroup {
  href: string;
  label: string;
  icon: React.ElementType;
  children: NavLink[];
}

type NavItem = NavLink | NavGroup;

interface NavSection {
  label: string;
  items: NavItem[];
}

function isGroup(item: NavItem): item is NavGroup {
  return 'children' in item;
}

const sections: NavSection[] = [
  {
    label: 'Workspace',
    items: [
      { href: '/my-day', label: 'My Day',  icon: Sun },
      { href: '/actions',         label: 'Actions', icon: CheckSquare },
    ],
  },
  {
    label: 'Pillars',
    items: [
      { href: '/pillars/discover',    label: 'Discover',    icon: Search        },
      { href: '/pillars/engage',      label: 'Engage',      icon: MessageSquare },
      { href: '/pillars/commit',      label: 'Commit',      icon: FileCheck     },
      { href: '/pillars/accelerate',  label: 'Accelerate',  icon: Zap           },
      { href: '/pillars/fundraising', label: 'Fundraising', icon: Banknote      },
      { href: '/pillars/operations',  label: 'Operations',  icon: Settings      },
    ],
  },
  {
    label: 'Plans',
    items: [
      { href: '/mockups/objectives', label: 'Objectives', icon: Target      },
      { href: '/mockups/team',       label: 'Team',       icon: UsersRound  },
    ],
  },
  {
    label: 'Archive',
    items: [
      { href: '/completed', label: 'Completed', icon: Archive },
    ],
  },
];

/* ------------------------------------------------------------------ *
 *  Everything below renders the sidebar. You rarely need to touch it.
 * ------------------------------------------------------------------ */

function sectionContainsPath(section: NavSection, pathname: string): boolean {
  return section.items.some((item) => {
    if (isGroup(item)) {
      return (
        pathname === item.href ||
        pathname.startsWith(item.href + '/') ||
        item.children.some((c) => pathname === c.href || pathname.startsWith(c.href + '/'))
      );
    }
    return pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href + '/'));
  });
}

export function Sidebar() {
  const pathname = usePathname();

  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const s of sections) initial[s.label] = true;
    return initial;
  });

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  function toggleSection(label: string) {
    setOpenSections((prev) => ({ ...prev, [label]: !prev[label] }));
  }

  function toggleGroup(href: string) {
    setOpenGroups((prev) => ({ ...prev, [href]: !prev[href] }));
  }

  return (
    <nav
      style={{
        width: layout.sidebar.width,
        minWidth: layout.sidebar.width,
        backgroundColor: colors.white,
        borderRight: `1px solid ${colors.neutral[200]}`,
        padding: `${spacing[6]} 0`,
        display: 'flex',
        flexDirection: 'column',
        boxShadow: shadows.subtle,
        overflowY: 'auto',
      }}
    >
      {/* Boreal wordmark — "Boreal" + north star ✦ */}
      <div style={{ padding: `0 ${spacing[5]}`, marginBottom: spacing[8] }}>
        <span
          style={{
            fontSize: fontSize.title3,
            fontWeight: fontWeight.bold,
            color: colors.primary.black,
            letterSpacing: '-0.01em',
          }}
        >
          Boreal
          <span
            style={{
              color: colors.primary.brand,
              marginLeft: '3px',
              fontSize: fontSize.subheadline,
              verticalAlign: 'super',
              lineHeight: 1,
            }}
          >
            ✦
          </span>
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing[3] }}>
        {sections.map((section) => {
          const isSectionOpen = openSections[section.label] ?? false;
          return (
            <div key={section.label}>
              <button
                onClick={() => toggleSection(section.label)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                  padding: `${spacing[2]} ${spacing[5]}`,
                  fontSize: '10px',
                  fontWeight: fontWeight.semibold,
                  color: colors.neutral[500],
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  backgroundColor: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <span>{section.label}</span>
                {isSectionOpen ? (
                  <ChevronDown size={12} color={colors.neutral[400]} />
                ) : (
                  <ChevronRight size={12} color={colors.neutral[400]} />
                )}
              </button>

              {isSectionOpen && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: spacing[1], marginTop: spacing[1] }}>
                  {section.items.map((item) => {
                    if (isGroup(item)) {
                      const isGroupActive = pathname.startsWith(item.href);
                      const isOpen = openGroups[item.href] || isGroupActive;

                      return (
                        <div key={item.href}>
                          <button
                            onClick={() => toggleGroup(item.href)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              width: '100%',
                              gap: spacing[3],
                              padding: `${spacing[3]} ${spacing[5]}`,
                              fontSize: fontSize.callout,
                              fontWeight: isGroupActive ? fontWeight.semibold : fontWeight.regular,
                              color: isGroupActive ? colors.primary.dark : colors.textSecondary,
                              backgroundColor: 'transparent',
                              border: 'none',
                              cursor: 'pointer',
                              textAlign: 'left',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: spacing[3] }}>
                              <item.icon size={18} />
                              {item.label}
                            </div>
                            {isOpen ? (
                              <ChevronDown size={14} color={colors.neutral[400]} />
                            ) : (
                              <ChevronRight size={14} color={colors.neutral[400]} />
                            )}
                          </button>

                          {isOpen && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
                              {item.children.map((child) => {
                                const isChildActive = pathname === child.href;
                                return (
                                  <Link
                                    key={child.href}
                                    href={child.href}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: spacing[2],
                                      padding: `${spacing[2]} ${spacing[5]} ${spacing[2]} ${spacing[10]}`,
                                      fontSize: fontSize.footnote,
                                      fontWeight: isChildActive ? fontWeight.semibold : fontWeight.regular,
                                      color: isChildActive ? colors.primary.dark : colors.textSecondary,
                                      backgroundColor: isChildActive ? colors.neutral[100] : 'transparent',
                                      textDecoration: 'none',
                                      borderLeft: isChildActive
                                        ? `3px solid ${colors.primary.brand}`
                                        : '3px solid transparent',
                                    }}
                                  >
                                    <child.icon size={14} />
                                    {child.label}
                                  </Link>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    }

                    const isActive = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: spacing[3],
                          padding: `${spacing[3]} ${spacing[5]}`,
                          fontSize: fontSize.callout,
                          fontWeight: isActive ? fontWeight.semibold : fontWeight.regular,
                          color: isActive ? colors.primary.dark : colors.textSecondary,
                          backgroundColor: isActive ? colors.neutral[100] : 'transparent',
                          textDecoration: 'none',
                          borderLeft: isActive
                            ? `3px solid ${colors.primary.brand}`
                            : '3px solid transparent',
                        }}
                      >
                        <item.icon size={18} />
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}
