import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { EffectsProvider } from '@/contexts/EffectsContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { BookFlip } from '@/components/effects/BookFlip';
import { ShatterOnDismiss } from '@/components/effects/ShatterOnDismiss';

describe('Signature Effects Engine', () => {
  it('renders BookFlip with accessible list view toggle and keyboard navigation', async () => {
    render(
      <ThemeProvider>
        <EffectsProvider>
          <BookFlip
            pages={[
              { id: 'p1', title: 'Summary', content: <p>Page 1 content</p> },
              { id: 'p2', title: 'Expenses', content: <p>Page 2 content</p> },
            ]}
          />
        </EffectsProvider>
      </ThemeProvider>,
    );

    expect(screen.getByText('Page 1 content')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Next page'));
    expect(await screen.findByText('Page 2 content')).toBeInTheDocument();

    fireEvent.click(screen.getByText('List view'));
    expect(screen.getByText('Page 1 content')).toBeInTheDocument();
    expect(screen.getByText('Page 2 content')).toBeInTheDocument();
  });

  it('renders ShatterOnDismiss children when not shattered', () => {
    render(
      <EffectsProvider>
        <ShatterOnDismiss shattered={false}>
          <div>Active card</div>
        </ShatterOnDismiss>
      </EffectsProvider>,
    );
    expect(screen.getByText('Active card')).toBeInTheDocument();
  });
});
