import React from 'react';
import { Link } from 'react-router-dom';

export default function PrivacyPage() {
  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '40px 24px', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>
      <div style={{ marginBottom: 32 }}>
        <Link to="/" style={{ color: 'var(--primary)', fontWeight: 600, fontSize: 14 }}>← Back to ConnectPro</Link>
      </div>
      <h1 style={{ fontWeight: 800, fontSize: 32, marginBottom: 8 }}>Privacy Policy</h1>
      <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 40 }}>Last updated: {new Date().toLocaleDateString()}</p>
      {[
        { title: '1. Information We Collect', content: 'We collect information you provide directly to us, such as your name, email address, profile photo, work experience, education, and skills. We also collect information about your use of the platform, including posts, messages, connections, and interactions.' },
        { title: '2. How We Use Your Information', content: 'We use your information to provide and improve our services, personalize your experience, send you notifications about activity on your account, facilitate connections between users, and ensure the security of our platform.' },
        { title: '3. Information Sharing', content: 'We do not sell your personal information to third parties. Your profile information is visible to other ConnectPro users according to your privacy settings. We may share information with service providers who help us operate the platform, such as Firebase and Cloudinary.' },
        { title: '4. Data Storage & Security', content: 'Your data is stored securely using Google Firebase infrastructure. We implement industry-standard security measures including encryption, access controls, and regular security audits. However, no method of transmission over the internet is 100% secure.' },
        { title: '5. Cookies & Tracking', content: 'We use essential cookies to keep you logged in and remember your preferences. We do not use advertising cookies or sell your data to advertisers. You can control cookie settings through your browser.' },
        { title: '6. Your Rights (GDPR)', content: 'If you are in the European Union, you have the right to: access your personal data, correct inaccurate data, request deletion of your data, object to processing of your data, and data portability. You can exercise these rights through the Settings > My Data section of the platform.' },
        { title: '7. Data Retention', content: 'We retain your data for as long as your account is active. When you delete your account, we will delete your personal information within 30 days, except where we are required to retain it for legal purposes.' },
        { title: '8. Children\'s Privacy', content: 'ConnectPro is not intended for users under the age of 18. We do not knowingly collect personal information from children under 18. If we become aware that we have collected such information, we will take steps to delete it.' },
        { title: '9. Changes to This Policy', content: 'We may update this Privacy Policy from time to time. We will notify you of significant changes by posting a notice on the platform. Your continued use of the platform after changes constitutes acceptance of the updated policy.' },
        { title: '10. Contact Us', content: 'If you have questions about this Privacy Policy or want to exercise your rights, please contact us through the platform.' },
      ].map(section => (
        <div key={section.title} style={{ marginBottom: 32 }}>
          <h2 style={{ fontWeight: 700, fontSize: 20, marginBottom: 12, color: 'var(--text-primary)' }}>{section.title}</h2>
          <p style={{ fontSize: 15, lineHeight: 1.8, color: 'var(--text-secondary)' }}>{section.content}</p>
        </div>
      ))}
    </div>
  );
}