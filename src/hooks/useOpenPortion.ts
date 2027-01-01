import { useApp } from '../context/AppContext';
import { adhkarDay } from '../services/adhkarDay';
import { isFinished, resumePage } from '../services/khatma';

/** Opens the mushaf where the portion of the khatma goes on. */
export function useOpenPortion(): () => void {
  const { settings, setActiveTab, setQuranPageTarget } = useApp();
  return () => {
    const { khatma } = settings;
    if (!khatma || isFinished(khatma)) return setActiveTab('home');
    setQuranPageTarget(resumePage(khatma, adhkarDay()));
    setActiveTab('quran');
  };
}
