import '@fontsource-variable/bricolage-grotesque';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/600.css';
import './globals.css';

export const metadata = {
  title: {
    default: 'PayProof | Check UPI payment screenshots',
    template: '%s | PayProof',
  },
  description:
    'PayProof reads a UPI payment screenshot with Gemini vision, runs 9 fraud checks and matches it with your bank SMS before you hand over goods.',
};

export const viewport = {
  themeColor: '#fcfcfa',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
