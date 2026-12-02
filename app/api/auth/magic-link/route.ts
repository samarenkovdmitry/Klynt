import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/db/supabase';
import { checkRateLimit } from '@/lib/rate-limit';
import { findAuthUserByEmail } from '@/lib/admin-users';
import { sendSignInEmail } from '@/lib/send-waitlist-email';
import { t } from '@/lib/i18n';

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';

    const { email: rawEmail, next: rawNext } = await request.json();
    const email = String(rawEmail || '').trim().toLowerCase();
    const next =
      typeof rawNext === 'string' && rawNext.startsWith('/') && !rawNext.startsWith('//')
        ? rawNext
        : '/project';

    // Independent checks run in parallel — the SMTP send below is already
    // the slowest part of this route.
    const [allowed, existing] = await Promise.all([
      checkRateLimit(`magic-link:${ip}`, 5, 60_000),
      isValidEmail(email) ? findAuthUserByEmail(email) : Promise.resolve(null),
    ]);
    if (!allowed) {
      return NextResponse.json({ error: t('auth.tooManyAttempts') }, { status: 429 });
    }
    if (!isValidEmail(email)) {
      return NextResponse.json({ error: t('auth.invalidEmail') }, { status: 400 });
    }
    if (!existing) {
      return NextResponse.json({ error: t('auth.noAccountFound') }, { status: 404 });
    }

    const origin = new URL(request.url).origin;
    const { data: linkData, error: linkError } = await supabase.auth.admin.generateLink({
      type: 'magiclink',
      email,
      options: { redirectTo: `${origin}${next}` },
    });
    if (linkError || !linkData?.properties?.hashed_token) {
      throw linkError || new Error('Failed to generate sign-in link');
    }

    const accessUrl = `${origin}/auth/confirm?token_hash=${linkData.properties.hashed_token}&type=magiclink&next=${encodeURIComponent(next)}`;

    try {
      await sendSignInEmail(email, accessUrl);
    } catch (emailError) {
      console.error('[auth/magic-link] email failed:', emailError);
      return NextResponse.json({ error: t('auth.emailSendFailed') }, { status: 502 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[auth/magic-link]', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
