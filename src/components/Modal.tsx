'use client';

import type { ReactNode } from 'react';
import { ui } from '@/lib/adminUi';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  maxWidth?: number;
}

export default function Modal({ title, onClose, children, maxWidth }: ModalProps) {
  return (
    <div
      className={ui.modalOverlay}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={ui.modalCard}
        style={maxWidth ? { maxWidth } : undefined}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <h2 className={ui.modalTitle}>{title}</h2>
        {children}
      </div>
    </div>
  );
}
