import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('names the app and offers its source, as the AGPL asks', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'Ciclina' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver el código fuente' })).toHaveAttribute(
      'href',
      'https://github.com/OssprO/ciclina',
    );
  });
});
