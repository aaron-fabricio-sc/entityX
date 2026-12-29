type PublicPlan = {
  id: number;
  entity_type_code: string | null;
  entity_type_name_es: string;
  entity_type_name_en: string;
  max_branches: number;
  description_es?: string | null;
  description_en?: string | null;
  price_monthly_usd: number | string;
  price_yearly_usd: number | string;
  local_currency_code?: string | null;
  local_units_per_usd?: number | string | null;
  price_monthly_local?: number | string | null;
  price_yearly_local?: number | string | null;
};

const API_URL = 'https://api.entityx.tech/api';

function setText(element: Element | null, value: string) {
  if (element) element.textContent = value;
}

function detectRegion(): string | null {
  const localeRegion = navigator.language.match(/[-_]([A-Za-z]{2})(?:$|[-_])/)?.[1];
  if (localeRegion) return localeRegion.toUpperCase();

  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const zoneRegions: Record<string, string> = {
    'America/La_Paz': 'BO',
    'America/Lima': 'PE',
    'America/Argentina/Buenos_Aires': 'AR',
    'America/Sao_Paulo': 'BR',
    'America/Santiago': 'CL',
    'America/Bogota': 'CO',
    'America/Mexico_City': 'MX',
    'America/Asuncion': 'PY',
    'America/Montevideo': 'UY',
    'America/Guayaquil': 'EC',
  };
  return zoneRegions[zone] ?? null;
}

function formatMoney(amount: number | string, currency: string, lang: string) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'es-BO', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}

function whatsappLink(name: string, lang: string) {
  const message = lang === 'en'
    ? `Hello! I'm interested in the ${name} plan.`
    : `Hola, estoy interesado en el plan ${name}.`;
  return `https://wa.me/59170668135?text=${encodeURIComponent(message)}`;
}

function renderPlans(data: PublicPlan[]) {
  const grid = document.querySelector<HTMLElement>('[data-paid-plans]');
  if (!grid) return;
  const lang = grid.dataset.lang || 'es';
  const cards = Array.from(grid.querySelectorAll<HTMLElement>('[data-plan-index]'));
  const template = cards[0];
  while (template && cards.length < data.length) {
    const card = template.cloneNode(true) as HTMLElement;
    grid.appendChild(card);
    cards.push(card);
  }

  cards.forEach((card, index) => {
    const plan = data[index];
    if (!plan) {
      card.hidden = true;
      return;
    }
    card.hidden = false;
    const typeName = lang === 'en' ? plan.entity_type_name_en : plan.entity_type_name_es;
    const branchText = lang === 'en'
      ? `Up to ${plan.max_branches} branches`
      : `Hasta ${plan.max_branches} sucursales`;
    const planName = `${typeName} · ${branchText}`;
    setText(card.querySelector('.plan-name'), typeName);
    setText(card.querySelector('.plan-description'), (lang === 'en' ? plan.description_en : plan.description_es) || '');
    setText(card.querySelector('.plan-max-branches-text'), branchText);

    const monthlyUsd = Number(plan.price_monthly_usd);
    const yearlyUsd = Number(plan.price_yearly_usd);
    setText(card.querySelector('.plan-monthly-usd'), formatMoney(monthlyUsd, 'USD', lang));
    setText(card.querySelector('.plan-yearly-usd'), formatMoney(yearlyUsd, 'USD', lang));
    const currency = plan.local_currency_code;
    setText(
      card.querySelector('.plan-monthly-local'),
      currency && plan.price_monthly_local != null
        ? `${formatMoney(plan.price_monthly_local, currency, lang)} ${lang === 'en' ? 'in local currency' : 'en moneda local'}`
        : '',
    );
    setText(
      card.querySelector('.plan-yearly-local'),
      currency && plan.price_yearly_local != null
        ? `${formatMoney(plan.price_yearly_local, currency, lang)} ${lang === 'en' ? 'in local currency' : 'en moneda local'}`
        : '',
    );

    const featured = false;
    const badge = card.querySelector<HTMLElement>('.plan-badge');
    if (badge) badge.hidden = !featured;
    card.querySelector('.plan-card')?.classList.toggle('border-primary', featured);
    const cta = card.querySelector<HTMLAnchorElement>('.plan-cta');
    if (cta) {
      cta.href = whatsappLink(planName, lang);
      cta.classList.toggle('btn-primary', featured);
      cta.classList.toggle('btn-outline-primary', !featured);
    }
  });
}

async function fetchPlans() {
  const grid = document.querySelector<HTMLElement>('[data-paid-plans]');
  if (!grid) return;
  const region = detectRegion();
  const params = new URLSearchParams();
  if (region) params.set('region', region);

  try {
    const response = await fetch(`${API_URL}/plans/public${params.size ? `?${params}` : ''}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data: unknown = await response.json();
    if (Array.isArray(data)) renderPlans(data as PublicPlan[]);
  } catch (error) {
    console.error('Error fetching public plans:', error);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', fetchPlans, { once: true });
} else {
  fetchPlans();
}
