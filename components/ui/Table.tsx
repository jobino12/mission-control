import React from 'react';
import { colors, spacing, fontSize, fontWeight, borderRadius } from '@/lib/tokens';

interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => React.ReactNode;
  width?: string;
  sortable?: boolean;
  sortValue?: (row: T) => number | string;
}

interface TableProps<T> {
  columns: Column<T>[];
  data: T[];
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
}

// A sortable data table. Pass `columns` (what to show) and `data` (the rows).
// Pass `onRowClick` to make rows clickable — e.g. to open a side panel.
export function Table<T extends Record<string, unknown>>({
  columns,
  data,
  onRowClick,
  emptyMessage = 'No data',
}: TableProps<T>) {
  const [sortKey, setSortKey] = React.useState<string | null>(null);
  const [sortDir, setSortDir] = React.useState<'asc' | 'desc'>('desc');

  const handleSort = (col: Column<T>) => {
    if (!col.sortable) return;
    if (sortKey === col.key) {
      setSortDir(sortDir === 'desc' ? 'asc' : 'desc');
    } else {
      setSortKey(col.key);
      setSortDir('desc');
    }
  };

  const sortedData = React.useMemo(() => {
    if (!sortKey) return data;
    const col = columns.find((c) => c.key === sortKey);
    if (!col) return data;

    return [...data].sort((a, b) => {
      const aVal = col.sortValue ? col.sortValue(a) : (a[col.key] as number | string | null) ?? 0;
      const bVal = col.sortValue ? col.sortValue(b) : (b[col.key] as number | string | null) ?? 0;
      if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [data, sortKey, sortDir, columns]);

  return (
    <div style={{ overflowX: 'auto', borderRadius: borderRadius['3xl'], border: `1px solid ${colors.neutral[200]}` }}>
      <table
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          fontSize: fontSize.callout,
        }}
      >
        <thead>
          <tr style={{ backgroundColor: colors.neutral[50], borderBottom: `1px solid ${colors.neutral[200]}` }}>
            {columns.map((col) => (
              <th
                key={col.key}
                onClick={() => handleSort(col)}
                style={{
                  textAlign: 'left',
                  padding: `${spacing[3]} ${spacing[4]}`,
                  fontSize: fontSize.footnote,
                  fontWeight: fontWeight.medium,
                  color: colors.textSecondary,
                  width: col.width,
                  whiteSpace: 'nowrap',
                  cursor: col.sortable ? 'pointer' : undefined,
                  userSelect: col.sortable ? 'none' : undefined,
                }}
              >
                {col.header}
                {col.sortable && sortKey === col.key ? (sortDir === 'desc' ? ' ↓' : ' ↑') : ''}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sortedData.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                style={{
                  padding: spacing[8],
                  textAlign: 'center',
                  color: colors.textSecondary,
                }}
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            sortedData.map((row, i) => (
              <tr
                key={i}
                onClick={() => onRowClick?.(row)}
                style={{
                  borderBottom: i < sortedData.length - 1 ? `1px solid ${colors.neutral[200]}` : undefined,
                  cursor: onRowClick ? 'pointer' : undefined,
                  transition: 'background-color 150ms',
                }}
                onMouseEnter={(e) => {
                  if (onRowClick) (e.currentTarget as HTMLElement).style.backgroundColor = colors.neutral[50];
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.backgroundColor = '';
                }}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    style={{
                      padding: `${spacing[3]} ${spacing[4]}`,
                      color: colors.textPrimary,
                    }}
                  >
                    {col.render ? col.render(row) : (row[col.key] as React.ReactNode) ?? '—'}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
