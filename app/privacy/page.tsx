import type { Metadata } from "next";

import { LegalLayout, LegalSection } from "@/components/legal/legal-layout";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `Privacy Policy | ${SITE_NAME}`,
  description: `What information ${SITE_NAME} collects, how it is used, who can see it, and the choices you have.`,
};

export default function PrivacyPage() {
  return (
    <LegalLayout
      title="Privacy Policy"
      intro={`This policy explains what information ${SITE_NAME} collects, how we use it, who can see it, and the choices you have. We keep it short and in plain language.`}
    >
      <LegalSection title="1. Information we collect">
        <ul>
          <li>
            <strong>Your Google account details.</strong> When you sign in with Google, we receive your name, email address
            and profile photo. We never see your Google password.
          </li>
          <li>
            <strong>What you add to the app.</strong> The groups you create or join; tasks, with their titles, due dates,
            priorities, who they are assigned to and their status; the notes and links you send with a &ldquo;Tapos na&rdquo;
            request; the comments a group leader writes when reviewing it; and your settings, such as your display name,
            theme and calendar preferences.
          </li>
          <li>
            <strong>Feedback you send us.</strong> If you use the feedback form, we receive your message, the type you chose,
            and the page you were on if you choose to include it.
          </li>
          <li>
            <strong>Technical information.</strong> Our hosting and database providers process standard technical data, such
            as your IP address and browser type, when you use the site. We use a cookie to keep you signed in, and your
            browser&rsquo;s local storage to remember your theme (light or dark).
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="2. How we use your information">
        <ul>
          <li>To run {SITE_NAME}: sign you in, show your groups and tasks, show your name and photo to the people in your groups, and create progress reports.</li>
          <li>To keep the service secure and fair, for example by limiting how many groups and tasks one account can create.</li>
          <li>To read your feedback and improve the app.</li>
        </ul>
        <p>
          We do not sell your information, and we do not show advertising.
        </p>
      </LegalSection>

      <LegalSection title="3. Who can see what">
        <ul>
          <li>
            <strong>People in your group</strong> can see your name, your profile photo, and the tasks in that group.
          </li>
          <li>
            <strong>Anyone with a group&rsquo;s invite link</strong> can preview that group before signing in. The preview
            shows the group name, the members&rsquo; names, and the task titles, statuses and due dates. Share the link only
            with people you want to see this. The group leader can reset the link at any time, which stops the old one from
            working.
          </li>
          <li>
            <strong>&ldquo;Tapos na&rdquo; requests</strong> (the note, the link and the leader&rsquo;s comment) can be seen
            only by the person who sent the request and the group leader.
          </li>
          <li>
            <strong>Progress reports</strong> (PDF) contain the names and task details of the group. They are created for the
            person who downloads them.
          </li>
        </ul>
        <p>We do not make your information public in any other way.</p>
      </LegalSection>

      <LegalSection title="4. Services we use">
        <p>
          We rely on a few providers to run the app: <strong>Google</strong> for sign-in, <strong>Supabase</strong> for our
          database and authentication, and our <strong>hosting provider</strong> to serve the website. They process
          information only to provide their services to us, under their own terms and privacy policies.
        </p>
      </LegalSection>

      <LegalSection title="5. How long we keep it">
        <p>We keep your information while your account and your groups exist.</p>
        <ul>
          <li>Deleting a group deletes the tasks inside it.</li>
          <li>Leaving a group removes you from it, and your tasks there become unassigned.</li>
          <li>
            In Settings, <strong>Delete my groups and tasks</strong> deletes the groups you created and removes you from the
            groups you joined.
          </li>
          <li>
            To delete your account or any other information we hold about you, write to{" "}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. We will act on it within 30 days. Backups kept by our
            providers may hold copies for a short time afterward.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="6. Your choices and rights">
        <p>You can edit your display name and preferences in Settings, and you can ask us for a copy of your information, to correct it, or to delete it.</p>
        <p>
          If you are in the Philippines, the Data Privacy Act of 2012 (Republic Act No. 10173) gives you rights to be
          informed, to access and correct your personal data, to object to its processing, to ask for it to be erased or
          blocked, and to data portability. You may also file a complaint with the National Privacy Commission (
          <a href="https://www.privacy.gov.ph" target="_blank" rel="noopener noreferrer">
            privacy.gov.ph
          </a>
          ). To use any of these rights, write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </LegalSection>

      <LegalSection title="7. Security">
        <p>
          The site uses HTTPS, and the database is set up so people can only see what they are meant to see: their own
          information and the groups they belong to. No system is completely secure, so please keep your Google account
          protected and do not put sensitive personal details in tasks or notes.
        </p>
      </LegalSection>

      <LegalSection title="8. Students and age">
        <p>
          {SITE_NAME} is made for students. If you are under 18, please use it with the knowledge of a parent or guardian.
        </p>
      </LegalSection>

      <LegalSection title="9. Changes to this policy">
        <p>
          We may update this policy as the app changes. The date at the top shows the latest version, and we will tell you
          in the app about changes that matter.
        </p>
      </LegalSection>

      <LegalSection title="10. Contact">
        <p>
          Questions or requests about your information? Write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </LegalSection>
    </LegalLayout>
  );
}