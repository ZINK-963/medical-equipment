import assert from 'node:assert/strict';
import test from 'node:test';
import { getPublicContact } from '../frontend/src/utils/contactInfo.js';

test('exposes configured phone and WhatsApp links only when the number is usable', () => {
  assert.deepEqual(getPublicContact({ phone: '09111749536', address: 'ایوان، خیابان نمونه' }), {
    phone: '09111749536',
    phoneHref: 'tel:09111749536',
    whatsappUrl: 'https://wa.me/989111749536',
    address: 'ایوان، خیابان نمونه'
  });
});

test('keeps the existing public phone and WhatsApp links when settings are empty or placeholders', () => {
  assert.deepEqual(getPublicContact({ phone: 'اطلاعات نمایشی', address: 'تهران' }), {
    phone: '09911749536',
    phoneHref: 'tel:09911749536',
    whatsappUrl: 'https://wa.me/989911749536',
    address: ''
  });
});

test('uses the existing public contact when the phone setting is blank', () => {
  assert.equal(getPublicContact({}).phone, '09911749536');
});

test('keeps the existing WhatsApp contact when a landline is configured', () => {
  assert.equal(getPublicContact({ phone: '021 12345678' }).whatsappUrl, 'https://wa.me/989911749536');
});

test('falls back to the existing public number when a configured phone is invalid', () => {
  assert.equal(getPublicContact({ phone: 'not a number' }).phone, '09911749536');
});

test('normalizes Persian digits for contact links while keeping the entered label', () => {
  const contact = getPublicContact({ phone: '۰۹۱۱۱۷۴۹۵۳۶' });
  assert.equal(contact.phone, '۰۹۱۱۱۷۴۹۵۳۶');
  assert.equal(contact.phoneHref, 'tel:09111749536');
  assert.equal(contact.whatsappUrl, 'https://wa.me/989111749536');
});
