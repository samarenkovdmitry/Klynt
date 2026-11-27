import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/db/supabase';
import { sendConfirmEmail } from '@/lib/send-confirm-email';

import { checkRateLimit } from '@/lib/rate-limit';
import { findAuthUserByEmail } from '@/lib/admin-users';
import { t } from '@/lib/i18n';

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

// POST /api/auth/register — passwordless signup: creates an unconfirmed user
// via the admin API (no password), generates a magic link that both confirms
// the email and signs the user in, then sends OUR branded email (Resend).
// The client-side supabase.auth.signUp path is bypassed so the stock
// Supabase "Confirm your email" template is never sent.
export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (!(await checkRateLimit(`register:${ip}`, 5, 60_000))) {
      return NextResponse.json({ error: t('auth.tooManyAttempts') }, { status: 429 });
    }

    const { email: rawEmail, next: rawNext } = await request.json();
    const email = String(rawEmail || '').trim().toLowerCase();
    const next =
      typeof rawNext === 'string' && rawNext.startsWith('/') && !rawNext.startsWith('//')
        ? rawNext
        : '/project';

    if (!isValidEmail(email)) {
      return NextResponse.json({ error: t('auth.invalidEmail') }, { status: 400 });
    }

    const { error: createError } = await supabase.auth.admin.createUser({
      email,
      email_confirm: false,
    });
    if (createError) {
      if (createError.message?.toLowerCase().includes('already')) {
        // Unconfirmed account → treat a repeat signup as "resend the link"
        const existing = await findAuthUserByEmail(email);
        if (!existing || existing.email_confirmed_at) {
          return NextResponse.json({ error: t('auth.alreadyRegistered') }, { status: 409 });
        }
      } else {
        throw createError;
      }
    }

    // Confirm link must land on the origin the user actually registered on —
    // getSiteUrl() falls back to the EN domain in local dev. 'magiclink' works
    // for passwordless accounts ('signup' would require a password) and its
    // verification confirms the email as a side effect.
    const origin = new URL(request.url).origin;
    const { data: linkData, error: linkError } = await supabase.auth.admin.generateLink({
      type: 'magiclink',
      email,
      options: { redirectTo: `${origin}${next}` },
    });
    if (linkError || !linkData?.properties?.hashed_token) {
      throw linkError || new Error('Failed to generate confirmation link');
    }

    const confirmUrl = `${origin}/auth/confirm?token_hash=${linkData.properties.hashed_token}&type=magiclink&next=${encodeURIComponent(next)}`;

    try {
      await sendConfirmEmail(email, confirmUrl);
    } catch (emailError) {
      console.error('[register] confirmation email failed:', emailError);
      return NextResponse.json({ error: t('auth.emailSendFailed') }, { status: 502 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[register]', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
