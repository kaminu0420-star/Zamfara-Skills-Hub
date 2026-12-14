import { GoogleGenAI } from '@google/genai';
import { createClient } from '@supabase/supabase-js';

interface NetlifyEvent {
  httpMethod: string;
  headers: Record<string, string | undefined>;
  body: string | null;
}

const MAX_REQUESTS_PER_HOUR = 20;
const memoryRateWindow = new Map<string, number[]>();

function isMemoryRateLimited(userId: string): boolean {
  const now = Date.now();
  const windowStart = now - 60 * 60 * 1000;
  const recent = (memoryRateWindow.get(userId) || []).filter((ts) => ts >= windowStart);
  if (recent.length >= MAX_REQUESTS_PER_HOUR) {
    memoryRateWindow.set(userId, recent);
    return true;
  }
  recent.push(now);
  memoryRateWindow.set(userId, recent);
  return false;
}

export async function handler(event: NetlifyEvent) {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  const authHeader = event.headers.authorization || event.headers.Authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return {
      statusCode: 401,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Authentication required.' }),
    };
  }

  const normalizeUrl = (raw?: string) =>
    (raw || '')
      .trim()
      .replace(/\/(rest|auth|storage|functions)\/v1\/?$/i, '')
      .replace(/\/+$/, '');
  const normalizeKey = (raw?: string) =>
    (raw || '')
      .trim()
      .replace(/^(key|bearer)\s+/i, '')
      .trim();

  const supabaseUrl = normalizeUrl(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);
  const supabaseAnonKey = normalizeKey(
    process.env.SUPABASE_ANON_KEY ||
      process.env.SUPABASE_PUBLISHABLE_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  );
  const serviceRoleKey = normalizeKey(
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY
  );

  let userId = 'anonymous';
  const dbClient =
    supabaseUrl && serviceRoleKey
      ? createClient(supabaseUrl, serviceRoleKey, {
          auth: { autoRefreshToken: false, persistSession: false },
        })
      : null;

  if (supabaseUrl && supabaseAnonKey) {
    const token = authHeader.slice('Bearer '.length).trim();
    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data, error } = await authClient.auth.getUser(token);
    if (error || !data.user) {
      return {
        statusCode: 401,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Invalid or expired session.' }),
      };
    }
    userId = data.user.id;
  } else {
    return {
      statusCode: 503,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Authentication service is not configured.' }),
    };
  }

  const apiKey = process.env.GEMINI_API_KEY || '';
  if (!apiKey) {
    return {
      statusCode: 503,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Gemini AI API key is not configured on the server.' }),
    };
  }

  try {
    const parsed = JSON.parse(event.body || '{}') as {
      question?: string;
      courseTitle?: string;
      lessonTitle?: string;
      conversationId?: string;
    };
    const question = typeof parsed.question === 'string' ? parsed.question.trim() : '';
    const courseTitle = typeof parsed.courseTitle === 'string' ? parsed.courseTitle.trim() : '';
    const lessonTitle = typeof parsed.lessonTitle === 'string' ? parsed.lessonTitle.trim() : '';

    if (question.length < 3 || question.length > 600) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Question must be 3–600 characters.' }),
      };
    }

    if (dbClient) {
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const { data: convRows } = await dbClient
        .from('ai_conversations')
        .select('id')
        .eq('user_id', userId);
      const convIds = (convRows || []).map((c) => c.id as string);
      if (convIds.length > 0) {
        const { count } = await dbClient
          .from('ai_messages')
          .select('id', { count: 'exact', head: true })
          .in('conversation_id', convIds)
          .eq('role', 'user')
          .gte('created_at', oneHourAgo);

        if ((count ?? 0) >= MAX_REQUESTS_PER_HOUR) {
          return {
            statusCode: 429,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              error: 'Hourly AI study helper limit reached. Please try again shortly.',
            }),
          };
        }
      }
    } else if (isMemoryRateLimited(userId)) {
      return {
        statusCode: 429,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          error: 'Hourly AI study helper limit reached. Please try again shortly.',
        }),
      };
    }

    let conversationId = typeof parsed.conversationId === 'string' ? parsed.conversationId.trim() : '';
    if (dbClient) {
      if (conversationId) {
        const { data: ownedConv } = await dbClient
          .from('ai_conversations')
          .select('id')
          .eq('id', conversationId)
          .eq('user_id', userId)
          .maybeSingle();
        if (!ownedConv) conversationId = '';
      }
      if (!conversationId) {
        const title = courseTitle ? `${courseTitle} Study Help` : 'Digital Skills Study Session';
        const { data: newConv } = await dbClient
          .from('ai_conversations')
          .insert({
            user_id: userId,
            conversation_title: title.slice(0, 120),
          })
          .select('id')
          .single();
        conversationId = (newConv?.id as string | undefined) || '';
      }
    }

    const ai = new GoogleGenAI({
      apiKey,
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
      return {
        statusCode: 502,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'The AI tutor returned an empty response.' }),
      };
    }

    if (dbClient && conversationId) {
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
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answer, conversationId: conversationId || undefined }),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to generate AI study response.';
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: message }),
    };
  }
}
