// A deliberate stub. The sidebar Settings button used to be a <button> with no
// route at all, which did nothing when clicked (DB_AUDIT F9). Rather than hide
// the button, it now leads somewhere that says plainly what isn't built yet.
// The real page arrives with the gradebook work — see docs/GRADEBOOK_AND_ADMIN.md.

import Link from "next/link";
import { Settings, ArrowLeft } from "lucide-react";

export default function SettingsPage() {
  return (
    <div className="p-6 lg:p-8 max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link
          href="/dashboard"
          className="p-2 rounded-md hover:bg-fill text-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="font-display text-2xl font-bold">Settings</h1>
          <p className="text-muted text-sm mt-0.5">Not built yet — here is what is coming.</p>
        </div>
      </div>

      <div className="bg-card border border-rule rounded-md p-8 text-center">
        <div className="w-12 h-12 rounded-md bg-fill flex items-center justify-center mx-auto mb-4">
          <Settings className="w-6 h-6 text-muted" />
        </div>
        <h2 className="font-display font-semibold mb-2">Coming soon</h2>
        <p className="text-muted text-sm max-w-md mx-auto mb-6">
          Defaults for new games — how long each question runs, how long answers stay
          on screen, and whether games advance on their own — will live here. Until
          then those are set per game, and auto-advance is a button on the projector
          screen while you host.
        </p>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-grass text-on-grass font-semibold text-sm"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
