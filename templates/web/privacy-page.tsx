import type { Metadata } from "next";

// Next.js App Router page at app/privacy/page.tsx. Plain markup on purpose: wrap it in your own layout/components.
// Edit EVERY [BRACKET] so it states only what your app really does. Add /privacy to your sitemap.
const UPDATED = "[date]"; // update whenever the policy changes
const EMAIL = "privacy@example.com";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How MyApp handles your information: what we collect, why, and the choices you have.",
  alternates: { canonical: "https://example.com/privacy" },
};

export default function PrivacyPage() {
  return (
    <article style={{ maxWidth: 680, margin: "0 auto", padding: "32px 16px", lineHeight: 1.65 }}>
      <h1>Privacy Policy</h1>
      <p>Last updated {UPDATED}</p>
      <p>MyApp (“we”, “us”) [one sentence: what the app does]. This policy covers the MyApp website (example.com) and the MyApp Android app. [Say who the app is for.]</p>

      <h2>What we collect</h2>
      <ul>
        <li><strong>Account:</strong> [none needed / describe what you ask for].</li>
        <li><strong>Saved items:</strong> [stored only on your device / describe]. Delete this line if untrue.</li>
        <li><strong>Email address:</strong> only if you choose to enter it (for example to contact us).</li>
        <li><strong>Usage statistics:</strong> [name your analytics tool and what it records, or delete this line].</li>
        <li><strong>Push notifications:</strong> if you allow them, a device token is stored so we can send you notifications. You can turn them off in your phone settings.</li>
        <li><strong>Location:</strong> [we do not collect it / describe].</li>
      </ul>

      <h2>How we use it</h2>
      <p>To run and improve MyApp and to answer your messages. [We do not sell your information and we show no third-party advertising. Delete if untrue.]</p>

      <h2>Who else sees it</h2>
      <p>Only the services that help us run MyApp: [list your real providers: hosting, database, analytics, Firebase Cloud Messaging for notifications, email]. Links in MyApp open websites run by others; their own policies apply there.</p>

      <h2>Your choices</h2>
      <p>You can ask us to delete any information we hold about you by writing to us. You can clear data stored on your device at any time by clearing the app’s data.</p>

      <h2>Children</h2>
      <p>[Edit to match your audience, e.g. MyApp is meant for adults.] We do not knowingly collect personal information from children.</p>

      <h2>Changes</h2>
      <p>If this policy changes, the date above changes with it.</p>

      <h2>Contact</h2>
      <p>Questions or deletion requests: <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>
    </article>
  );
}
