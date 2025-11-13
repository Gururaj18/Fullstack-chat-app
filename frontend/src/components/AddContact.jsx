import { useEffect, useState } from "react";
import { useContactStore } from "../store/useContactStore";
import { UserPlus, Search, X } from "lucide-react";
import toast from "react-hot-toast";
import axios from "../lib/axios";

const AddContact = () => {
  const {
    sendContactRequest,
    contacts,
    contactRequests,
    getContacts,
    getContactRequests,
  } = useContactStore();

  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMessage, setSelectedMessage] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getContacts();
    getContactRequests();
  }, [getContacts, getContactRequests]);

  // Fetch all users when modal opens
  useEffect(() => {
    if (isOpen) {
      const fetchAllUsers = async () => {
        try {
          setLoading(true);
          const response = await axios.get("/contacts/all");
          setAllUsers(response.data);
        } catch (error) {
          console.error("Error fetching users:", error);
          toast.error("Failed to load users");
        } finally {
          setLoading(false);
        }
      };
      fetchAllUsers();
    }
  }, [isOpen]);

  const filteredUsers = allUsers.filter((user) => {
    // Exclude existing contacts
    const isContact = contacts.some((c) => c._id === user._id);
    // Exclude users with pending requests sent
    const hasSentRequest = contactRequests.some((r) => r._id === user._id);

    return !isContact && !hasSentRequest && user.fullName.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const handleSendRequest = async (user, message) => {
    try {
      await sendContactRequest(user._id, message);
      setSelectedUser(null);
      setSelectedMessage("");
      setSearchQuery("");
      setIsOpen(false);
    } catch (error) {
      console.error("Error:", error);
    }
  };

  return (
    <>
      {/* Button to open menu */}
      <button
        onClick={() => setIsOpen(true)}
        className="btn btn-sm gap-2 hidden lg:flex absolute top-5 right-5"
      >
        <UserPlus className="size-4" />
        Add Contact
      </button>

      {/* Mobile Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="btn btn-sm btn-circle lg:hidden fixed bottom-5 right-5 z-40"
      >
        <UserPlus className="size-5" />
      </button>

      {/* Modal */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-base-100 rounded-lg w-full max-w-md max-h-[90vh] flex flex-col shadow-xl">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-base-300">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <UserPlus className="size-5" />
                Add Contact
              </h2>
              <button
                onClick={() => {
                  setIsOpen(false);
                  setSelectedUser(null);
                  setSelectedMessage("");
                  setSearchQuery("");
                }}
                className="btn btn-ghost btn-sm btn-circle"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Search Input */}
            {!selectedUser && (
              <div className="p-4 border-b border-base-300">
                <div className="form-control">
                  <label className="input input-bordered flex items-center gap-2">
                    <Search className="size-4" />
                    <input
                      type="text"
                      placeholder="Search users..."
                      className="flex-1 outline-none"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Content */}
            <div className="flex-1 overflow-y-auto">
              {!selectedUser ? (
                <>
                  {loading ? (
                    <div className="p-6 text-center">
                      <span className="loading loading-spinner loading-sm"></span>
                    </div>
                  ) : filteredUsers.length === 0 ? (
                    <div className="p-6 text-center text-sm text-zinc-500">
                      {searchQuery
                        ? "No users found"
                        : "All users are already in your contacts or have pending requests"}
                    </div>
                  ) : (
                    <div className="divide-y divide-base-300">
                      {filteredUsers.map((user) => (
                        <button
                          key={user._id}
                          onClick={() => setSelectedUser(user)}
                          className="w-full p-4 flex items-center gap-3 hover:bg-base-300 transition-colors text-left"
                        >
                          <img
                            src={user.profilePic || "/avatar.png"}
                            alt={user.fullName}
                            className="size-12 rounded-full object-cover"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="font-medium truncate">{user.fullName}</div>
                            <div className="text-sm text-zinc-500 truncate">{user.email}</div>
                          </div>
                          <UserPlus className="size-5 text-blue-500" />
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                // Message Input for Selected User
                <div className="p-4 flex flex-col gap-4">
                  {/* Selected User Info */}
                  <div className="flex items-center gap-3 p-3 bg-base-300/50 rounded-lg">
                    <img
                      src={selectedUser.profilePic || "/avatar.png"}
                      alt={selectedUser.fullName}
                      className="size-12 rounded-full object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{selectedUser.fullName}</div>
                      <div className="text-sm text-zinc-500 truncate">{selectedUser.email}</div>
                    </div>
                  </div>

                  {/* Message Input */}
                  <div className="form-control gap-2">
                    <label className="label">
                      <span className="label-text">Message</span>
                    </label>
                    <textarea
                      placeholder="Hi, I'd like to add you as a contact"
                      className="textarea textarea-bordered resize-none"
                      rows="3"
                      value={selectedMessage}
                      onChange={(e) => setSelectedMessage(e.target.value)}
                      maxLength="100"
                    />
                    <span className="text-xs text-zinc-500 text-right">
                      {selectedMessage.length}/100
                    </span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setSelectedUser(null);
                        setSelectedMessage("");
                        setSearchQuery("");
                      }}
                      className="btn btn-ghost flex-1"
                    >
                      Back
                    </button>
                    <button
                      onClick={() =>
                        handleSendRequest(
                          selectedUser,
                          selectedMessage || "Hi, I'd like to add you as a contact"
                        )
                      }
                      className="btn btn-primary flex-1"
                    >
                      Send Request
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AddContact;
