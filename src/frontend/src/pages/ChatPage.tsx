import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LogOut, Send, Trash2, Check, CheckCheck, ArrowDown, Loader2 } from 'lucide-react';
import { useChatQueries } from '../hooks/useChatQueries';
import { useChatAutoScroll } from '../hooks/useChatAutoScroll';
import { formatTimestamp, formatLastSeen, getMessageStatus } from '../utils/chatFormat';
import type { ChatSession } from '../App';

type ChatPageProps = {
  session: ChatSession;
  onLogout: () => void;
};

export function ChatPage({ session, onLogout }: ChatPageProps) {
  const [messageInput, setMessageInput] = useState('');
  const [showScrollButton, setShowScrollButton] = useState(false);
  const previousMessageCountRef = useRef(0);
  const isLoadingOlderRef = useRef(false);
  
  const {
    messages,
    lastSeen,
    isLoadingMessages,
    sendMessage,
    isSendingMessage,
    deleteAllMessages,
    isDeletingMessages,
    loadOlderMessages,
    isLoadingOlderMessages,
  } = useChatQueries(session.passcode);

  const {
    scrollContainerRef,
    isNearBottom,
    scrollToBottom,
    handleScroll: handleAutoScroll,
    preserveScrollPosition,
    updateScrollHeight,
  } = useChatAutoScroll();

  // Auto-scroll to bottom on initial load
  useEffect(() => {
    if (!isLoadingMessages && messages.length > 0 && previousMessageCountRef.current === 0) {
      setTimeout(() => scrollToBottom(false), 100);
      previousMessageCountRef.current = messages.length;
    }
  }, [isLoadingMessages, messages.length, scrollToBottom]);

  // Auto-scroll when new messages arrive (only if user is at bottom)
  useEffect(() => {
    if (messages.length > previousMessageCountRef.current && !isLoadingOlderRef.current) {
      if (isNearBottom()) {
        setTimeout(() => scrollToBottom(true), 50);
      } else {
        setShowScrollButton(true);
      }
      previousMessageCountRef.current = messages.length;
    }
    isLoadingOlderRef.current = false;
  }, [messages.length, isNearBottom, scrollToBottom]);

  // Preserve scroll position when loading older messages
  useEffect(() => {
    if (isLoadingOlderMessages) {
      updateScrollHeight();
      isLoadingOlderRef.current = true;
    } else if (isLoadingOlderRef.current) {
      preserveScrollPosition();
    }
  }, [isLoadingOlderMessages, preserveScrollPosition, updateScrollHeight]);

  const handleScroll = () => {
    handleAutoScroll();
    
    // Update scroll button visibility
    if (isNearBottom()) {
      setShowScrollButton(false);
    }

    // Load older messages when scrolling near the top
    const container = scrollContainerRef.current;
    if (container && container.scrollTop < 200 && !isLoadingOlderMessages && !isLoadingMessages) {
      loadOlderMessages().catch(console.error);
    }
  };

  const handleSendMessage = async () => {
    if (!messageInput.trim() || isSendingMessage) return;
    
    await sendMessage(messageInput.trim());
    setMessageInput('');
    // Force scroll to bottom after sending
    setTimeout(() => scrollToBottom(true), 100);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleDeleteAll = async () => {
    try {
      await deleteAllMessages();
      previousMessageCountRef.current = 0;
    } catch (error) {
      console.error('Failed to delete messages:', error);
    }
  };

  const handleScrollToBottom = () => {
    scrollToBottom(true);
    setShowScrollButton(false);
  };

  // For admin: show both users' last-seen
  // For regular users: show only the other user's last-seen
  const abcdLastSeen = lastSeen?.find(([userId]) => userId === 'abcd');
  const wxyzLastSeen = lastSeen?.find(([userId]) => userId === 'wxyz');
  const otherUserLastSeen = lastSeen?.find(([userId]) => userId !== session.userId);

  return (
    <Card className="w-full max-w-4xl h-[600px] flex flex-col shadow-2xl">
      <CardHeader className="border-b flex-shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-2xl">Chat</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Logged in as: <span className="font-semibold">{session.userId}</span>
            </p>
            {session.role === 'admin' ? (
              <div className="mt-2 space-y-1">
                <p className="text-xs text-muted-foreground font-semibold">Admin View - All Users:</p>
                {abcdLastSeen && (
                  <p className="text-xs text-muted-foreground">
                    abcd: {formatLastSeen(abcdLastSeen[1])}
                  </p>
                )}
                {wxyzLastSeen && (
                  <p className="text-xs text-muted-foreground">
                    wxyz: {formatLastSeen(wxyzLastSeen[1])}
                  </p>
                )}
              </div>
            ) : (
              otherUserLastSeen && (
                <p className="text-xs text-muted-foreground mt-1">
                  Last seen: {formatLastSeen(otherUserLastSeen[1])}
                </p>
              )
            )}
          </div>
          <div className="flex gap-2">
            {session.role === 'admin' && (
              <Button 
                variant="destructive" 
                size="sm" 
                disabled={isDeletingMessages}
                onClick={handleDeleteAll}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                {isDeletingMessages ? 'Deleting...' : 'Delete All'}
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={onLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col p-0 overflow-hidden relative">
        {/* Messages Area - Scrollable */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto p-4"
        >
          {/* Loading older messages indicator */}
          {isLoadingOlderMessages && (
            <div className="flex items-center justify-center py-2 text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
              <span className="text-sm">Loading older messages...</span>
            </div>
          )}

          {isLoadingMessages ? (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              Loading messages...
            </div>
          ) : messages.length === 0 ? (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              No messages yet. Start the conversation!
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((msg, idx) => {
                const isOwnMessage = msg.author === session.userId;
                const status = getMessageStatus(msg, session.userId);
                
                return (
                  <div
                    key={`${msg.timestamp}-${idx}`}
                    className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[70%] rounded-lg p-3 ${
                        isOwnMessage
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted'
                      }`}
                    >
                      {!isOwnMessage && (
                        <div className="text-xs font-semibold mb-1 opacity-70">
                          {msg.author}
                        </div>
                      )}
                      <div className="whitespace-pre-wrap break-words">{msg.content}</div>
                      <div className="flex items-center justify-end gap-1 mt-1 text-xs opacity-70">
                        <span>{formatTimestamp(msg.timestamp)}</span>
                        {isOwnMessage && (
                          <>
                            {status === 'read' && <CheckCheck className="w-3 h-3" />}
                            {status === 'delivered' && <CheckCheck className="w-3 h-3 opacity-50" />}
                            {status === 'sent' && <Check className="w-3 h-3" />}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Scroll to bottom button */}
        {showScrollButton && (
          <Button
            onClick={handleScrollToBottom}
            size="icon"
            className="absolute bottom-20 right-6 rounded-full shadow-lg"
            variant="secondary"
          >
            <ArrowDown className="w-4 h-4" />
          </Button>
        )}

        {/* Input Area - Fixed at bottom */}
        <div className="border-t p-4 flex-shrink-0 bg-background">
          <div className="flex gap-2">
            <Input
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type a message..."
              disabled={isSendingMessage}
              className="flex-1"
            />
            <Button
              onClick={handleSendMessage}
              disabled={!messageInput.trim() || isSendingMessage}
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
