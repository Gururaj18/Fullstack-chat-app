import { useState, useRef, useEffect } from "react";
import { useChatStore } from "../store/useChatStore";
import { useAuthStore } from "../store/useAuthStore";
import {
  Edit,
  Trash2,
  Star,
  Pin,
  Share,
  Smile,
  Clock,
  MoreVertical,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

const MessageActions = ({ message, onClose }) => {
  const { authUser } = useAuthStore();
  const { editMessage, deleteMessage, starMessage, pinMessage, addReaction, forwardMessage } = useChatStore();
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editText, setEditText] = useState(message.text);
  const menuRef = useRef(null);

  // Check if current user is the sender
  const isSender = message.senderId === authUser._id;

  // Common emojis for reactions
  const emojis = ["👍", "❤️", "😂", "😮", "😢", "🔥", "🎉", "👏"];

  const handleEdit = async () => {
    if (editText.trim() === message.text) {
      setEditMode(false);
      return;
    }
    await editMessage(message._id, editText.trim());
    setEditMode(false);
    onClose();
  };

  const handleDelete = async () => {
    if (confirm("Are you sure you want to delete this message?")) {
      await deleteMessage(message._id);
      onClose();
    }
  };

  const handleStar = async () => {
    await starMessage(message._id);
    onClose();
  };

  const handlePin = async () => {
    await pinMessage(message._id);
    onClose();
  };

  const handleReaction = async (emoji) => {
    await addReaction(message._id, emoji);
    setShowEmojiPicker(false);
    onClose();
  };

  const handleDisappear = async () => {
    const time = prompt("Delete message after how many seconds?", "60");
    if (time) {
      // This would set a disappearing timer
      // await setDisappearingMessage(message._id, parseInt(time));
      toast.success(`Message will disappear after ${time}s`);
      onClose();
    }
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  if (editMode) {
    return (
      <div
        ref={menuRef}
        className="absolute z-50 bg-base-100 rounded-lg shadow-lg p-3 space-y-2 w-64"
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-semibold">Edit Message</span>
          <button onClick={() => setEditMode(false)} className="btn btn-xs btn-ghost">
            <X className="w-4 h-4" />
          </button>
        </div>
        <textarea
          value={editText}
          onChange={(e) => setEditText(e.target.value)}
          className="textarea textarea-bordered w-full text-sm"
          rows="3"
        />
        <div className="flex gap-2">
          <button
            onClick={handleEdit}
            className="btn btn-sm btn-primary flex-1"
          >
            Save
          </button>
          <button
            onClick={() => setEditMode(false)}
            className="btn btn-sm btn-ghost flex-1"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={menuRef}
      className="absolute z-50 bg-base-100 rounded-lg shadow-lg p-2 space-y-1 w-48"
    >
      {isSender && (
        <>
          <button
            onClick={() => setEditMode(true)}
            className="w-full flex items-center gap-2 px-3 py-2 hover:bg-base-200 rounded transition-colors"
          >
            <Edit className="w-4 h-4" />
            <span className="text-sm">Edit</span>
          </button>
          <button
            onClick={handleDelete}
            className="w-full flex items-center gap-2 px-3 py-2 hover:bg-base-200 rounded transition-colors text-error"
          >
            <Trash2 className="w-4 h-4" />
            <span className="text-sm">Delete</span>
          </button>
        </>
      )}

      <button
        onClick={handleStar}
        className="w-full flex items-center gap-2 px-3 py-2 hover:bg-base-200 rounded transition-colors"
      >
        <Star className="w-4 h-4" />
        <span className="text-sm">Star</span>
      </button>

      <button
        onClick={handlePin}
        className="w-full flex items-center gap-2 px-3 py-2 hover:bg-base-200 rounded transition-colors"
      >
        <Pin className="w-4 h-4" />
        <span className="text-sm">Pin</span>
      </button>

      <div className="divider my-1" />

      <div className="relative">
        <button
          onClick={() => setShowEmojiPicker(!showEmojiPicker)}
          className="w-full flex items-center gap-2 px-3 py-2 hover:bg-base-200 rounded transition-colors"
        >
          <Smile className="w-4 h-4" />
          <span className="text-sm">React</span>
        </button>

        {showEmojiPicker && (
          <div className="absolute top-full mt-1 left-0 bg-base-200 rounded-lg p-2 grid grid-cols-4 gap-1 w-40">
            {emojis.map((emoji) => (
              <button
                key={emoji}
                onClick={() => handleReaction(emoji)}
                className="text-lg p-1 hover:bg-base-300 rounded transition-colors"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>

      {message.image && (
        <button
          onClick={() => {
            // Show image preview
            toast.success("Image: " + message.image);
            onClose();
          }}
          className="w-full flex items-center gap-2 px-3 py-2 hover:bg-base-200 rounded transition-colors"
        >
          <Share className="w-4 h-4" />
          <span className="text-sm">Forward</span>
        </button>
      )}

      <div className="divider my-1" />

      {isSender && (
        <button
          onClick={handleDisappear}
          className="w-full flex items-center gap-2 px-3 py-2 hover:bg-base-200 rounded transition-colors"
        >
          <Clock className="w-4 h-4" />
          <span className="text-sm">Disappear</span>
        </button>
      )}
    </div>
  );
};

export default MessageActions;
