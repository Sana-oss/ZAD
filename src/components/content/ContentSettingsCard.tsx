import React, { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { BookOpenText } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { downloadAllContent } from '../../services/content/manifest';
import { quranEncProvider } from '../../services/content/QuranEncProvider';
import { QuranTextInfo, QuranTextKind } from '../../types';

/** Language names for the option groups, e.g. "en" → "الإنجليزية". */
const languageName = (code: string, ui: string): string => {
  try {
    return new Intl.DisplayNames([ui], { type: 'language' }).of(code) ?? code;
  } catch {
    return code;
  }
};

const Picker: React.FC<{
  kind: QuranTextKind;
  label: string;
  value: string;
  onChange: (key: string) => void;
}> = ({ kind, label, value, onChange }) => {
  const { settings } = useApp();
  const ui = settings.language;
  const isAr = ui === 'ar';
  const options = quranEncProvider.list(kind);
  const languages = [...new Set(options.map((o) => o.language))];
  const selected = options.find((o) => o.key === value);
  const describe = (o: QuranTextInfo) => `${o.name[ui]} (${isAr ? 'الإصدار' : 'version'} ${o.version})`;

  return (
    <div className="text-start" dir={isAr ? 'rtl' : 'ltr'}>
      <label className="source-text mb-1.5 block text-xs font-bold text-text-primary" htmlFor={`select-${kind}`}>
        {label}
      </label>
      <select
        id={`select-${kind}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="source-text w-full cursor-pointer rounded-xl border border-border-custom bg-surface p-2.5 text-start text-xs focus:border-primary focus:outline-none"
      >
        {languages.map((code) => (
          <optgroup key={code} label={languageName(code, ui)}>
            {options.filter((o) => o.language === code).map((o) => (
              <option key={o.key} value={o.key}>{describe(o)}</option>
            ))}
          </optgroup>
        ))}
      </select>
      {selected && (
        <p className="source-text mt-1.5 text-[11px] leading-relaxed text-text-secondary">{selected.publisher[ui]}</p>
      )}
    </div>
  );
};

export const ContentSettingsCard: React.FC = () => {
  const { settings, updateSettings, setActiveTab } = useApp();
  const isAr = settings.language === 'ar';
  const [download, setDownload] = useState<'idle' | 'done' | 'error' | number>('idle');

  const handleDownload = async () => {
    setDownload(0);
    try {
      await downloadAllContent((done, total) => setDownload(Math.round((done / total) * 100)));
      setDownload('done');
    } catch (err) {
      console.error('Offline download failed:', err);
      setDownload('error');
    }
  };

  return (
    <div className="rounded-3xl border border-border-custom bg-surface p-6 shadow-sm" id="settings-content-card">
      <div className="mb-4 flex items-center justify-end gap-2 border-b border-border-custom/50 pb-3">
        <h3 className="source-text text-sm font-bold text-text-primary">
          {isAr ? 'الترجمة والتفسير' : 'Translation and tafsir'}
        </h3>
        <BookOpenText className="h-4.5 w-4.5 text-primary" />
      </div>

      <div className="flex flex-col gap-4">
        <Picker
          kind="translation"
          label={isAr ? 'ترجمة معاني القرآن' : 'Quran translation'}
          value={quranEncProvider.resolveKey('translation', settings.quranTranslation)}
          onChange={(key) => updateSettings({ quranTranslation: key })}
        />
        <Picker
          kind="tafsir"
          label={isAr ? 'التفسير' : 'Tafsir'}
          value={quranEncProvider.resolveKey('tafsir', settings.quranTafsir)}
          onChange={(key) => updateSettings({ quranTafsir: key })}
        />

        {/* The Android app ships with every text; the website saves them on request. */}
        {!Capacitor.isNativePlatform() && (
          <div className="text-start" dir={isAr ? 'rtl' : 'ltr'}>
            <button
              type="button"
              onClick={handleDownload}
              disabled={typeof download === 'number'}
              className="source-text rounded-full border border-primary/40 px-4 py-2 text-xs font-bold text-primary hover:bg-primary/5 disabled:opacity-60"
              id="btn-download-content"
            >
              {typeof download === 'number'
                ? isAr ? `جارٍ التنزيل… ${download}%` : `Downloading… ${download}%`
                : isAr ? 'تنزيل النصوص للقراءة دون إنترنت' : 'Download the texts for offline reading'}
            </button>
            <p className="source-text mt-1.5 text-[11px] text-text-secondary" role="status">
              {download === 'done' && (isAr ? 'تم التنزيل.' : 'Downloaded.')}
              {download === 'error' && (isAr ? 'تعذّر التنزيل. تحقق من الاتصال ثم حاول مرة أخرى.' : 'The download failed. Check your connection and try again.')}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={() => setActiveTab('sources')}
          className="source-text self-start text-xs font-bold text-primary hover:underline"
          id="btn-open-sources"
        >
          {isAr ? 'عن مصادر المحتوى' : 'About content sources'}
        </button>
      </div>
    </div>
  );
};
