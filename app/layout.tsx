import './globals.css';

import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { Metadata } from 'next';
import localFont from 'next/font/local';
import Script from 'next/script';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { ToastContainer } from 'react-toastify';

import { GET as userGET } from '@/app/api/user/route';
import { routeGet } from '@/app/lib/routeGet';
import { makeQueryClient } from '@/src/app/providers/get-query-client';
import QueryProvider from '@/src/app/providers/query-provider';
import { ThemeProvider } from '@/src/app/providers/theme-provider';
import { userQueryOptions } from '@/src/entities/user';
import { localBusinessJsonLd } from '@/src/shared/seo/localBusinessJsonLd';
import { websiteJsonLd } from '@/src/shared/seo/websiteJsonLd';
import { Footer } from '@/src/widgets/footer';
import { Header } from '@/src/widgets/header';

const gaId = process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID;

const pretendard = localFont({
  src: [
    { path: '../public/fonts/Pretendard-Regular.subset.woff2', weight: '400', style: 'normal' },
    { path: '../public/fonts/Pretendard-Medium.subset.woff2', weight: '600', style: 'normal' },
    { path: '../public/fonts/Pretendard-Bold.subset.woff2', weight: '700', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-pretendard',
});

// layout이 요청 쿠키로 user를 prefetch하므로 모든 route가 요청마다 렌더돼야 한다. 정적 prerender되면 비로그인 user가
// HTML에 박제된다. force-dynamic은 unstable_cache(가격)에 영향이 없다(fetchCache를 바꾸지 않음).
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  metadataBase: new URL('https://nicegoldhand.com'),
  applicationName: '고운황금손 수원·용인점',
  title: {
    default: '고운황금손 수원·용인점 | 광교·용인·수원 산후도우미',
    template: '%s | 고운황금손 수원·용인점',
  },
  description: '보건복지부 인증 광교·용인·수원 전지역 정부바우처 산모신생아 돌봄 서비스 고운황금손.',
  keywords: [
    '수원산후도우미',
    '광교산후도우미',
    '용인산후도우미',
    '산후도우미',
    '산모신생아케어',
    '정부바우처',
    '보건복지부인증',
  ],
  icons: { icon: '/favicon-96x96.png' },
  alternates: {
    canonical: 'https://nicegoldhand.com',
  },
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    url: 'https://nicegoldhand.com',
    siteName: '고운황금손 수원·용인점',
    title: '고운황금손 수원·용인점 | 광교·용인·수원 산후도우미',
    description: '보건복지부 인증 광교·용인·수원 전지역 정부바우처 산모신생아 돌봄 서비스 고운황금손.',
    images: [{ url: '/logo_green.png', width: 128, height: 36, alt: '고운황금손 로고' }],
  },
  twitter: {
    card: 'summary',
    title: '고운황금손 수원·용인점',
    description: '보건복지부 인증 광교·용인·수원 전지역 정부바우처 산모신생아 돌봄 서비스 고운황금손.',
  },
  verification: {
    other: {
      'naver-site-verification': '0c571a1af17055e0ff6ba71e658f7fe8672ddb22',
    },
  },
};

export default async function Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // user는 await하지 않는다. pending으로 dehydrate돼 Header·page의 useUserSuspenseQuery가 스트리밍으로 받는다.
  // (await하면 로그인 사용자의 TTFB가 모든 페이지에서 +300ms 이상 늘어남, #111 측정)
  // page에서 ['user']를 다시 dehydrate하지 않는다: 안쪽 HydrationBoundary는 이미 있는 쿼리의 hydrate를 effect로 미룬다.
  const queryClient = makeQueryClient();
  void queryClient.prefetchQuery(userQueryOptions(routeGet(userGET)));

  return (
    <html className={`${pretendard.variable} font-pretendard`} lang="ko" suppressHydrationWarning>
      <body className="relative">
        <script dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }} type="application/ld+json" />
        <script dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }} type="application/ld+json" />
        <ThemeProvider attribute="class" defaultTheme="system" disableTransitionOnChange enableSystem>
          <NuqsAdapter>
            <QueryProvider>
              <HydrationBoundary state={dehydrate(queryClient)}>
                <Header />
                <main>{children}</main>
              </HydrationBoundary>
            </QueryProvider>
          </NuqsAdapter>
          <Footer />
          <ToastContainer />
        </ThemeProvider>
        {/* 페이지 조회는 GA4 향상된 측정으로 수집한다. 라우트별 수동 조회 이벤트는 보내지 않는다. */}
        {gaId && (
          <>
            <Script id="gtag-init" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`}
            </Script>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
          </>
        )}
        <Script src="https://developers.kakao.com/sdk/js/kakao.js" strategy="lazyOnload" />
        <Script src="https://static.nid.naver.com/js/naveridlogin_js_sdk_2.0.2.js" strategy="lazyOnload" />
        <Script
          src={`https://www.google.com/recaptcha/api.js?render=${process.env.RECAPTCHA_SITE_KEY}`}
          strategy="lazyOnload"
        />
      </body>
    </html>
  );
}
