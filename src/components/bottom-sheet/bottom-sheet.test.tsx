import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BottomSheet } from './bottom-sheet';

describe('BottomSheet', () => {
  it('renders nothing when closed', () => {
    render(
      <BottomSheet open={false} onClose={() => {}}>
        <div>content</div>
      </BottomSheet>,
    );
    expect(screen.queryByText('content')).toBeNull();
  });

  it('renders children with a title when open', () => {
    render(
      <BottomSheet open title="New habit" onClose={() => {}}>
        <div>content</div>
      </BottomSheet>,
    );
    expect(screen.getByText('New habit')).toBeInTheDocument();
    expect(screen.getByText('content')).toBeInTheDocument();
  });

  it('calls onClose when Escape pressed', () => {
    const onClose = vi.fn();
    render(
      <BottomSheet open onClose={onClose}>
        <div>content</div>
      </BottomSheet>,
    );
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });
});
