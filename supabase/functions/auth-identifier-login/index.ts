import { createClient } from '@supabase/supabase-js';
import { getCorsHeaders } from '../_shared/cors.ts';

function normalizePhone(phone: string): string {
  return phone.replace(/[\s\-()]/g, '').trim();
}

Deno.serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

  if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: 'Supabase environment not configured.' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const anonClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  try {
    const body = (await req.json().catch(() => ({}))) as {
      demo?: boolean;
      identifier?: string;
      password?: string;
    };

    if (body.demo) {
      const demoEmail = 'kaminu0420@gmail.com';
      const { data: existingProfile } = await adminClient
        .from('profiles')
        .select('id')
        .eq('email', demoEmail)
        .maybeSingle();

      let demoUserId = existingProfile?.id as string | undefined;

      if (!demoUserId) {
        const demoPassword = (Deno.env.get('DEMO_LEARNER_PASSWORD') || '').trim();
        const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
          email: demoEmail,
          ...(demoPassword ? { password: demoPassword } : {}),
          email_confirm: true,
          user_metadata: {
            full_name: 'Khadija Aminu',
            phone_number: '+2349066740420',
            location: 'Gusau',
          },
        });
        if (createErr || !created.user) {
          throw new Error(createErr?.message || 'Unable to provision demo learner.');
        }
        demoUserId = created.user.id;

        await adminClient
          .from('profiles')
          .update({
            bio: 'Computer science student exploring mobile interface design and frontend web engineering.',
            education_level: 'Undergraduate',
            interests: ['UI/UX Design', 'Web Development', 'Cybersecurity'],
            onboarding_completed: true,
          })
          .eq('id', demoUserId);

        await adminClient.from('enrollments').upsert(
          [
            { learner_id: demoUserId, course_id: 'uiux-foundations', enrollment_status: 'active' },
            { learner_id: demoUserId, course_id: 'webdev-html-css-ts', enrollment_status: 'active' },
          ],
          { onConflict: 'learner_id,course_id' }
        );

        await adminClient.from('lesson_progress').upsert(
          [
            {
              learner_id: demoUserId,
              course_id: 'uiux-foundations',
              module_id: 'uiux-1',
              completion_status: 'completed',
            },
            {
              learner_id: demoUserId,
              course_id: 'uiux-foundations',
              module_id: 'uiux-2',
              completion_status: 'completed',
            },
            {
              learner_id: demoUserId,
              course_id: 'webdev-html-css-ts',
              module_id: 'web-1',
              completion_status: 'completed',
            },
          ],
          { onConflict: 'learner_id,course_id,module_id' }
        );
      }

      const { data: linkData, error: linkErr } = await adminClient.auth.admin.generateLink({
        type: 'magiclink',
        email: demoEmail,
      });

      const hashedToken = linkData?.properties?.hashed_token;
      if (linkErr || !hashedToken) {
        throw new Error(linkErr?.message || 'Unable to create demo session link.');
      }

      const { data: verified, error: verifyErr } = await anonClient.auth.verifyOtp({
        token_hash: hashedToken,
        type: 'magiclink',
      });

      if (verifyErr || !verified.session) {
        throw new Error(verifyErr?.message || 'Unable to verify demo session.');
      }

      return new Response(JSON.stringify({ session: verified.session }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const identifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!identifier || !password) {
      return new Response(JSON.stringify({ error: 'Phone number and password are required.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const cleanedPhone = normalizePhone(identifier);
    const { data: profile } = await adminClient
      .from('profiles')
      .select('email')
      .eq('phone_number', cleanedPhone)
      .maybeSingle();

    if (!profile?.email) {
      return new Response(
        JSON.stringify({ error: 'Invalid credentials. Check your phone number and password.' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: signedIn, error: signInErr } = await anonClient.auth.signInWithPassword({
      email: profile.email as string,
      password,
    });

    if (signInErr || !signedIn.session) {
      return new Response(
        JSON.stringify({ error: 'Invalid credentials. Check your phone number and password.' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(JSON.stringify({ session: signedIn.session }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Authentication request failed.';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
