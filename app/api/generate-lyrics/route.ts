import { NextResponse } from 'next/server';

// Interface for structured Afrobeat lyrics
interface AfrobeatLyrics {
  title: string;
  verse1: string[];
  preChorus: string[];
  chorus: string[];
  verse2: string[];
  outro: string[];
}

// Fallback lyric generation engine in case LLM keys are not configured
function generateProceduralLyrics(love: number, unity: number, resolve: number): AfrobeatLyrics {
  // Select keywords and vibes based on dominant sliders
  const isLoveDominant = love >= unity && love >= resolve;
  const isUnityDominant = unity >= love && unity >= resolve;
  
  let title = "Anthem of the Free Souls";
  let verse1: string[] = [];
  let preChorus: string[] = [];
  let chorus: string[] = [];
  let verse2: string[] = [];
  let outro: string[] = [];

  if (isLoveDominant) {
    title = "Sweet Love and Liberty";
    verse1 = [
      "Sun dey shine on the Lagos lagoon o",
      "I see the light in your beautiful eyes",
      "Under the canopy, sweet palm wine under the moon o",
      "This love we share, it no get compromise",
      "My sweet baby, make we waka hand in hand",
      "True connection na the pride of the land"
    ];
    preChorus = [
      "Hear the drum, e dey beat for your chest",
      "With you my love, we go pass every test",
      "No shaking, no worry o"
    ];
    chorus = [
      "Sweet love, sweet fire, e dey burn for my soul!",
      "One love, one nation, we are making it whole!",
      "Together we dance, together we rise",
      "Love na the key, no more room for lies!",
      "Aya-ya, make we celebrate love today!",
      "Aya-ya, nothing fit drive us away!"
    ];
    verse2 = [
      "From the East to the West, we dey sing this song",
      "No space for hatred, here we all belong",
      "Beautiful African rhythms dey pulse in our veins",
      "Washing away all the sorrow and pains",
      "Hold me close make we feel the bassline drop",
      "This sweet rhythm, e no go ever stop"
    ];
    outro = [
      "True love go win, no shaking o",
      "Sweet union, no breaking o",
      "One love, one resolve, forever and a day!"
    ];
  } else if (isUnityDominant) {
    title = "One Voice, One Nation";
    verse1 = [
      "Many tongues, but our heartbeat is one o",
      "From the north hills to the southern sea",
      "A new dawn has broken, the dark nights are done o",
      "This is the rhythm of our history",
      "No more division, we are breaking the wall",
      "Standing together, we never fit fall"
    ];
    preChorus = [
      "Clap your hands, let the shekere sound",
      "We are standing on a solid ground",
      "One people, one rhythm, one flow!"
    ];
    chorus = [
      "One voice, one nation, one beautiful sound!",
      "Together we stand, letting harmony bound!",
      "Under the sun, we are building our home",
      "No matter the distance, we never shall roam!",
      "Waka together, no shaking, no fear!",
      "The message of brotherhood is ringing so clear!"
    ];
    verse2 = [
      "The drums of our fathers are beating in sync",
      "We are closer to glory than you fit think",
      "Hand in hand, let the children go play",
      "A brighter tomorrow starts right from today",
      "We rise above the struggles and standard fights",
      "United we stand, shining our golden lights"
    ];
    outro = [
      "One love, one nation o",
      "Beautiful celebration o",
      "Soro Soke! Speak unity today!"
    ];
  } else {
    // Democratic Resolve Dominant
    title = "Soro Soke (Voices Unchained)";
    verse1 = [
      "The wind is blowing, the youth are awake",
      "We are holding the banner of a bright new day",
      "No more silence for our future's sake",
      "Truth is the path and we know the way",
      "Democracy na our collective pride",
      "With righteousness, we have nothing to hide"
    ];
    preChorus = [
      "The drum is beating a freedom sound",
      "Our power is here, in the people found",
      "Stand up tall, make your voice be known!"
    ];
    chorus = [
      "Soro Soke! Speak out, let them hear your voice!",
      "Power to the streets, we have made our choice!",
      "Justice and freedom go rule on this land",
      "Firm and resolved, hand in hand we stand!",
      "No shaking, no folding, we stand for our right!",
      "Our democratic resolve is shining so bright!"
    ];
    verse2 = [
      "They thought we would slumber, they thought we would bend",
      "But the power of the people has no end",
      "Through peaceful marches and voting cards",
      "We guard our nation, we stand as guards",
      "From the delta waters to the savannah breeze",
      "We represent freedom, and we do it with ease"
    ];
    outro = [
      "The resolve is strong, no shaking o",
      "A new nation, we are making o",
      "Democracy forever, the people have spoken!"
    ];
  }

  // Inject nuances based on other weights
  if (love > 40 && !isLoveDominant) {
    chorus.splice(2, 0, "Sweet love dey fuel our collective resolve!");
  }
  if (unity > 40 && !isUnityDominant) {
    verse2.splice(2, 0, "Brotherhood and sisterhood na our solid base!");
  }

  return { title, verse1, preChorus, chorus, verse2, outro };
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { love = 50, unity = 50, resolve = 50 } = body;

    // Validate inputs
    const loveWeight = Math.min(100, Math.max(0, Number(love)));
    const unityWeight = Math.min(100, Math.max(0, Number(unity)));
    const resolveWeight = Math.min(100, Math.max(0, Number(resolve)));

    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;

    const systemPrompt = `You are a legendary Afrobeat songwriter and cultural icon (inspired by Fela Kuti, Burna Boy, and standard West African anthems).
Your task is to write the lyrics for a high-energy, uplifting, and deep Afrobeat anthem based on three thematic sliders:
1. Love (Theme weight: ${loveWeight}/100) - Celebrating human connection, romantic love, passion, and beauty.
2. Unity (Theme weight: ${unityWeight}/100) - Celebrating regional brotherhood, ethnic diversity, pulling together, and peace.
3. Democratic Resolve (Theme weight: ${resolveWeight}/100) - Celebrating social justice, speaking truth to power ("Soro Soke" style), transparency, citizen engagement, and voting rights.

The song MUST have the infectious rhythmic cadence of Afrobeat, utilizing syncopated phrasing, West African Pidgin English expressions (like "No shaking", "Soro Soke", "E go better", "Waka together", "Make we build", "Power to the people"), and standard English.

You MUST respond with a strict, valid JSON object only. Do NOT surround the JSON with markdown code blocks (e.g. \`\`\`json ... \`\`\`), backticks, or any introductory text. Just the raw JSON object.

The JSON schema must strictly be:
{
  "title": "A highly punchy, inspiring Afrobeat title",
  "verse1": ["Line 1", "Line 2", "Line 3", "Line 4", "Line 5", "Line 6"],
  "preChorus": ["Line 1", "Line 2", "Line 3", "Line 4"],
  "chorus": ["Line 1", "Line 2", "Line 3", "Line 4", "Line 5", "Line 6"],
  "verse2": ["Line 1", "Line 2", "Line 3", "Line 4", "Line 5", "Line 6"],
  "outro": ["Line 1", "Line 2", "Line 3", "Line 4"]
}`;

    const userPrompt = `Generate a custom Afrobeat song with weights: Love = ${loveWeight}%, Unity = ${unityWeight}%, Democratic Resolve = ${resolveWeight}%. Generate now.`;

    // 1. Try Gemini API if key is present
    if (geminiKey) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              contents: [{
                parts: [{
                  text: `${systemPrompt}\n\nUser Request: ${userPrompt}`
                }]
              }],
              generationConfig: {
                responseMimeType: 'application/json',
                temperature: 0.8,
              }
            })
          }
        );

        if (response.ok) {
          const data = await response.json();
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            const parsed = JSON.parse(cleanJsonString(text));
            return NextResponse.next({
              headers: { 'Access-Control-Allow-Origin': '*' }
            });
            // Let's directly return the parsed JSON safely
            return NextResponse.json(parsed);
          }
        }
      } catch (err) {
        console.error("Gemini API call failed, falling back:", err);
      }
    }

    // 2. Try OpenAI API if key is present
    if (openaiKey) {
      try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${openaiKey}`
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt }
            ],
            response_format: { type: 'json_object' },
            temperature: 0.8,
          })
        });

        if (response.ok) {
          const data = await response.json();
          const text = data.choices?.[0]?.message?.content;
          if (text) {
            const parsed = JSON.parse(cleanJsonString(text));
            return NextResponse.json(parsed);
          }
        }
      } catch (err) {
        console.error("OpenAI API call failed, falling back:", err);
      }
    }

    // 3. Fallback to procedural generator if no keys work
    const fallbackLyrics = generateProceduralLyrics(loveWeight, unityWeight, resolveWeight);
    return NextResponse.json(fallbackLyrics);

  } catch (error: any) {
    console.error("API Error:", error);
    return NextResponse.json(
      { error: "Failed to generate lyrics", details: error.message },
      { status: 500 }
    );
  }
}

// Utility to strip common AI markdown wrapper elements
function cleanJsonString(str: string): string {
  let cleaned = str.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.substring(7);
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.substring(3);
  }
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.substring(0, cleaned.length - 3);
  }
  return cleaned.trim();
}
