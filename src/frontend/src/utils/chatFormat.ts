import type { MessageView } from '../backend';

export function formatTimestamp(timestamp: bigint): string {
  const date = new Date(Number(timestamp) / 1_000_000); // Convert nanoseconds to milliseconds
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatLastSeen(timestamp: bigint): string {
  const date = new Date(Number(timestamp) / 1_000_000);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Active now';
  if (diffMins < 60) return `${diffMins} minutes ago`;
  if (diffHours < 24) return `${diffHours} hours ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  
  return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

export function getMessageStatus(
  message: MessageView,
  currentUserId: string
): 'sent' | 'delivered' | 'read' {
  // Only show status for own messages
  if (message.author !== currentUserId) {
    return 'sent';
  }

  // Check if read by any other user
  const readByOthers = message.readBy.filter(([userId]) => userId !== currentUserId);
  if (readByOthers.length > 0) {
    return 'read';
  }

  // Check if delivered to any other user
  const deliveredToOthers = message.deliveredTo.filter(([userId]) => userId !== currentUserId);
  if (deliveredToOthers.length > 0) {
    return 'delivered';
  }

  return 'sent';
}
