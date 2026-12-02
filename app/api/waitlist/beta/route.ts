import { NextResponse } from 'next/server'
import {
  getSupabaseConfigError,
  isSupabaseConfigured,
} from '@/lib/supabase-server'
import { supabase } from '@/lib/db/supabase'
import { checkRateLimit } from '@/lib/rate-limit'
import { findAuthUserByEmail } from '@/lib/admin-users'
import { sendBetaAccessEmail } from '@/lib/send-waitlist-email'
import { createDemoProject } from '@/lib/demo-project'
import { getSiteUrl } from '@/lib/site'

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

async function findOrCreateUser(email: string): Promise<string> {
  const { data: created, error } = await supabase.auth.admin.createUser({
    email,
    email_confirm: true,
  })

  if (created?.user) return created.user.id

  if (!error?.message?.toLowerCase().includes('already')) {
    throw error || new Error('Failed to create user')
  }

  const existing = await findAuthUserByEmail(email)
  if (!existing) throw new Error('User exists but could not be found')
  return existing.id
}

export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    const configError = getSupabaseConfigError()
    console.error('[waitlist/beta]', configError)

    return NextResponse.json(
      {
        error:
          process.env.NODE_ENV === 'development' && configError
            ? configError
            : 'Waitlist is temporarily unavailable. Please try again later.',
      },
      { status: 503 }
    )
  }

  try {
    const body = (await req.json()) as { email?: string }
    const email = String(body.email ?? '').trim().toLowerCase()

    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: 'Enter a valid email address.' },
        { status: 400 }
      )
    }

    // Abuse guard: the endpoint creates accounts and emails arbitrary
    // addresses, so cap both per-IP signups and per-address resends.
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
    const [ipAllowed, emailAllowed] = await Promise.all([
      checkRateLimit(`beta:ip:${ip}`, 5, 60 * 60 * 1000),
      checkRateLimit(`beta:email:${email}`, 3, 60 * 60 * 1000),
    ])
    if (!ipAllowed || !emailAllowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again in an hour.' },
        { status: 429 }
      )
    }

    // Record the signup (idempotent) and create the account in parallel —
    // neither depends on the other.
    const [insertResult, userId] = await Promise.all([
      supabase.from('beta_signups').insert({ email, status: 'invited' }),
      findOrCreateUser(email),
    ])
    if (insertResult.error && insertResult.error.code !== '23505') {
      throw new Error(insertResult.error.message)
    }

    // Seed the sample project and generate/send the sign-in email
    // concurrently — the email is the only failure worth surfacing.
    const seedDemo = (async () => {
      try {
        const { data: existingDemo } = await supabase
          .from('projects')
          .select('id')
          .eq('owner_id', userId)
          .eq('is_demo', true)
          .is('deleted_at', null)
          .limit(1)
          .maybeSingle()
        if (!existingDemo) {
          await createDemoProject(userId)
        }
      } catch (demoError) {
        console.error('[waitlist/beta] demo seed failed:', demoError)
      }
    })()

    // One-click sign-in link — keep it on the origin the request came to,
    // getSiteUrl() falls back to the EN domain in local dev.
    const siteUrl = new URL(req.url).origin || getSiteUrl()
    const { data: linkData, error: linkError } = await supabase.auth.admin.generateLink({
      type: 'magiclink',
      email,
      options: { redirectTo: `${siteUrl}/project` },
    })
    if (linkError || !linkData?.properties?.hashed_token) {
      await seedDemo
      throw linkError || new Error('Failed to generate sign-in link')
    }

    const accessUrl = `${siteUrl}/auth/confirm?token_hash=${linkData.properties.hashed_token}&type=magiclink&next=/project`

    try {
      await sendBetaAccessEmail(email, accessUrl)
    } catch (emailError) {
      console.error('[waitlist/beta] access email failed:', emailError)
      await seedDemo
      return NextResponse.json(
        { error: 'Could not send the sign-in email. Please try again.' },
        { status: 502 }
      )
    }

    await seedDemo
    return NextResponse.json({ ok: true })
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Something went wrong. Please try again.'

    console.error('[waitlist/beta]', error)

    return NextResponse.json({ error: message }, { status: 500 })
  }
}
