import OfflineClient from './OfflineClient';

export const metadata = {
  title: 'Sem conexão',
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return <OfflineClient />;
}
