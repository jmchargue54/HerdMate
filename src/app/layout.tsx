import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  title: { default: 'HerdMate', template: '%s · HerdMate' },
  description:
    'Thoughtful livestock records. Confident showing. Manage your herd and prepare for your next season.',
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
