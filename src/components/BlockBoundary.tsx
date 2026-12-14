"use client";

import { Component, type ReactNode } from "react";

interface Props {
  type: string;
  children: ReactNode;
}

/**
 * One block throwing at render time must not blank the whole page.
 * Error boundaries have to be class components.
 */
export class BlockBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    console.error(`[PageBuilder] block "${this.props.type}" crashed:`, error.message);
  }

  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}
