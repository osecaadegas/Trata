import React, { lazy, Suspense, useState, useEffect } from 'react';
const CrmApp = lazy(() => import('./crm/CrmApp'));
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import SellerValueSection from './components/SellerValueSection';
import PropertyListings from './components/PropertyListings';
import CallToAction from './components/CallToAction';
import Footer from './components/Footer';
import UserManagement from './components/UserManagement';
import PropertyManagement from './components/PropertyManagement';
import ContactPage from './components/ContactPage';
import ServicesPage from './components/ServicesPage';
import PropertiesPage from './components/PropertiesPage';
import PropertyDetailPage from './components/PropertyDetailPage';
import MessagesInbox from './components/MessagesInbox';
import UserDashboard from './components/UserDashboard';
import UnsubscribePage from './components/UnsubscribePage';
import CookieBanner from './components/CookieBanner';
import PrivacyPolicyPage from './components/PrivacyPolicyPage';
import TermsPage from './components/TermsPage';
import AboutPage from './components/AboutPage';
import CookiesPage from './components/CookiesPage';
import SecurityPage from './components/SecurityPage';
import CareersPage from './components/CareersPage';
import JobManagement from './components/JobManagement';
import StorageCleanup from './components/StorageCleanup';
import BlogPage from './components/BlogPage';
import BlogArticlePage from './components/BlogArticlePage';
import WhatsAppButton from './components/WhatsAppButton';
import LocationPage, { LOCATION_SLUGS } from './components/LocationPage';
import { updateSeoMeta, PAGE_SEO } from './lib/seo';

const PROPERTY_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [propertyId, setPropertyId] = useState(null);

  // Initialize dark mode from localStorage before first paint
  useEffect(() => {
    const theme = localStorage.getItem('theme');
    if (theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    }
  }, []);

  useEffect(() => {
    // Backwards compatibility: redirect old hash URLs to path URLs
    if (window.location.hash && window.location.hash !== '#') {
      const isAuthCallback = /[#&](access_token|refresh_token|error|error_code|type)=/.test(window.location.hash);
      if (!isAuthCallback) {
        const hashPath = window.location.hash.slice(1).split('?')[0];
        const hashParams = window.location.hash.includes('?') ? '?' + window.location.hash.split('?')[1] : '';
        const newPath = (hashPath === 'home' ? '/' : `/${hashPath}`) + hashParams;
        history.replaceState(null, '', newPath);
      }
    }

    // Path-based routing
    const handleNavigation = () => {
      const pathname = window.location.pathname;
      const path = pathname === '/' ? '' : pathname.replace(/^\//, '');

      if (path.startsWith('imovel/')) {
        const id = path.split('/')[1];
        setPropertyId(id);
        setCurrentPage('imovel-detail');
      } else if (path.startsWith('guias/')) {
        const slug = path.replace('guias/', '');
        setPropertyId(slug);
        setCurrentPage('guias-article');
      } else if (path.startsWith('imoveis/')) {
        const locSlug = path.replace('imoveis/', '');
        if (PROPERTY_ID_PATTERN.test(locSlug)) {
          history.replaceState(null, '', `/imovel/${locSlug}${window.location.search}`);
          setPropertyId(locSlug);
          setCurrentPage('imovel-detail');
        } else {
          setPropertyId(locSlug);
          setCurrentPage('imoveis-location');
        }
      } else if (path) {
        setPropertyId(null);
        setCurrentPage(path);
      } else {
        setPropertyId(null);
        setCurrentPage('home');
      }
    };

    // Intercept internal link clicks for SPA navigation
    const handleClick = (e) => {
      if (e.defaultPrevented) return;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target.closest('a');
      if (!link) return;
      const href = link.getAttribute('href');
      if (!href) return;
      if (/^\/(?:pedregais|pica-ponto)(?:\/|[?#]|$)/.test(href)) return;
      if (href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:') || href === '#' || href.startsWith('/api/')) return;
      if (link.target === '_blank' || link.hasAttribute('download')) return;
      if (href.startsWith('/')) {
        e.preventDefault();
        if (href !== window.location.pathname + window.location.search) {
          history.pushState(null, '', href);
        }
        window.dispatchEvent(new PopStateEvent('popstate'));
      }
    };

    window.addEventListener('popstate', handleNavigation);
    document.addEventListener('click', handleClick);
    handleNavigation();

    return () => {
      window.removeEventListener('popstate', handleNavigation);
      document.removeEventListener('click', handleClick);
    };
  }, []);

  // Scroll to top on page change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentPage, propertyId]);

  // Update SEO meta tags on page change
  useEffect(() => {
    const seoKey = currentPage === 'guias-article' ? null : currentPage;
    if (seoKey && PAGE_SEO[seoKey]) {
      updateSeoMeta(PAGE_SEO[seoKey]);
    }
  }, [currentPage]);

  const renderPage = () => {
    if (currentPage === 'crm' || currentPage.startsWith('crm/')) return <Suspense fallback={<div className="p-10 text-center">A carregar CRM…</div>}><CrmApp /></Suspense>;
    switch (currentPage) {
      case 'user-management':
        return <UserManagement />;
      case 'property-management':
        return <PropertyManagement />;
      case 'messages':
      case 'conversations':
        return <MessagesInbox />;
      case 'dashboard':
        return <UserDashboard />;
      case 'contactos':
        return (
          <>
            <ContactPage />
            <Footer />
          </>
        );
      case 'servicos':
        return (
          <>
            <ServicesPage />
            <Footer />
          </>
        );
      case 'imoveis':
        return (
          <>
            <PropertiesPage />
            <Footer />
          </>
        );
      case 'imovel-detail':
        return (
          <>
            <PropertyDetailPage propertyId={propertyId} />
            <Footer />
          </>
        );
      case 'unsubscribe':
        return <UnsubscribePage />;
      case 'privacidade':
        return (
          <>
            <PrivacyPolicyPage />
            <Footer />
          </>
        );
      case 'termos':
        return (
          <>
            <TermsPage />
            <Footer />
          </>
        );
      case 'sobre':
        return (
          <>
            <AboutPage />
            <Footer />
          </>
        );
      case 'cookies':
        return (
          <>
            <CookiesPage />
            <Footer />
          </>
        );
      case 'seguranca':
        return (
          <>
            <SecurityPage />
            <Footer />
          </>
        );
      case 'carreiras':
        return (
          <>
            <CareersPage />
            <Footer />
          </>
        );
      case 'guias':
        return (
          <>
            <BlogPage />
            <Footer />
          </>
        );
      case 'guias-article':
        return (
          <>
            <BlogArticlePage slug={propertyId} />
            <Footer />
          </>
        );
      case 'imoveis-location':
        return (
          <>
            <LocationPage locationSlug={propertyId} />
            <Footer />
          </>
        );
      case 'job-management':
        return <JobManagement />;
      case 'storage-cleanup':
        return <StorageCleanup />;
      default:
        return (
          <>
            <Hero />
            {/* <SellerValueSection /> */}
            <PropertyListings />
            <CallToAction />
            <Footer />
          </>
        );
    }
  };

  return (
    <AuthProvider>
      <div className="text-slate-800">
        {!(currentPage === 'crm' || currentPage.startsWith('crm/')) && <Navbar />}
        {renderPage()}
        {!(currentPage === 'crm' || currentPage.startsWith('crm/')) && <WhatsAppButton />}
        <CookieBanner />
      </div>
    </AuthProvider>
  );
}

export default App;
