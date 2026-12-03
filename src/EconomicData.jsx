import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

const SUPPORTED_LANGUAGES = new Set([
  'ru',
  'en',
  'zh',
  'es',
  'pt',
  'ja',
  'de',
  'tr',
  'ar',
  'fr',
  'it',
]);

const SUPPORTED_FRAMEWORKS = new Set([
  'html',
  'svelte',
  'react',
  'vue',
  'angular',
]);

function resolveLanguage(preferredLang) {
  if (preferredLang && SUPPORTED_LANGUAGES.has(preferredLang)) {
    return preferredLang;
  }
  const docLang = (document.documentElement.lang || 'en')
    .replace(/\s+/g, '')
    .slice(0, 2)
    .toLowerCase();
  return SUPPORTED_LANGUAGES.has(docLang) ? docLang : 'en';
}

function normalizeCssDimension(value, fallback = '100%') {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }
  const str = String(value).trim();
  if (
    str.endsWith('%') ||
    str.endsWith('px') ||
    str.endsWith('rem') ||
    str.endsWith('vh')
  ) {
    return str;
  }
  return `${str}px`;
}

function buildWidgetUrl(options) {
  const baseUrl = `https://www.tradays.com/${options.lang}/economic-calendar/widget`;
  const params = new URLSearchParams();

  if (options.type === 'calendar') {
    if (options.mode !== undefined && !Number.isNaN(options.mode)) {
      params.set('mode', String(options.mode));
    }
  } else {
    if (options.mode !== undefined && !Number.isNaN(options.mode)) {
      params.set('displayMode', String(options.mode));
    }
    if (options.showTitle) {
      params.set('showTitle', String(options.showTitle));
    }
  }

  if (options.dateFormat !== undefined) {
    params.set('dateFormat', String(options.dateFormat));
  }
  if (options.theme !== undefined && !Number.isNaN(options.theme)) {
    params.set('theme', String(options.theme));
  }
  if (options.fw && SUPPORTED_FRAMEWORKS.has(options.fw)) {
    params.set('fw', options.fw);
  }

  params.set('utm_source', window.location.hostname || 'localhost');

  const query = params.toString();
  if (
    options.type === 'event' &&
    options.id !== undefined &&
    !Number.isNaN(options.id)
  ) {
    return `${baseUrl}/event/${options.id}?${query}`;
  }
  return `${baseUrl}?${query}`;
}

function createCalendarIframe(rawConfig = {}, onIframeLoaded) {
  const type = rawConfig.type === 'event' ? 'event' : 'calendar';
  const config = {
    type,
    containerId:
      rawConfig.containerId ||
      (type === 'event'
        ? 'economicCalendarEventWidget'
        : 'economicCalendarWidget'),
    width: rawConfig.width ?? '100%',
    height: rawConfig.height ?? '600',
    mode: rawConfig.mode !== undefined ? parseInt(rawConfig.mode, 10) : 2,
    theme:
      rawConfig.theme !== undefined ? parseInt(rawConfig.theme, 10) : undefined,
    lang: resolveLanguage(rawConfig.lang),
    showTitle:
      rawConfig.showTitle !== undefined
        ? parseInt(rawConfig.showTitle, 10)
        : undefined,
    id: rawConfig.id !== undefined ? parseInt(rawConfig.id, 10) : undefined,
    dateFormat: rawConfig.dateFormat,
    fw: rawConfig.fw,
  };

  const iframe = document.createElement('iframe');
  iframe.title =
    'Economic Calendar | Financial & Forex News | World Economy Events in Real-Time';
  iframe.src = buildWidgetUrl(config);
  iframe.style.width = normalizeCssDimension(config.width, '100%');
  iframe.style.height = normalizeCssDimension(config.height, '600px');
  iframe.style.border = '0';
  iframe.style.display = 'block';
  iframe.loading = 'eager';

  if (typeof onIframeLoaded === 'function') {
    iframe.addEventListener('load', onIframeLoaded, { once: true });
    iframe.addEventListener('error', onIframeLoaded, { once: true });
  }

  return { config, iframe };
}

export default function EconomicData({
  width = '100%',
  height = '600',
  mode = 2,
  theme = 1,
  lang,
}) {
  const containerRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    setIsLoading(true);

    const handleLoaded = () => {
      setIsLoading(false);
    };

    const { iframe } = createCalendarIframe(
      {
        type: 'calendar',
        containerId: 'economicCalendarWidget',
        width,
        height,
        mode,
        theme,
        lang,
        fw: 'react',
      },
      handleLoaded
    );

    // Fallback safety timer in case an external iframe never fires load in offline/blocked environments
    const fallbackTimer = window.setTimeout(() => {
      setIsLoading(false);
    }, 10000);

    container.replaceChildren(iframe);

    return () => {
      window.clearTimeout(fallbackTimer);
      iframe.removeEventListener('load', handleLoaded);
      iframe.removeEventListener('error', handleLoaded);
      container.replaceChildren();
    };
  }, [width, height, mode, theme, lang]);

  return (
    <>
      <nav>
        <h1>
          (<span>●</span>&apos;◡&apos;<span>●</span>) <span>__ Stat</span>Matics
        </h1>
        <div className='links'>
          <a
            href='https://github.com/kanakata/javascript-and-statistics-'
            target='_blank'
            rel='noopener noreferrer'
          >
            github
          </a>
          <a
            href='https://www.tradays.com/'
            target='_blank'
            rel='noopener noreferrer'
          >
            Tradays
          </a>
          <Link to='/'>Home</Link>
        </div>
      </nav>

      <header>
        <h1>
          ^_~ Welcome to <span>Stat</span>Matics Economic calendar.
        </h1>
        <p>
          Use,{' '}
          <a
            href='https://github.com/kanakata/javascript-and-statistics-'
            target='_blank'
            rel='noopener noreferrer'
          >
            contribute
          </a>{' '}
          and grow ^_~.
        </p>
        <p>
          <span>Notice !!</span>
          Feel free to fix (▀̿Ĺ̯▀̿ ̿) any bug you encounter.
        </p>
      </header>

      <div className='calendar-wrapper'>
        {isLoading && (
          <div className='spindle-overlay' role='status' aria-live='polite'>
            <span className='spindle' aria-hidden='true' />
            <span className='spindle-label'>
              Loading Tradays economic data...
            </span>
          </div>
        )}
        <div id='economicCalendarWidget' ref={containerRef} />
      </div>
    </>
  );
}
