import type * as ReactQuery from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/font/local', () => ({ default: () => ({ variable: '--font-pretendard' }) }));
vi.mock('next/script', () => ({
  default: ({ children, id, src, strategy }: { children?: string; id?: string; src?: string; strategy?: string }) => (
    <script data-id={id} data-src={src} data-strategy={strategy}>
      {children}
    </script>
  ),
}));
vi.mock('nuqs/adapters/next/app', () => ({ NuqsAdapter: ({ children }: React.PropsWithChildren) => children }));
vi.mock('react-toastify', () => ({ ToastContainer: () => <div data-testid="toast" /> }));
// layout이 HydrationBoundary로 user를 내려보내므로 실제 QueryClientProvider가 필요하다.
vi.mock('@/src/app/providers/query-provider', async () => {
  const { QueryClient, QueryClientProvider } = await vi.importActual<typeof ReactQuery>('@tanstack/react-query');
  return {
    default: ({ children }: React.PropsWithChildren) => (
      <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
    ),
  };
});
vi.mock('@/app/api/user/route', () => ({
  GET: vi.fn(async () => Response.json({ isLinked: false, message: '성공', response: 'ng', userData: null })),
}));
vi.mock('@/src/app/providers/theme-provider', () => ({
  ThemeProvider: ({ children }: React.PropsWithChildren) => children,
}));
vi.mock('@/src/widgets/header', () => ({ Header: () => <header>HEADER_SENTINEL</header> }));
vi.mock('@/src/widgets/footer/ui/footer', () => ({ Footer: () => <footer>FOOTER_SENTINEL</footer> }));
vi.hoisted(() => {
  process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID = 'G-TEST123';
});
import RootLayout from '@/app/layout';

describe('root layout SEO rendering boundary', () => {
  it('server-renders public chrome and page content', async () => {
    const element = await RootLayout({ children: <h1>PAGE_SENTINEL</h1> });
    const html = renderToStaticMarkup(element);

    expect(html).toContain('HEADER_SENTINEL');
    expect(html).toContain('PAGE_SENTINEL');
    expect(html).toContain('FOOTER_SENTINEL');
  });

  it('공통 레이아웃에서 Google 태그를 초기화하고 로드한다', async () => {
    const element = await RootLayout({ children: <h1>PAGE_SENTINEL</h1> });
    const html = renderToStaticMarkup(element);

    expect(html).toContain('https://www.googletagmanager.com/gtag/js?id=G-TEST123');
    expect(html).toContain('window.dataLayer=window.dataLayer||[]');
    expect(html).toContain('gtag(&#x27;config&#x27;,&#x27;G-TEST123&#x27;)');
  });

  it('server-renders a branded WebSite entity linked to the business', async () => {
    const element = await RootLayout({ children: <h1>PAGE_SENTINEL</h1> });
    const html = renderToStaticMarkup(element);
    const jsonLdEntities = Array.from(html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g), match =>
      JSON.parse(match[1]),
    );

    expect(jsonLdEntities).toContainEqual(
      expect.objectContaining({
        '@type': 'WebSite',
        '@id': 'https://nicegoldhand.com/#website',
        name: '고운황금손 수원·용인점',
        alternateName: ['고운황금손 수원용인점', '고운황금손 수원·용인 산후도우미', 'nicegoldhand.com'],
        url: 'https://nicegoldhand.com/',
        publisher: { '@id': 'https://nicegoldhand.com/#organization' },
      }),
    );
    expect(jsonLdEntities).toContainEqual(
      expect.objectContaining({
        '@type': 'LocalBusiness',
        '@id': 'https://nicegoldhand.com/#organization',
        name: '고운황금손 수원·용인점',
        parentOrganization: {
          '@type': 'Organization',
          name: '고운황금손 본점',
          url: 'https://goldbaby.itpage.kr/',
        },
      }),
    );
  });
});
