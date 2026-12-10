// "/settings": account details and the user's own Gemini API key.
import { useAuth } from "../context/AuthContext";
import { DashboardLayout } from "../components/dashboard/DashboardLayout";
import { AccountCard } from "../components/settings/AccountCard";
import { GeminiKeySection } from "../components/settings/GeminiKeySection";
import "../styles/dashboard-page.css";
import "../styles/settings-page.css";

export default function SettingsPage() {
  const { user, updateUser } = useAuth();

  return (
    <DashboardLayout heading="Settings" subheading="Manage your account and integrations.">
      <div className="settings-grid">
        <AccountCard />
        {/* Data flows down as a prop (hasKey); the child reports changes back by calling onChange. */}
        <GeminiKeySection hasKey={user.hasGeminiKey} onChange={(hasKey) => updateUser({ hasGeminiKey: hasKey })} />
      </div>
    </DashboardLayout>
  );
}
