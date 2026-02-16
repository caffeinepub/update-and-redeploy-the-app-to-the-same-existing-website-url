import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useActor } from './useActor';
import type { MessageView } from '../backend';

const POLL_INTERVAL = 3000; // 3 seconds
const INITIAL_MESSAGE_LIMIT = 50; // Load 50 most recent messages initially
const LOAD_MORE_LIMIT = 30; // Load 30 more messages when scrolling up

export function useChatQueries(passcode: string) {
  const { actor, isFetching: isActorFetching } = useActor();
  const queryClient = useQueryClient();

  // Fetch latest messages with polling (for initial load and updates)
  const {
    data: messages = [],
    isLoading: isLoadingMessages,
  } = useQuery<MessageView[]>({
    queryKey: ['messages', passcode],
    queryFn: async () => {
      if (!actor) return [];
      // Fetch latest messages (newest first from backend, but we'll display oldest first)
      return actor.fetchLatestMessages(passcode, BigInt(INITIAL_MESSAGE_LIMIT));
    },
    enabled: !!actor && !isActorFetching && !!passcode,
    refetchInterval: POLL_INTERVAL,
  });

  // Track total messages loaded for pagination
  const totalLoadedRef = { current: messages.length };
  totalLoadedRef.current = messages.length;

  // Load older messages (pagination)
  const loadOlderMessagesMutation = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error('Actor not available');
      const currentTotal = totalLoadedRef.current;
      // Fetch from offset (older messages)
      const olderMessages = await actor.fetchMessages(
        passcode,
        BigInt(currentTotal),
        BigInt(LOAD_MORE_LIMIT)
      );
      return olderMessages;
    },
    onSuccess: (olderMessages) => {
      if (olderMessages.length > 0) {
        // Prepend older messages to the existing list
        queryClient.setQueryData(['messages', passcode], (old: MessageView[] = []) => {
          // Avoid duplicates by checking timestamps
          const existingTimestamps = new Set(old.map(m => m.timestamp.toString()));
          const newMessages = olderMessages.filter(
            m => !existingTimestamps.has(m.timestamp.toString())
          );
          return [...newMessages, ...old];
        });
      }
    },
  });

  // Fetch last seen with polling
  const { data: lastSeen = [] } = useQuery<Array<[string, bigint]>>({
    queryKey: ['lastSeen', passcode],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getLastSeen(passcode);
    },
    enabled: !!actor && !isActorFetching && !!passcode,
    refetchInterval: POLL_INTERVAL,
  });

  // Mark messages as delivered (runs on mount and periodically)
  useQuery({
    queryKey: ['markDelivered', passcode],
    queryFn: async () => {
      if (!actor) return null;
      await actor.markMessagesDelivered(passcode);
      return null;
    },
    enabled: !!actor && !isActorFetching && !!passcode,
    refetchInterval: POLL_INTERVAL,
  });

  // Mark messages as read (runs on mount and periodically)
  useQuery({
    queryKey: ['markRead', passcode],
    queryFn: async () => {
      if (!actor) return null;
      await actor.markMessagesRead(passcode);
      return null;
    },
    enabled: !!actor && !isActorFetching && !!passcode,
    refetchInterval: POLL_INTERVAL,
  });

  // Update last seen (runs on mount and periodically)
  useQuery({
    queryKey: ['updateLastSeen', passcode],
    queryFn: async () => {
      if (!actor) return null;
      await actor.updateLastSeen(passcode);
      return null;
    },
    enabled: !!actor && !isActorFetching && !!passcode,
    refetchInterval: POLL_INTERVAL,
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      if (!actor) throw new Error('Actor not available');
      await actor.sendMessage(passcode, content);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages', passcode] });
    },
  });

  // Delete all messages mutation using passcode-based admin delete
  const deleteAllMessagesMutation = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error('Actor not available');
      await actor.deleteChatDataWithPasscode(passcode);
    },
    onSuccess: () => {
      // Clear all message and last-seen caches
      queryClient.setQueryData(['messages', passcode], []);
      queryClient.setQueryData(['lastSeen', passcode], []);
      queryClient.invalidateQueries({ queryKey: ['messages'] });
      queryClient.invalidateQueries({ queryKey: ['lastSeen'] });
    },
  });

  return {
    messages,
    lastSeen,
    isLoadingMessages,
    sendMessage: sendMessageMutation.mutateAsync,
    isSendingMessage: sendMessageMutation.isPending,
    deleteAllMessages: deleteAllMessagesMutation.mutateAsync,
    isDeletingMessages: deleteAllMessagesMutation.isPending,
    loadOlderMessages: loadOlderMessagesMutation.mutateAsync,
    isLoadingOlderMessages: loadOlderMessagesMutation.isPending,
  };
}
