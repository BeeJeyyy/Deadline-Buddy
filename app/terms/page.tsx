import type { Metadata } from "next";
import Link from "next/link";

import { LegalLayout, LegalSection } from "@/components/legal/legal-layout";
import { CONTACT_EMAIL, GOVERNING_LAW, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `Terms of Service | ${SITE_NAME}`,
  description: `The rules for using ${SITE_NAME}.`,
};

export default function TermsPage() {
  return (
    <LegalLayout
      title="Terms of Service"
      intro={`These are the rules for using ${SITE_NAME}. By signing in, you agree to them. Please read them, and our Privacy Policy, before you start.`}
    >
      <LegalSection title="1. Using the service">
        <p>
          By signing in, you agree to these Terms and to our{" "}
          <Link href="/privacy">Privacy Policy</Link>. If you do not agree, please do not use {SITE_NAME}.
        </p>
      </LegalSection>

      <LegalSection title="2. Your account">
        <ul>
          <li>You sign in with your Google account. You are responsible for what happens under your account.</li>
          <li>Keep your Google account secure, and tell us if you think someone else has used it.</li>
          <li>Use your real name or the name your groupmates know you by.</li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Groups and roles">
        <ul>
          <li>
            The person who creates a group is its <strong>leader</strong>. A leader can invite and remove members, assign and
            edit tasks, review &ldquo;Tapos na&rdquo; requests, and delete the group.
          </li>
          <li>
            <strong>Members</strong> can see the group&rsquo;s tasks, update the tasks assigned to them, and send &ldquo;Tapos
            na&rdquo; requests to the leader.
          </li>
          <li>
            Leaders and members should only use what they see in a group for that group&rsquo;s project, and should not share
            other people&rsquo;s information outside it.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="4. Your content">
        <p>
          You own what you add to {SITE_NAME}, such as tasks, notes, links and comments. You give us permission to store it,
          process it and show it to the people in your groups, as needed to run the service. Only add content you are allowed
          to share.
        </p>
      </LegalSection>

      <LegalSection title="5. Acceptable use">
        <p>Please do not:</p>
        <ul>
          <li>break the law, or harass, threaten or impersonate anyone;</li>
          <li>post or link to harmful content, such as malware or scams;</li>
          <li>try to see other people&rsquo;s information, or to get around the app&rsquo;s limits or security;</li>
          <li>use bots or scripts to create large numbers of groups, tasks or requests, or to overload the service;</li>
          <li>resell or copy the service.</li>
        </ul>
        <p>We set limits on groups, tasks and requests to keep the service fair for everyone.</p>
      </LegalSection>

      <LegalSection title="6. Links from other people">
        <p>
          Members can add links to their work. Those links go to websites we do not control, so open them with care. We are
          not responsible for what is on them.
        </p>
      </LegalSection>

      <LegalSection title="7. Availability and changes">
        <p>
          {SITE_NAME} is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. We may change, pause or stop features. We
          work to keep your data safe, but please keep your own copy of anything important, for example by downloading the PDF
          report. {SITE_NAME} is a planning tool and does not replace your school&rsquo;s official submission system.
        </p>
      </LegalSection>

      <LegalSection title="8. Ending your use">
        <p>
          You can stop using {SITE_NAME} at any time by leaving your groups or deleting the groups you created. We may suspend
          or remove accounts that break these Terms or abuse the service.
        </p>
      </LegalSection>

      <LegalSection title="9. Limits on our responsibility">
        <p>
          To the extent the law allows, {SITE_NAME} and its creator are not liable for indirect or consequential losses, such
          as missed deadlines or lower grades, that come from using the service. Nothing in these Terms limits any right you
          have under the law.
        </p>
      </LegalSection>

      <LegalSection title="10. Governing law">
        <p>These Terms are governed by the laws of {GOVERNING_LAW}.</p>
      </LegalSection>

      <LegalSection title="11. Changes to these Terms">
        <p>
          We may update these Terms. The date at the top shows the latest version. If you keep using {SITE_NAME} after a
          change, you accept the new Terms.
        </p>
      </LegalSection>

      <LegalSection title="12. Contact">
        <p>
          Questions about these Terms? Write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </LegalSection>
    </LegalLayout>
  );
}