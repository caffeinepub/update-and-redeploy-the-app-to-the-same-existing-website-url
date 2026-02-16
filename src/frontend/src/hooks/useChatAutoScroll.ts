import { useRef, useCallback, useEffect } from 'react';

const BOTTOM_THRESHOLD = 100; // pixels from bottom to consider "at bottom"

export function useChatAutoScroll() {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef(true);
  const previousScrollHeightRef = useRef(0);

  // Check if user is near the bottom
  const checkIfNearBottom = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return false;

    const { scrollTop, scrollHeight, clientHeight } = container;
    const distanceFromBottom = scrollHeight - scrollTop - clientHeight;
    return distanceFromBottom <= BOTTOM_THRESHOLD;
  }, []);

  // Scroll to bottom
  const scrollToBottom = useCallback((smooth = false) => {
    const container = scrollContainerRef.current;
    if (!container) return;

    container.scrollTo({
      top: container.scrollHeight,
      behavior: smooth ? 'smooth' : 'auto',
    });
    isNearBottomRef.current = true;
  }, []);

  // Handle scroll event
  const handleScroll = useCallback(() => {
    isNearBottomRef.current = checkIfNearBottom();
  }, [checkIfNearBottom]);

  // Preserve scroll position when prepending messages
  const preserveScrollPosition = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const previousScrollHeight = previousScrollHeightRef.current;
    const currentScrollHeight = container.scrollHeight;

    if (previousScrollHeight > 0 && currentScrollHeight > previousScrollHeight) {
      // Adjust scroll position to maintain visual position
      const heightDifference = currentScrollHeight - previousScrollHeight;
      container.scrollTop += heightDifference;
    }

    previousScrollHeightRef.current = currentScrollHeight;
  }, []);

  // Update scroll height reference
  const updateScrollHeight = useCallback(() => {
    const container = scrollContainerRef.current;
    if (container) {
      previousScrollHeightRef.current = container.scrollHeight;
    }
  }, []);

  return {
    scrollContainerRef,
    isNearBottom: () => isNearBottomRef.current,
    scrollToBottom,
    handleScroll,
    preserveScrollPosition,
    updateScrollHeight,
  };
}
