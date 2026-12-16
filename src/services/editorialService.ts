import {
  ABOUT_CONTENT,
  CONTACT_INFO,
  EDITORIAL_GUIDELINES,
  PRIVACY_POLICY,
  type AboutContent,
  type ContactInfo,
  type EditorialGuidelinesContent,
  type PrivacyPolicyContent,
} from '../data/editorial';
import { EDITORIAL_ROLE_ORDER, EDITORIAL_TEAM } from '../data/team';
import type { EditorialMember, EditorialRole } from '../types/editorial';
import { apiClient, unwrapApiResponse } from './apiClient';

export interface ContactMessagePayload {
  name: string;
  email: string;
  topic?: string;
  subject: string;
  message: string;
}

export interface ContactMessageErrors {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

export interface ContactMessageResult {
  success: boolean;
  mode: 'demo' | 'rest';
  status?: number;
  code?: string;
  message: string;
  errors?: ContactMessageErrors;
  submittedAt?: string;
}

interface SitePageEnvelope<T> {
  slug: string;
  title: string;
  content: T;
  updatedAt: string;
}

export function getEditorialTeam(): EditorialMember[] {
  return [...EDITORIAL_TEAM];
}

export function getTeamByRole(role?: EditorialRole): EditorialMember[] {
  if (!role) {
    return getEditorialTeam();
  }
  return EDITORIAL_TEAM.filter((member) => member.role === role);
}

export function getEditorialRoleOrder(): EditorialRole[] {
  return [...EDITORIAL_ROLE_ORDER];
}

export function getAboutContent(): AboutContent {
  return ABOUT_CONTENT;
}

export function getEditorialGuidelines(): EditorialGuidelinesContent {
  return EDITORIAL_GUIDELINES;
}

export function getPrivacyPolicy(): PrivacyPolicyContent {
  return PRIVACY_POLICY;
}

export function getContactInfo(): ContactInfo {
  return CONTACT_INFO;
}

export async function fetchEditorialTeam(
  role?: EditorialRole,
  signal?: AbortSignal,
): Promise<EditorialMember[]> {
  if (!apiClient.isRestMode()) {
    return getTeamByRole(role);
  }
  const res = await apiClient.get<EditorialMember[]>('/team', {
    signal,
    params: { role },
  });
  return unwrapApiResponse(res);
}

async function fetchSitePage<T>(
  slug: 'tentang-kami' | 'pedoman-redaksi' | 'kebijakan-privasi' | 'kontak-info',
  fallback: () => T,
  signal?: AbortSignal,
): Promise<T> {
  if (!apiClient.isRestMode()) {
    return fallback();
  }
  const res = await apiClient.get<SitePageEnvelope<T>>(`/pages/${slug}`, {
    signal,
  });
  const payload = unwrapApiResponse(res);
  return payload.content;
}

export function fetchAboutContent(
  signal?: AbortSignal,
): Promise<AboutContent> {
  return fetchSitePage('tentang-kami', getAboutContent, signal);
}

export function fetchEditorialGuidelines(
  signal?: AbortSignal,
): Promise<EditorialGuidelinesContent> {
  return fetchSitePage('pedoman-redaksi', getEditorialGuidelines, signal);
}

export function fetchPrivacyPolicy(
  signal?: AbortSignal,
): Promise<PrivacyPolicyContent> {
  return fetchSitePage('kebijakan-privasi', getPrivacyPolicy, signal);
}

export function fetchContactInfo(signal?: AbortSignal): Promise<ContactInfo> {
  return fetchSitePage('kontak-info', getContactInfo, signal);
}

export function validateContactPayload(
  payload: ContactMessagePayload,
): ContactMessageErrors {
  const errors: ContactMessageErrors = {};
  const trimmedName = payload.name.trim();
  const trimmedEmail = payload.email.trim();
  const trimmedSubject = payload.subject.trim();
  const trimmedMessage = payload.message.trim();

  if (trimmedName.length === 0) {
    errors.name = 'Nama pengirim wajib diisi.';
  } else if (trimmedName.length < 2) {
    errors.name = 'Nama pengirim minimal 2 karakter.';
  }

  if (trimmedEmail.length === 0) {
    errors.email = 'Alamat surel wajib diisi.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = 'Format alamat surel tidak valid.';
  }

  if (trimmedSubject.length === 0) {
    errors.subject = 'Subjek pesan wajib diisi.';
  } else if (trimmedSubject.length < 4) {
    errors.subject = 'Subjek pesan minimal 4 karakter.';
  }

  if (trimmedMessage.length === 0) {
    errors.message = 'Isi pesan wajib diisi.';
  } else if (trimmedMessage.length < 10) {
    errors.message = 'Isi pesan minimal 10 karakter.';
  }

  return errors;
}

export async function submitDemoContactMessage(
  payload: ContactMessagePayload,
): Promise<ContactMessageResult> {
  const errors = validateContactPayload(payload);

  await new Promise<void>((resolve) => {
    setTimeout(resolve, 180);
  });

  if (Object.keys(errors).length > 0) {
    return {
      success: false,
      mode: 'demo',
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Mohon lengkapi seluruh kolom formulir dengan benar.',
      errors,
    };
  }

  return {
    success: true,
    mode: 'demo',
    status: 201,
    message: `Terima kasih, ${payload.name.trim()}. Pesan dengan subjek "${payload.subject.trim()}" diterima dalam simulasi frontend (Mode Demo — tanpa pengiriman ke server).`,
    submittedAt: new Date().toISOString(),
  };
}

export async function submitContactMessage(
  payload: ContactMessagePayload,
): Promise<ContactMessageResult> {
  if (!apiClient.isRestMode()) {
    return submitDemoContactMessage(payload);
  }

  const clientErrors = validateContactPayload(payload);
  if (Object.keys(clientErrors).length > 0) {
    return {
      success: false,
      mode: 'rest',
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Mohon lengkapi seluruh kolom formulir dengan benar.',
      errors: clientErrors,
    };
  }

  const res = await apiClient.post<{
    id: string;
    submittedAt: string;
    message: string;
  }>('/contact', {
    name: payload.name.trim(),
    email: payload.email.trim(),
    ...(payload.topic?.trim() ? { topic: payload.topic.trim() } : {}),
    subject: payload.subject.trim(),
    message: payload.message.trim(),
  });

  if (!res.ok) {
    const fieldErrors: ContactMessageErrors = {};
    if (res.error?.fields) {
      if (res.error.fields.name) fieldErrors.name = res.error.fields.name;
      if (res.error.fields.email) fieldErrors.email = res.error.fields.email;
      if (res.error.fields.subject) fieldErrors.subject = res.error.fields.subject;
      if (res.error.fields.message) fieldErrors.message = res.error.fields.message;
    }

    const isRateLimited =
      res.status === 429 || res.error?.code === 'RATE_LIMITED';

    return {
      success: false,
      mode: 'rest',
      status: res.status,
      code: res.error?.code ?? 'API_ERROR',
      message: isRateLimited
        ? (res.error?.message ??
          'Batas pengiriman pesan tercapai (maks. 5 pesan per 15 menit). Silakan coba lagi nanti.')
        : (res.error?.message ?? 'Gagal mengirim pesan ke redaksi. Silakan coba lagi.'),
      ...(Object.keys(fieldErrors).length > 0 ? { errors: fieldErrors } : {}),
    };
  }

  return {
    success: true,
    mode: 'rest',
    status: res.status,
    message:
      res.data?.message ??
      `Terima kasih, ${payload.name.trim()}. Pesan Anda telah diterima oleh meja redaksi THE LENSA SMADA.`,
    submittedAt: res.data?.submittedAt ?? res.timestamp,
  };
}

export const editorialService = {
  getEditorialTeam,
  getTeamByRole,
  getEditorialRoleOrder,
  getAboutContent,
  getEditorialGuidelines,
  getPrivacyPolicy,
  getContactInfo,
  fetchEditorialTeam,
  fetchAboutContent,
  fetchEditorialGuidelines,
  fetchPrivacyPolicy,
  fetchContactInfo,
  submitDemoContactMessage,
  submitContactMessage,
};
