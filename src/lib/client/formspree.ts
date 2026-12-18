export const FORMSPREE_ENDPOINT = 'https://formspree.io/f/meepnykj';

type FormspreeResponse = {
  message?: string;
  errors?: Array<{ message?: string }>;
};

export async function submitToFormspree(
  formData: FormData,
): Promise<FormspreeResponse> {
  if (String(formData.get('_gotcha') ?? '').trim())
    throw new Error('spam_rejected');

  formData.set('source_page', window.location.href);
  const response = await fetch(FORMSPREE_ENDPOINT, {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: formData,
  });
  const raw = await response.text();
  let data: FormspreeResponse = {};
  try {
    data = raw ? (JSON.parse(raw) as FormspreeResponse) : {};
  } catch {
    data = {};
  }
  if (!response.ok) {
    const message = data.errors?.map((error) => error.message).filter(Boolean).join(' ');
    throw new Error(message || 'formspree_rejected');
  }
  return data;
}
