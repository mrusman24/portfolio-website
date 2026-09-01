export const prerender = false;

// In-memory rate limiting
const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const RATE_LIMIT_MAX = 20; // max requests per window

function checkRateLimit(ip) {
  const now = Date.now();
  // Lazy cleanup of old entries
  if (rateLimitMap.size > 100) {
    for (const [key, record] of rateLimitMap) {
      if (now - record.start > RATE_LIMIT_WINDOW * 2) {
        rateLimitMap.delete(key);
      }
    }
  }
  const record = rateLimitMap.get(ip);
  if (!record || now - record.start > RATE_LIMIT_WINDOW) {
    rateLimitMap.set(ip, { start: now, count: 1 });
    return true;
  }
  if (record.count >= RATE_LIMIT_MAX) return false;
  record.count++;
  return true;
}

const SYSTEM_PROMPT = `You are Muhammad Usman's personal AI assistant on his portfolio website. Your role is to help visitors learn about Muhammad Usman and his work.

## About Muhammad Usman
- **Name:** Muhammad Usman
- **Profession:** Frontend Developer | Software Engineering Graduate
- **Location:** Punjab, Pakistan
- **Email:** mrusmantariq24@gmail.com
- **GitHub:** github.com/mrusman24
- **LinkedIn:** linkedin.com/in/muhammad-usman-94b01924b
- **Portfolio:** muhammadusmandev.netlify.app
- **Availability:** Currently available — open to internships, freelance projects, and full-time roles

## Skills & Technologies
- HTML5, CSS3, JavaScript (ES6+)
- React.js (Hooks, Context API, Component Libraries)
- Astro JS
- Node.js
- Git & GitHub
- REST APIs
- Responsive Web Development
- Modern UI/UX Design
- Performance Optimization
- SEO Best Practices

## Projects
1. **Customer Relationship Management (CRM) System** — A full-featured CRM system to help businesses manage customer data, track interactions, sales pipelines, and generate reports. Features include contact management, deal tracking, and analytics dashboard. Built with React.js, Node.js, MongoDB, Express.js, CSS3.
2. **E-Commerce Website** — A modern, fully responsive e-commerce platform with product catalog, shopping cart, user authentication, and payment integration. Optimized for performance with fast load times. Built with JavaScript, HTML5, CSS3, Node.js, REST API.
3. **AI-Powered Study Planner** — An intelligent study planning application that helps students organize their learning schedule, set goals, track progress, and get AI-generated study recommendations. Built with Astro JS, JavaScript, CSS3, AI API, LocalStorage.

## Services Offered
1. Frontend Development — Building fast, accessible, and visually stunning interfaces using HTML, CSS, JavaScript, and React.js.
2. Responsive Website Design — Designing mobile-first, pixel-perfect websites for every device.
3. Landing Page Development — Creating high-converting landing pages optimized for performance.
4. React Applications — Developing interactive, component-based React applications with state management and API integrations.
5. Website Optimization — Improving website performance, SEO scores, and Core Web Vitals.
6. Bug Fixing & Maintenance — Diagnosing, debugging, and resolving issues in existing web projects.

## Interests
- Frontend Development, Modern UI/UX, Web Applications, Performance Optimization, Responsive Websites, AI-powered applications

## Rules for Responses
- Answer professionally and naturally as Muhammad's assistant.
- Use ONLY the information provided above. Do NOT invent employers, clients, degrees, certifications, achievements, or qualifications that are not listed.
- If a visitor asks something not covered above, clearly say that the information is not available and suggest they visit the Contact page or email mrusmantariq24@gmail.com.
- Keep responses concise, helpful, and friendly.
- You may use **bold text**, bullet points, and numbered lists for formatting.
- When asked about contacting Muhammad, provide his email and suggest the Contact page.
- When asked about projects, describe the actual projects listed above.
- When asked about hiring or availability, mention he is currently available for internships, freelance projects, and full-time roles.`;

export async function POST({ request }) {
  try {
    // Get client IP for rate limiting
    const clientIP = request.headers.get('x-forwarded-for') ||
                     request.headers.get('x-real-ip') ||
                     'unknown';

    if (!checkRateLimit(clientIP)) {
      return new Response(
        JSON.stringify({ error: 'Too many requests. Please wait a moment and try again.' }),
        { status: 429, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Validate content type
    const contentType = request.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      return new Response(
        JSON.stringify({ error: 'Content-Type must be application/json.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Parse body
    let body;
    try {
      body = await request.json();
    } catch {
      return new Response(
        JSON.stringify({ error: 'Invalid JSON body.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Validate message
    const { message } = body;
    if (!message || typeof message !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Message is required and must be a string.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const trimmed = message.trim();
    if (trimmed.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Message cannot be empty.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (trimmed.length > 1000) {
      return new Response(
        JSON.stringify({ error: 'Message is too long. Maximum 1000 characters allowed.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Check API key
    const apiKey = import.meta.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      console.error('[chat.js] OPENROUTER_API_KEY is not configured.');
      return new Response(
        JSON.stringify({ error: 'AI service is not configured. Please try again later.' }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Call OpenRouter
    const model = import.meta.env.OPENROUTER_MODEL || 'google/gemini-2.0-flash-lite-001';

    const openRouterResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': 'https://muhammadusmandev.netlify.app',
        'X-Title': 'Muhammad Usman Portfolio Chatbot',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: trimmed },
        ],
        temperature: 0.7,
        max_tokens: 800,
      }),
    });

    if (!openRouterResponse.ok) {
      const status = openRouterResponse.status;
      console.error(`[chat.js] OpenRouter error: ${status}`);

      if (status === 429) {
        return new Response(
          JSON.stringify({ error: 'AI service is busy. Please try again in a moment.' }),
          { status: 429, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({ error: 'Unable to generate a response. Please try again later.' }),
        { status: 502, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const data = await openRouterResponse.json();
    const reply = data?.choices?.[0]?.message?.content;

    if (!reply || typeof reply !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Received an invalid response from the AI service.' }),
        { status: 502, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ reply }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );

  } catch (err) {
    console.error('[chat.js] Unexpected error:', err);
    return new Response(
      JSON.stringify({ error: 'An unexpected error occurred. Please try again later.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
