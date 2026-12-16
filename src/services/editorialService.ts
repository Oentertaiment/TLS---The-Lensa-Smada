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
  mode: 'demo';
  message: string;
  errors?: ContactMessageErrors;
  submittedAt?: string;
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

export async function submitDemoContactMessage(
  payload: ContactMessagePayload,
): Promise<ContactMessageResult> {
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

  await new Promise<void>((resolve) => {
    setTimeout(resolve, 180);
  });

  if (Object.keys(errors).length > 0) {
    return {
      success: false,
      mode: 'demo',
      message: 'Mohon lengkapi seluruh kolom formulir dengan benar.',
      errors,
    };
  }

  return {
    success: true,
    mode: 'demo',
    message: `Terima kasih, ${trimmedName}. Pesan dengan subjek "${trimmedSubject}" diterima dalam simulasi frontend (Mode Demo — tanpa pengiriman ke server).`,
    submittedAt: new Date().toISOString(),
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
  submitDemoContactMessage,
};
