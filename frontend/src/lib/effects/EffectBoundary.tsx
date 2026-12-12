import React from 'react';

interface EffectBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface EffectBoundaryState {
  hasError: boolean;
}

/**
 * Prevents any visual effect error from breaking interaction or hiding data.
 */
export class EffectBoundary extends React.Component<EffectBoundaryProps, EffectBoundaryState> {
  state: EffectBoundaryState = { hasError: false };

  static getDerivedStateFromError(): EffectBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch() {
    // Intentionally silent in UI; effects degrade gracefully to fallback/children
  }

  override render() {
    if (this.state.hasError) {
      return this.props.fallback ?? this.props.children;
    }
    return this.props.children;
  }
}
