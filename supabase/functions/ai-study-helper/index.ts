import { GoogleGenAI } from '@google/genai';
import { createClient } from '@supabase/supabase-js';
import { getCorsHeaders } from '../_shared/cors.ts';

const MAX_REQUESTS_PER_HOUR = 20;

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
  const geminiKey = Deno.env.get('GEMINI_API_KEY') || '';

  const authHeader = req.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return new Response(JSON.stringify({ error: 'Authentication required.' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  if (!supabaseUrl || !supabaseAnonKey) {
    return new Response(JSON.stringify({ error: 'Supabase configuration is missing.' }), {
      status: 503,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: userData, error: authErr } = await userClient.auth.getUser();
  if (authErr || !userData.user) {
    return new Response(JSON.stringify({ error: 'Invalid or expired session.' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  if (!geminiKey) {
    return new Response(JSON.stringify({ error: 'Gemini AI service key is not configured.' }), {
      status: 503,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const dbClient = serviceRoleKey
    ? createClient(supabaseUrl, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
    : userClient;

  try {
    const body = (await req.json().catch(() => ({}))) as {
      question?: string;
      courseTitle?: string;
      lessonTitle?: string;
      conversationId?: string;
    };
    const question = typeof body.question === 'string' ? body.question.trim() : '';
    const courseTitle = typeof body.courseTitle === 'string' ? body.courseTitle.trim() : '';
    const lessonTitle = typeof body.lessonTitle === 'string' ? body.lessonTitle.trim() : '';

    if (question.length < 3 || question.length > 600) {
      return new Response(JSON.stringify({ error: 'Please enter a clear question (3-600 chars).' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Per-user hourly rate limit check via persisted ai_messages
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { data: convRows } = await dbClient
      .from('ai_conversations')
      .select('id')
      .eq('user_id', userData.user.id);
    const convIds = (convRows || []).map((c) => c.id as string);
    if (convIds.length > 0) {
      const { count } = await dbClient
        .from('ai_messages')
        .select('id', { count: 'exact', head: true })
        .in('conversation_id', convIds)
        .eq('role', 'user')
        .gte('created_at', oneHourAgo);

      if ((count ?? 0) >= MAX_REQUESTS_PER_HOUR) {
        return new Response(
          JSON.stringify({
            error: 'Hourly study helper limit reached. Please wait a few minutes before asking another question.',
          }),
          {
            status: 429,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
    }

    // Ensure or create conversation belonging to the authenticated user
    let conversationId = typeof body.conversationId === 'string' ? body.conversationId.trim() : '';
    if (conversationId) {
      const { data: ownedConv } = await dbClient
        .from('ai_conversations')
        .select('id')
        .eq('id', conversationId)
        .eq('user_id', userData.user.id)
        .maybeSingle();
      if (!ownedConv) conversationId = '';
    }

    if (!conversationId) {
      const title = courseTitle ? `${courseTitle} Study Help` : 'Digital Skills Study Session';
      const { data: newConv, error: convErr } = await dbClient
        .from('ai_conversations')
        .insert({
          user_id: userData.user.id,
          conversation_title: title.slice(0, 120),
        })
        .select('id')
        .single();
      if (convErr || !newConv) {
        throw new Error(convErr?.message || 'Could not initialize AI conversation.');
      }
      conversationId = newConv.id as string;
    }

    const ai = new GoogleGenAI({
      apiKey: geminiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });

    const contextLine = [courseTitle, lessonTitle].filter(Boolean).join(' — ');
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: contextLine
        ? `Course context: ${contextLine}\nLearner question: ${question}`
        : question,
      config: {
        systemInstruction:
          'You are a concise, encouraging digital skills tutor for youth in Zamfara State, Nigeria. Keep answers practical, beginner-friendly, and under 180 words.',
      },
    });

    const answer = (response.text || '').trim();
    if (!answer) {
      throw new Error('The AI tutor returned an empty response. Please try again.');
    }

    await dbClient.from('ai_messages').insert([
      {
        conversation_id: conversationId,
        role: 'user',
        message_content: question,
      },
      {
        conversation_id: conversationId,
        role: 'assistant',
        message_content: answer,
      },
    ]);

    return new Response(JSON.stringify({ answer, conversationId }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to generate study response.';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
