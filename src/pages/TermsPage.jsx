import React from 'react';
import { Link } from 'react-router-dom';

export default function TermsPage() {
  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '40px 24px', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>
      <div style={{ marginBottom: 32 }}>
        <Link to="/" style={{ color: 'var(--primary)', fontWeight: 600, fontSize: 14 }}>← Back to ConnectPro</Link>
      </div>
      <h1 style={{ fontWeight: 800, fontSize: 32, marginBottom: 8 }}>Terms of Service</h1>
      <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 40 }}>Last updated: {new Date().toLocaleDateString()}</p>
      {[
        { title: '1. Acceptance of Terms', content: 'By accessing or using ConnectPro, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our platform. We reserve the right to update these terms at any time, and continued use of the platform constitutes acceptance of the updated terms.' },
        { title: '2. Eligibility', content: 'You must be at least 18 years old to use ConnectPro. By using the platform, you represent and warrant that you are at least 18 years of age and have the legal capacity to enter into these terms.' },
        { title: '3. Account Responsibilities', content: 'You are responsible for maintaining the confidentiality of your account credentials. You agree not to share your password with anyone. You are responsible for all activities that occur under your account. You must notify us immediately of any unauthorized use of your account.' },
        { title: '4. Prohibited Conduct', content: 'You agree not to: post false, misleading, or fraudulent content; harass, bully, or intimidate other users; post hate speech, discriminatory content, or content that incites violence; spam other users with unsolicited messages; impersonate other individuals or organizations; use the platform for any illegal activities; attempt to hack, disrupt, or compromise the platform.' },
        { title: '5. Content Ownership', content: 'You retain ownership of content you post on ConnectPro. By posting content, you grant ConnectPro a non-exclusive, worldwide, royalty-free license to use, display, and distribute your content on the platform. You are solely responsible for the content you post.' },
        { title: '6. Privacy', content: 'Your use of ConnectPro is subject to our Privacy Policy, which is incorporated into these Terms of Service. Please review our Privacy Policy to understand our practices regarding your personal information.' },
        { title: '7. Account Termination', content: 'We reserve the right to suspend or terminate your account at any time for violation of these terms, without prior notice. You may also delete your account at any time through the Settings page. Upon termination, your right to use the platform ceases immediately.' },
        { title: '8. Disclaimers', content: 'ConnectPro is provided "as is" without any warranties. We do not guarantee the accuracy, completeness, or reliability of any content on the platform. We are not responsible for any damages arising from your use of the platform.' },
        { title: '9. Limitation of Liability', content: 'To the maximum extent permitted by law, ConnectPro shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the platform.' },
        { title: '10. Contact Us', content: 'If you have any questions about these Terms of Service, please contact us through the platform.' },
      ].map(section => (
        <div key={section.title} style={{ marginBottom: 32 }}>
          <h2 style={{ fontWeight: 700, fontSize: 20, marginBottom: 12, color: 'var(--text-primary)' }}>{section.title}</h2>
          <p style={{ fontSize: 15, lineHeight: 1.8, color: 'var(--text-secondary)' }}>{section.content}</p>
        </div>
      ))}
    </div>
  );
}