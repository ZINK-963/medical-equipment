const placeholderPhones = new Set(['اطلاعات نمایشی', '021-00000000']);
const placeholderAddresses = new Set(['تهران']);
const defaultPublicPhone = '09911749536';

function latinDigits(value) {
  return String(value || '')
    .replace(/[۰-۹]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
}

export function getPublicContact(settings) {
  const configuredPhone = String(settings?.phone || '').trim();
  const rawPhone = !configuredPhone || placeholderPhones.has(configuredPhone)
    ? defaultPublicPhone
    : configuredPhone;
  const normalizedPhone = latinDigits(rawPhone);
  const phoneDigits = normalizedPhone.replace(/\D/g, '');
  const phoneIsValid = /^\+?[\d\s().-]+$/.test(normalizedPhone)
    && phoneDigits.length >= 8
    && phoneDigits.length <= 15;
  const phone = phoneIsValid ? rawPhone : defaultPublicPhone;
  const effectivePhone = latinDigits(phone);
  const effectivePhoneDigits = effectivePhone.replace(/\D/g, '');
  const phoneHref = `tel:${effectivePhone.replace(/[^\d+]/g, '')}`;
  let whatsappNumber = effectivePhoneDigits;

  if (whatsappNumber.startsWith('0098')) whatsappNumber = whatsappNumber.slice(2);
  else if (whatsappNumber.startsWith('0')) whatsappNumber = `98${whatsappNumber.slice(1)}`;
  else if (/^9\d{9}$/.test(whatsappNumber)) whatsappNumber = `98${whatsappNumber}`;
  if (!/^989\d{9}$/.test(whatsappNumber)) whatsappNumber = `98${latinDigits(defaultPublicPhone).replace(/\D/g, '').slice(1)}`;

  const address = String(settings?.address || '').trim();

  return {
    phone,
    phoneHref,
    whatsappUrl: /^989\d{9}$/.test(whatsappNumber) ? `https://wa.me/${whatsappNumber}` : '',
    address: placeholderAddresses.has(address) ? '' : address
  };
}
