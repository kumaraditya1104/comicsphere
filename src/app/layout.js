import { Playfair_Display, Montserrat } from 'next/font/google';
import './globals.css';

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
});

const montserrat = Montserrat({
  subsets: ['latin'],
  variable: '--font-montserrat',
  display: 'swap',
});

export const metadata = {
  title: 'ComicSphere | The Digital Comic Metaverse',
  description: 'Experience next-gen digital comics with interactive 3D elements.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${playfair.variable} ${montserrat.variable} font-sans bg-[#f1f1f1] text-[#111111] antialiased`}>
        {children}
      </body>
    </html>
  );
}
