import zh from './compatibility-zh';
import en from './compatibility-en';
import aiZoneZh from './ai-zone-zh';
import aiZoneEn from './ai-zone-en';

export default {
  zh: { ...zh, ...aiZoneZh },
  en: { ...en, ...aiZoneEn },
};
