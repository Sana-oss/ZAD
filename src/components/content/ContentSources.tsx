import React from 'react';
import { ExternalLink } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { contentManifest } from '../../services/content/manifest';
import { HISN_ATTRIBUTION, REPORT_EMAIL } from '../../services/content/attribution';
import { quranEncProvider } from '../../services/content/QuranEncProvider';

const SourceLink: React.FC<{ href: string; children: React.ReactNode }> = ({ href, children }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className="inline-flex items-center gap-1 font-bold text-primary hover:underline"
  >
    {children}
    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
  </a>
);

const Card: React.FC<{ title: string; href: string; children: React.ReactNode }> = ({ title, href, children }) => (
  <section className="source-text rounded-3xl border border-border-custom bg-surface p-6 text-sm leading-loose text-text-secondary shadow-sm">
    <h2 className="mb-2 text-lg"><SourceLink href={href}><bdi>{title}</bdi></SourceLink></h2>
    {children}
  </section>
);

/** "About content sources": credits, bundled versions and where to report errors. */
export const ContentSources: React.FC = () => {
  const { settings } = useApp();
  const ui = settings.language;
  const isAr = ui === 'ar';
  const { ar, en } = contentManifest.hadith.languages;
  const version = isAr ? 'الإصدار' : 'version';
  const texts = [...quranEncProvider.list('translation'), ...quranEncProvider.list('tafsir')];

  return (
    <div
      className="mx-auto flex max-w-2xl flex-col gap-5 px-4 py-6 text-start sm:px-6 sm:py-8"
      dir={isAr ? 'rtl' : 'ltr'}
      id="content-sources"
    >
      <div>
        <h1 className="source-text mb-2 text-2xl font-black text-text-primary sm:text-3xl">
          {isAr ? 'مصادر المحتوى' : 'Content sources'}
        </h1>
        <p className="source-text text-sm leading-loose text-text-secondary">
          {isAr
            ? 'تُعرض النصوص كما نشرها أصحابها دون أي تعديل، وهي مجانية لجميع المستخدمين. هذه المصادر لم تُنتج تطبيق زاد ولم تراجعه.'
            : 'The texts are shown exactly as published, and are free for every user. These sources did not produce or review the ZAD app.'}
        </p>
      </div>

      <Card title="QuranEnc.com" href={`https://quranenc.com/${ui}/home`}>
        <p>{isAr ? 'ترجمات معاني القرآن الكريم والتفاسير:' : 'Translations of the meanings of the Quran, and tafsirs:'}</p>
        <ul className="mt-2 flex flex-col gap-3">
          {texts.map((t) => (
            <li key={t.key} className="rounded-2xl bg-surface-muted/40 p-3 text-xs leading-relaxed">
              <SourceLink href={`https://quranenc.com/${ui}/browse/${t.key}`}>{t.name[ui]}</SourceLink>
              <p>{version} <bdi dir="ltr">{t.version}</bdi></p>
              <p>{t.publisher[ui]}</p>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="HadeethEnc.com" href={`https://hadeethenc.com/${ui}/home`}>
        <p>{isAr ? 'الأحاديث النبوية ودرجاتها وتخريجها وشروحها:' : 'Hadiths with their grades, references and explanations:'}</p>
        <ul className="mt-1 text-xs">
          <li>{isAr ? 'العربية' : 'Arabic'}: {version} <bdi dir="ltr">{ar.version}</bdi></li>
          <li>{isAr ? 'الإنجليزية' : 'English'}: {version} <bdi dir="ltr">{en.version}</bdi></li>
        </ul>
      </Card>

      <Card title="IslamHouse.com" href={`https://islamhouse.com/${ui}/main`}>
        <p>
          {isAr
            ? 'فريق دار الإسلام، الجهة القائمة على QuranEnc.com وHadeethEnc.com.'
            : 'The IslamHouse team, behind QuranEnc.com and HadeethEnc.com.'}
        </p>
        <p>
          {isAr ? 'ومن منشوراتها أذكار من كتاب: ' : 'Some adhkar are quoted from its edition of: '}
          <SourceLink href={HISN_ATTRIBUTION.sourceUrl}>{HISN_ATTRIBUTION.translationName?.[ui]}</SourceLink>
          {isAr ? '، تأليف ' : ', by '}
          {HISN_ATTRIBUTION.publisher?.[ui]}.
        </p>
        <p>
          {isAr ? 'للإبلاغ عن خطأ في النصوص: ' : 'To report an error in the texts: '}
          <a href={`mailto:${REPORT_EMAIL}`} className="font-bold text-primary hover:underline"><bdi>{REPORT_EMAIL}</bdi></a>
        </p>
      </Card>

      <Card title="Quran.com" href="https://quran.com">
        <p>
          {isAr
            ? 'نص المصحف بالرسم العثماني وتقسيم الصفحات والأجزاء.'
            : 'The Uthmani Arabic text of the Quran, and its pages and juz.'}
        </p>
      </Card>
    </div>
  );
};
