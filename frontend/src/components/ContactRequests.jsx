import { useEffect, useState } from "react";
import { useContactStore } from "../store/useContactStore";
import { X, Check, MessageCircle } from "lucide-react";

const ContactRequests = () => {
  const {
    contactRequests,
    getContactRequests,
    acceptContactRequest,
    rejectContactRequest,
    isLoadingRequests,
  } = useContactStore();
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    getContactRequests();
  }, [getContactRequests]);

  const handleAccept = async (requesterId) => {
    try {
      await acceptContactRequest(requesterId);
    } catch (error) {
      console.error("Error accepting request:", error);
    }
  };

  const handleReject = async (requesterId) => {
    try {
      await rejectContactRequest(requesterId);
    } catch (error) {
      console.error("Error rejecting request:", error);
    }
  };

  if (isLoadingRequests) {
    return (
      <div className="p-3 text-center text-sm text-zinc-500">
        Loading requests...
      </div>
    );
  }

  if (contactRequests.length === 0) {
    return null;
  }

  return (
    <div className="border-b border-base-300">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full px-4 py-3 flex items-center gap-3 hover:bg-base-300 transition-colors"
      >
        <MessageCircle className="size-5 text-blue-500" />
        <span className="font-medium text-sm lg:text-base">Contact Requests</span>
        <span className="ml-auto bg-blue-500 text-white text-xs px-2 py-1 rounded-full font-semibold">
          {contactRequests.length}
        </span>
      </button>

      {/* Expanded List */}
      {expanded && (
        <div className="divide-y divide-base-300 bg-base-200/50">
          {contactRequests.map((user) => (
            <div
              key={user._id}
              className="p-3 flex items-center gap-3 hover:bg-base-300/50 transition-colors"
            >
              <img
                src={user.profilePic || "/avatar.png"}
                alt={user.fullName}
                className="size-10 rounded-full object-cover"
              />

              <div className="flex-1 min-w-0 hidden sm:block">
                <div className="font-medium text-sm truncate">{user.fullName}</div>
                <div className="text-xs text-zinc-500">Wants to chat</div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleAccept(user._id)}
                  className="p-1.5 rounded-full bg-green-500/20 hover:bg-green-500/30 text-green-500 transition-colors"
                  title="Accept"
                >
                  <Check className="size-4" />
                </button>
                <button
                  onClick={() => handleReject(user._id)}
                  className="p-1.5 rounded-full bg-red-500/20 hover:bg-red-500/30 text-red-500 transition-colors"
                  title="Reject"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ContactRequests;
