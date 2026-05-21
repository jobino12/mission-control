'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { colors, spacing, shadows, zIndex, fontSize, fontWeight, layout } from '@/lib/tokens';

interface SidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: string;
}

/**
 * A panel that slides in from the right edge of the screen.
 * Use it to show the details of a row the user clicked in a table.
 *
 * Example:
 *   const [selected, setSelected] = useState<Row | null>(null);
 *   <Table data={rows} onRowClick={setSelected} ... />
 *   <SidePanel isOpen={!!selected} onClose={() => setSelected(null)} title="Details">
 *     {selected && <div>{selected.name}</div>}
 *   </SidePanel>
 */
export const SidePanel = ({
  isOpen,
  onClose,
  title,
  children,
  footer,
  width = layout.detailDrawer.width,
}: SidePanelProps) => {
  // Close on the Escape key, and lock background scroll while open.
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.addEventListener('keydown', handleEsc);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <>
      {/* Dimmed backdrop — clicking it closes the panel. */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.4)',
          zIndex: zIndex.modal,
          animation: 'fadeIn 0.2s ease-out forwards',
        }}
      />

      {/* The panel itself. */}
      <aside
        style={{
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          width,
          maxWidth: '100vw',
          backgroundColor: colors.white,
          boxShadow: shadows.xl,
          zIndex: zIndex.modal + 1,
          display: 'flex',
          flexDirection: 'column',
          animation: 'slideIn 0.25s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: spacing[5],
            borderBottom: `1px solid ${colors.neutral[200]}`,
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: fontSize.title3,
              fontWeight: fontWeight.bold,
              color: colors.textPrimary,
            }}
          >
            {title}
          </h2>
          <button
            onClick={onClose}
            aria-label="Close"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: colors.neutral[500],
              display: 'flex',
              alignItems: 'center',
              padding: spacing[1],
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: spacing[5] }}>{children}</div>

        {/* Optional footer for action buttons */}
        {footer && (
          <div
            style={{
              padding: spacing[5],
              borderTop: `1px solid ${colors.neutral[200]}`,
              display: 'flex',
              gap: spacing[3],
              justifyContent: 'flex-end',
            }}
          >
            {footer}
          </div>
        )}
      </aside>
    </>
  );
};
