import type { ReactNode } from 'react';
import { Text } from './Text';

import { GlassCard } from './GlassContainer';

type Props = {
  title?: string;
  children: ReactNode;
  className?: string;
};

export function SectionCard({ title, children, className }: Props) {
  return (
    <GlassCard padding={16} className={className}>
      {title ? (
        <Text
          className="mb-[10px] font-semibold text-[16px] text-ink"
          style={{ letterSpacing: -0.2 }}
        >
          {title}
        </Text>
      ) : null}
      {children}
    </GlassCard>
  );
}
