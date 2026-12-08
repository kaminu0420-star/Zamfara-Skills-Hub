import { GoogleGenAI } from '@google/genai';
import { createClient } from '@supabase/supabase-js';

interface NetlifyEvent {
  httpMethod: string;
  headers: Record<string, string | undefined>;
  body: string | null;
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

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const supabaseAnonKey =
    process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';

  if (supabaseUrl && supabaseAnonKey) {
    const token = authHeader.slice('Bearer '.length).trim();
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) {
      return {
        statusCode: 401,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Invalid or expired session.' }),
      };
    }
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
    };
    const question = typeof parsed.question === 'string' ? parsed.question.trim() : '';
    if (question.length < 3 || question.length > 600) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Question must be 3–600 characters.' }),
      };
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });

    const contextLine = [parsed.courseTitle, parsed.lessonTitle].filter(Boolean).join(' — ');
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

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answer: (response.text || '').trim() }),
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
