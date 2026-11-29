import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return { name: 'Kurio', short_name: 'Kurio', description: 'Jogue. Descubra. Aprenda.', start_url: '/', display: 'standalone', background_color: '#11151D', theme_color: '#11151D', icons: [{ src: '/kurio/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/kurio/icon-512.png', sizes: '512x512', type: 'image/png' }] };
}
