import { LegalDocument, LegalLink, LegalSection } from "@/features/marketing/legal-document";

export function PrivacyPolicy() {
  return (
    <LegalDocument title="Privacy policy" current="/privacy">
      <LegalSection id="what-alertify-is" title="What Alertify is">
        <p>
          Alertify is a heartbeat monitor. A cron job, a backup, or a script pings Alertify when it
          finishes. If that ping is late, Alertify sends an alert to the destinations you configured.
          The public site is{" "}
          <LegalLink href="https://alerty.in">https://alerty.in</LegalLink>.
        </p>
      </LegalSection>

      <LegalSection id="information-you-give-us" title="Information you give us">
        <ul className="flex list-disc flex-col gap-3 pl-5 marker:text-text-muted">
          <li>
            <span className="font-medium">Account.</span> We store the name and email you give us.
            Email-and-password signup stores a password hash (Argon2id). The raw password is never
            stored or returned.
          </li>
          <li>
            <span className="font-medium">Google Sign-In.</span> You can sign in with Google through
            Google Identity Services. From the Google ID token we receive and store only the Google
            account subject identifier (<code className="font-mono text-[0.9375em]">sub</code>),
            email address, name, and profile picture URL when Google provides one. A verified Google
            email is linked to an existing Alertify account with that email instead of creating a
            second account. A Google-only account has no password.
          </li>
          <li>
            <span className="font-medium">What we do not get from Google.</span> We do not request
            Gmail, Google Drive, Calendar, Contacts, or any other Google product scope. We do not
            read, write, or store the contents of a Google mailbox, Drive, or calendar.
          </li>
          <li>
            <span className="font-medium">Workspace data you create.</span> We store workspace and
            project names, and monitors (name, schedule, grace, and tags). We store ping tokens and
            ping URLs. Optional ping bodies are stored with the ping, capped, and not written to
            application logs. We store incidents, and the notification channels you configure: an
            email address, a Slack webhook URL, a Telegram bot token and chat id, or a webhook URL
            and an optional secret. We store API keys as a hash. The raw API key is shown once.
          </li>
          <li>
            <span className="font-medium">Session.</span> An HttpOnly cookie named{" "}
            <code className="font-mono text-[0.9375em]">alertify_session</code> holds a signed token
            so the dashboard stays signed in.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="google-user-data" title="Google user data">
        <dl className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <dt className="font-medium">Accessed</dt>
            <dd>
              Basic profile from Sign in with Google only: the Google account subject identifier,
              email address, name, and profile picture URL.
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="font-medium">Used for</dt>
            <dd>
              Creating the account, signing the person in, showing their name, and linking a Google
              sign-in to an existing account with the same verified email.
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="font-medium">Not used for advertising</dt>
            <dd>
              Google user data is not used for advertising. It is not sold. It is not used to train
              generalized machine-learning models. It is not shared with data brokers.
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="font-medium">Stored</dt>
            <dd>On Alertify&apos;s servers for as long as the account exists.</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="font-medium">Shared</dt>
            <dd>
              Only with the infrastructure and email providers that run Alertify, and only to
              operate the service. Workspace contents are not sent to Google.
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="font-medium">Revoking access</dt>
            <dd>
              You can revoke Alertify&apos;s Google access from your Google Account (Security →
              Third-party access). Revoking that stops future Google sign-in. It does not by itself
              delete the Alertify account. To delete the account, email{" "}
              <LegalLink href="mailto:hello@alerty.in">hello@alerty.in</LegalLink>.
            </dd>
          </div>
        </dl>
      </LegalSection>

      <LegalSection id="how-we-use-information" title="How we use information">
        <p>
          We use this information to run the service, authenticate you, and send the alerts,
          reports, and down reminders you turned on. We also use it to keep the service secure and
          to answer support mail. Reports and down reminders go to the workspace owner&apos;s
          account email. Monitor alerts go only to the channels you configured.
        </p>
      </LegalSection>

      <LegalSection id="who-else-receives-data" title="Who else receives data">
        <p>
          We do not sell personal information. Hosting and email-delivery providers process it to
          run Alertify. Slack, Telegram, or a webhook receives an alert only when you added that
          destination and an alert is due. Those payloads can include the monitor name and, when
          present, the latest ping body.
        </p>
      </LegalSection>

      <LegalSection id="how-long-we-keep-it" title="How long we keep it">
        <p>
          Account and workspace data stay while the account exists. Ping history older than the
          workspace plan&apos;s retention window is hidden in the product. That hide step is not a
          promise that the row is deleted on that date. Email{" "}
          <LegalLink href="mailto:hello@alerty.in">hello@alerty.in</LegalLink> to ask for account
          deletion. We delete the account and the workspace data tied to it, except where we must
          keep a record to meet a legal obligation or to resolve an abuse report already in
          progress.
        </p>
      </LegalSection>

      <LegalSection id="security" title="Security">
        <p>
          Connections use HTTPS. Passwords are stored as hashes. The session cookie is HttpOnly.
          Channel secrets are stored so alerts can be delivered. No method is perfect.
        </p>
      </LegalSection>

      <LegalSection id="children" title="Children">
        <p>
          Alertify is not for anyone under 16. We do not knowingly create accounts for children.
        </p>
      </LegalSection>

      <LegalSection id="changes" title="Changes">
        <p>
          We will change the &quot;Last updated&quot; date on this page when the policy changes.
          Continued use after that date means the new policy applies.
        </p>
      </LegalSection>

      <LegalSection id="contact" title="Contact">
        <p>
          Questions go to <LegalLink href="mailto:hello@alerty.in">hello@alerty.in</LegalLink>. See
          also the <LegalLink href="/terms">Terms of service</LegalLink>.
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
