import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'TripSplit',
    short_name: 'TripSplit',
    description: 'Split expenses easily on group trips',
    start_url: '/trips',
    display: 'standalone',
    background_color: '#0B2725',
    theme_color: '#0B2725',
    categories: ['travel', 'finance'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
