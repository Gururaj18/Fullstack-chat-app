import { useChatStore } from "../store/useChatStore";
import { useNotificationStore } from "../store/useNotificationStore";
import { useEffect, useRef, useState } from "react";

import ChatHeader from "./ChatHeader";
import MessageInput from "./MessageInput";
import MessageSkeleton from "./skeletons/MessageSkeleton";
import MessageActions from "./MessageActions";
import { useAuthStore } from "../store/useAuthStore";
import { formatMessageTime } from "../lib/utils";
import { MoreVertical } from "lucide-react";

const ChatContainer = () => {
  const {
    messages,
    getMessages,
    isMessagesLoading,
    selectedUser,
    subscribeToMessages,
    unsubscribeFromMessages,
    markMessageAsRead,
  } = useChatStore();
  const { authUser } = useAuthStore();
  const { clearNotifications } = useNotificationStore();
  const messageEndRef = useRef(null);
  const [activeMessageMenu, setActiveMessageMenu] = useState(null);

  useEffect(() => {
    getMessages(selectedUser._id);

    subscribeToMessages();

    return () => unsubscribeFromMessages();
  }, [selectedUser._id, getMessages, subscribeToMessages, unsubscribeFromMessages]);

  // Clear notifications when opening a chat
  useEffect(() => {
    clearNotifications(selectedUser._id);
  }, [selectedUser._id, clearNotifications]);

  useEffect(() => {
    if (messageEndRef.current && messages) {
      messageEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // Mark messages as read when viewing them
  useEffect(() => {
    messages.forEach((message) => {
      if (message.receiverId === authUser._id && !message.isRead) {
        markMessageAsRead(message._id);
      }
    });
  }, [messages, authUser._id, markMessageAsRead]);

  if (isMessagesLoading) {
    return (
      <div className="flex-1 flex flex-col overflow-auto">
        <ChatHeader />
        <MessageSkeleton />
        <MessageInput />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-auto">
      <ChatHeader />

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message._id}
            className={`chat ${message.senderId === authUser._id ? "chat-end" : "chat-start"} group`}
            ref={messageEndRef}
          >
            <div className="chat-image avatar">
              <div className="size-10 rounded-full border">
                <img
                  src={
                    message.senderId === authUser._id
                      ? authUser.profilePic || "/avatar.png"
                      : selectedUser.profilePic || "/avatar.png"
                  }
                  alt="profile pic"
                />
              </div>
            </div>
            <div className="chat-header mb-1 flex items-center gap-2">
              <time className="text-xs opacity-50">
                {formatMessageTime(message.createdAt)}
              </time>
              {message.senderId === authUser._id && (
                <span className="text-xs">
                  {message.isRead ? "✓✓" : "✓"}
                </span>
              )}
              {message.isEdited && <span className="text-xs text-gray-500">(edited)</span>}
              {message.isPinned && <span className="text-xs badge badge-sm">📌 Pinned</span>}
            </div>
            <div className="relative">
              <div className={`chat-bubble flex flex-col ${message.isDeleted ? "opacity-50" : ""}`}>
                {message.image && !message.isDeleted && (
                  <img
                    src={message.image}
                    alt="Attachment"
                    className="sm:max-w-[200px] rounded-md mb-2"
                  />
                )}
                {message.text && <p>{message.text}</p>}
              </div>

              {/* Reactions display */}
              {message.reactions && message.reactions.length > 0 && (
                <div className="flex gap-1 mt-1 flex-wrap">
                  {message.reactions.map((reaction) => (
                    <div
                      key={reaction.emoji}
                      className="flex items-center gap-1 bg-base-300 rounded-full px-2 py-1 text-xs cursor-pointer hover:bg-base-200"
                      title={reaction.addedBy.map((id) => id).join(", ")}
                    >
                      <span>{reaction.emoji}</span>
                      <span className="text-[10px]">{reaction.addedBy.length}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Message actions menu trigger */}
              <button
                onClick={() =>
                  setActiveMessageMenu(activeMessageMenu === message._id ? null : message._id)
                }
                className="absolute -top-2 -right-8 opacity-0 group-hover:opacity-100 transition-opacity btn btn-xs btn-ghost"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {/* Message actions menu */}
              {activeMessageMenu === message._id && (
                <MessageActions
                  message={message}
                  onClose={() => setActiveMessageMenu(null)}
                />
              )}
            </div>
          </div>
        ))}
      </div>

      <MessageInput />
    </div>
  );
};
export default ChatContainer;
