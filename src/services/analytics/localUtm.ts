const UTM_STORAGE_KEY = 'fluidlab_utm_attribution_v1';

export interface LocalUtmAttribution {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  ref?: string;
  landingPath: string;
  capturedAt: string;
}

export function captureLocalUtmAttribution(): LocalUtmAttribution | null {
  if (typeof window === 'undefined') return null;

  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get('utm_source')?.trim();
    const utmMedium = params.get('utm_medium')?.trim();
    const utmCampaign = params.get('utm_campaign')?.trim();
    const utmContent = params.get('utm_content')?.trim();
    const ref = params.get('ref')?.trim();

    if (utmSource || utmMedium || utmCampaign || utmContent || ref) {
      const record: LocalUtmAttribution = {
        ...(utmSource ? { utm_source: utmSource } : {}),
        ...(utmMedium ? { utm_medium: utmMedium } : {}),
        ...(utmCampaign ? { utm_campaign: utmCampaign } : {}),
        ...(utmContent ? { utm_content: utmContent } : {}),
        ...(ref ? { ref } : {}),
        landingPath: window.location.pathname || '/',
        capturedAt: new Date().toISOString(),
      };
      window.localStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(record));
      return record;
    }

    const existing = window.localStorage.getItem(UTM_STORAGE_KEY);
    return existing ? (JSON.parse(existing) as LocalUtmAttribution) : null;
  } catch {
    return null;
  }
}

export function readLocalUtmAttribution(): LocalUtmAttribution | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(UTM_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as LocalUtmAttribution) : null;
  } catch {
    return null;
  }
}
