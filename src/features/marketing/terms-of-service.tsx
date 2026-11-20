import { LegalDocument, LegalLink, LegalSection } from "@/features/marketing/legal-document";

export function TermsOfService() {
  return (
    <LegalDocument title="Terms of service" current="/terms" updated="21 November 2026">
      <LegalSection id="agreement" title="Agreement">
        <p>
          Using Alerty (the website at alerty.in, the dashboard, the ping URLs, and the alerts)
          means you agree to these terms and to the{" "}
          <LegalLink href="/privacy">Privacy policy</LegalLink>.
        </p>
      </LegalSection>

      <LegalSection id="the-service" title="The service">
        <p>
          Alerty watches for a ping from a job you run. If the ping is late, it sends an alert to
          destinations you chose. You are responsible for the jobs, the schedules, and the
          destinations.
        </p>
      </LegalSection>

      <LegalSection id="accounts" title="Accounts">
        <p>
          You need an account. Give an accurate name and email. You are responsible for activity
          under your account and for keeping your password or Google account secure. One person may
          belong to a workspace. The owner controls workspace settings.
        </p>
      </LegalSection>

      <LegalSection id="acceptable-use" title="Acceptable use">
        <p>
          Do not use Alerty to break the law, to probe or disrupt someone else&apos;s systems, to
          send malware, or to store ping bodies or channel configs that you have no right to send.
          Do not overload the service or share ping tokens publicly. We may suspend an account that
          does this.
        </p>
      </LegalSection>

      <LegalSection id="your-content" title="Your content">
        <p>
          You keep ownership of monitor names, ping payloads, and channel configuration. You give
          Alerty permission to store that content and to transmit it to the destinations you
          configured, only to provide the service.
        </p>
      </LegalSection>

      <LegalSection id="alerts-can-be-missed" title="Alerts can be missed">
        <p>
          Delivery depends on your job reaching Alerty and on email, Slack, Telegram, or your
          webhook accepting the message. Alerty is a signal that a ping was late. It is not a
          guarantee that you will see every failure, and it is not a substitute for your own
          backups or on-call process.
        </p>
      </LegalSection>

      <LegalSection id="plans" title="Plans and payment">
        <p>
          A workspace is on Free, Pro, or Agency. The owner changes the plan from Settings. Checkout
          and the billing portal are handled by the payment provider. Alerty stores the plan and the
          subscription status. It does not store card numbers. A member cannot change the plan.
        </p>
      </LegalSection>

      <LegalSection id="stopping" title="Stopping">
        <p>
          You may stop using Alerty at any time and may email{" "}
          <LegalLink href="mailto:hello@alerty.in">hello@alerty.in</LegalLink> to delete the
          account. We may suspend or end access if you break these terms or if we have to shut the
          service down. We will email the account address when ending the service for everyone,
          unless the shutdown is immediate because of abuse or a security incident.
        </p>
      </LegalSection>

      <LegalSection id="disclaimer" title="Disclaimer and limit">
        <p>
          The service is provided as available. To the extent the law allows, Alerty is not
          liable for lost jobs, missed alerts, lost profits, or indirect damages, and total
          liability related to the service is limited to zero while the service is free. Nothing in
          these terms limits liability that the law does not allow to be limited.
        </p>
      </LegalSection>

      <LegalSection id="law" title="Law">
        <p>These terms are governed by the laws of India. Courts in India have jurisdiction.</p>
      </LegalSection>

      <LegalSection id="contact" title="Contact">
        <p>
          Questions go to <LegalLink href="mailto:hello@alerty.in">hello@alerty.in</LegalLink>. See
          also the <LegalLink href="/privacy">Privacy policy</LegalLink>.
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
