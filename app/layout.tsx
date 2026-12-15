import './style.css';
import {ToastProvider} from '../components/ui/toast';
import {Fraunces, DM_Sans} from 'next/font/google';

const display = Fraunces({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
  axes: ['opsz']
});

const text = DM_Sans({
  subsets: ['latin'],
  variable: '--font-text',
  display: 'swap'
});

export const metadata = {
  title: 'Maharani Karaoke',
  description: 'Reservasi room karaoke privat — suara jernih, suasana lounge, bayar QRIS.'
};

export default function Layout({children}: {children: React.ReactNode}) {
  return (
    <html lang="id" className={`${display.variable} ${text.variable}`}>
      <body>
        <a className="skip-link" href="#main-content">Lewati ke konten utama</a>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
