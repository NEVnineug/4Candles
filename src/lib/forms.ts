/** Маска українського номера: +380 XX XXX XX XX */
export function maskPhone(input: HTMLInputElement) {
  input.addEventListener('focus', () => {
    if (!input.value) input.value = '+380 ';
  });
  input.addEventListener('blur', () => {
    if (input.value.replace(/\D/g, '') === '380') input.value = '';
  });
  input.addEventListener('input', () => {
    let d = input.value.replace(/\D/g, '');
    if (d.startsWith('0')) d = '38' + d;
    if (!d.startsWith('380')) d = '380' + d.replace(/^3?8?0?/, '');
    d = d.slice(0, 12);
    const p = [d.slice(0, 3), d.slice(3, 5), d.slice(5, 8), d.slice(8, 10), d.slice(10, 12)].filter(Boolean);
    input.value = '+' + p.join(' ');
  });
}

export const isPhoneValid = (v: string) => v.replace(/\D/g, '').length === 12;
export const isEmailValid = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

export function setFieldError(input: HTMLInputElement | HTMLTextAreaElement, bad: boolean) {
  input.setAttribute('aria-invalid', String(bad));
  const err = input.closest('.field')?.querySelector<HTMLElement>('.field__error');
  if (err) err.hidden = !bad;
}
