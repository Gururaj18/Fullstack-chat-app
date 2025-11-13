import { useEffect, useState } from "react";
import { useContactStore } from "../store/useContactStore";
import { Lock } from "lucide-react";
import toast from "react-hot-toast";

const PrivacySettings = () => {
  const { privacySettings, getPrivacySettings, updatePrivacySettings } = useContactStore();
  const [allowMessagesFromAnyone, setAllowMessagesFromAnyone] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    getPrivacySettings();
  }, [getPrivacySettings]);

  useEffect(() => {
    if (privacySettings) {
      setAllowMessagesFromAnyone(privacySettings.allowMessagesFromAnyone ?? true);
    }
  }, [privacySettings]);

  const handleToggle = async () => {
    setIsSaving(true);
    try {
      await updatePrivacySettings(!allowMessagesFromAnyone);
      setAllowMessagesFromAnyone(!allowMessagesFromAnyone);
    } catch (error) {
      console.error("Error updating privacy settings:", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-base-200 rounded-lg p-6">
        <div className="flex items-center gap-3 mb-4">
          <Lock className="size-6 text-primary" />
          <h3 className="text-lg font-semibold">Privacy Settings</h3>
        </div>

        <div className="divider my-4"></div>

        <div className="space-y-4">
          {/* Allow Messages From Anyone */}
          <div className="flex items-center justify-between p-4 bg-base-100 rounded-lg">
            <div>
              <h4 className="font-medium">Allow Messages from Anyone</h4>
              <p className="text-sm text-zinc-500 mt-1">
                {allowMessagesFromAnyone
                  ? "Anyone can message you directly"
                  : "Only contacts can message you. Others must send a contact request first"}
              </p>
            </div>
            <input
              type="checkbox"
              checked={allowMessagesFromAnyone}
              onChange={handleToggle}
              disabled={isSaving}
              className="toggle toggle-primary"
            />
          </div>

          {/* Info Box */}
          <div className="alert alert-info">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              className="stroke-current shrink-0 w-6 h-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              ></path>
            </svg>
            <div>
              <h3 className="font-bold">How it works</h3>
              <div className="text-xs">
                {allowMessagesFromAnyone ? (
                  <p>
                    Anyone can send you messages directly. They'll appear in your chat list
                    immediately.
                  </p>
                ) : (
                  <p>
                    Unknown users must send you a contact request first. You can accept or reject
                    the request from your Contact Requests section.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrivacySettings;
