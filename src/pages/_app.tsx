import '../styles/globals.css';
import type { AppProps } from 'next/app';
import { Nunito } from 'next/font/google';
import { APP_VERSION } from '../version';
import { AuthProvider } from '../context/AuthProvider';

if (typeof window !== 'undefined') {
  // eslint-disable-next-line no-console
  console.info(`RightChoice v${APP_VERSION}`);
}

// Fonte arredondada e moderna (Constituição I) — carregada sem custo de layout shift.
const nunito = Nunito({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800', '900'],
  variable: '--font-nunito',
  display: 'swap',
});

export default function App({ Component, pageProps }: AppProps) {
  return (
    <div className={`${nunito.variable} font-sans`}>
      <AuthProvider>
        <Component {...pageProps} />
      </AuthProvider>
    </div>
  );
}
