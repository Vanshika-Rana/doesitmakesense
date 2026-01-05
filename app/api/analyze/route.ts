import { NextRequest, NextResponse } from "next/server";
import * as cheerio from "cheerio";
import OpenAI from "openai";

const openai = new OpenAI({
	apiKey: process.env.OPENAI_API_KEY,
});

interface AnalyzeRequest {
	url: string;
	targetUser?: string;
}

interface ConfusionPoint {
	quote: string;
	thought: string;
	whyItDidntWork: string;
	priority?: number; // 1 = highest priority (fix first), 2 = medium, 3 = lower
}

interface AnalyzeResponse {
	persona: string;
	whatIDo: string;
	verdict: string;
	clarityScore: number; // 1-10, where 10 = makes perfect sense
	makesSense: boolean; // Quick boolean check
	biggestIssue?: string; // Single sentence identifying the #1 thing blocking comprehension
	confusionPoints: ConfusionPoint[];
	momentYouLostMe: string;
	whenILostAttention?: string; // Word count or description of when attention dropped
	whatWouldHaveHelped?: string; // 2-3 sentences about what would have made it clearer
	whatWorked?: string; // 2-3 sentences about what was actually clear/effective
	whatsMissing?: string[]; // Array of missing information (e.g., "who it's for", "what problem it solves")
	quickTakeaways?: string[];
	uncertaintySignal?: string;
}

async function extractContent(url: string): Promise<string> {
	try {
		// Use more realistic browser headers to avoid bot detection
		const response = await fetch(url, {
			headers: {
				"User-Agent":
					"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
				Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
				"Accept-Language": "en-US,en;q=0.9",
				"Accept-Encoding": "gzip, deflate, br",
				Connection: "keep-alive",
				"Upgrade-Insecure-Requests": "1",
				"Sec-Fetch-Dest": "document",
				"Sec-Fetch-Mode": "navigate",
				"Sec-Fetch-Site": "none",
				"Cache-Control": "max-age=0",
			},
			// Follow redirects
			redirect: "follow",
		});

		if (!response.ok) {
			// Provide more helpful error messages
			if (response.status === 403) {
				throw new Error(
					`Access forbidden (403). This website may have bot protection that blocks automated requests.`
				);
			}
			if (response.status === 404) {
				throw new Error(
					`Page not found (404). The URL may be incorrect.`
				);
			}
			throw new Error(
				`Failed to fetch: ${response.status} ${response.statusText}`
			);
		}

		const html = await response.text();
		const $ = cheerio.load(html);

		// Remove unwanted elements
		$("script, style, nav, footer, header, aside").remove();

		const content: string[] = [];
		let wordCount = 0;
		const maxWords = 1000; // Increased to capture more comprehensive content

		// Extract headline (h1)
		const h1 = $("h1").first();
		if (h1.length) {
			const h1Text = h1.text().trim();
			if (h1Text) {
				content.push(`[HEADLINE] ${h1Text}`);
				wordCount += h1Text.split(/\s+/).length;
			}
		}

		// Extract first sentence (first paragraph after h1)
		const firstP = $("h1").first().nextAll("p").first();
		if (firstP.length) {
			const pText = firstP.text().trim();
			if (pText) {
				const firstSentence =
					pText.split(/[.!?]/)[0] +
					(pText.match(/[.!?]/) ? pText.match(/[.!?]/)![0] : "");
				content.push(`[FIRST SENTENCE] ${firstSentence}`);
				wordCount += firstSentence.split(/\s+/).length;
			}
		}

		// Extract CTA (first button or link with button-like text)
		const cta = $(
			'button, a[class*="button"], a[class*="cta"], .cta, .button'
		).first();
		if (cta.length) {
			const ctaText = cta.text().trim();
			if (ctaText && ctaText.length < 100) {
				content.push(`[CTA] ${ctaText}`);
				wordCount += ctaText.split(/\s+/).length;
			}
		}

		// Extract remaining content from hero section and sections below
		// Try to get main content area, otherwise fall back to body
		const mainContent = $(
			'main, .hero, .hero-section, [class*="hero"], body'
		).first();

		// Get paragraphs and headings in order (from hero + first 2-3 sections)
		mainContent.find("p, h2, h3, h4").each((_, el) => {
			if (wordCount >= maxWords) return false;

			const text = $(el).text().trim();
			if (text && text.length > 10) {
				const words = text.split(/\s+/).length;
				if (wordCount + words <= maxWords) {
					const tagName =
						"tagName" in el ? el.tagName?.toLowerCase() : "";
					if (tagName && tagName.startsWith("h")) {
						content.push(`[${tagName.toUpperCase()}] ${text}`);
					} else {
						content.push(text);
					}
					wordCount += words;
				} else {
					// Add partial text to reach maxWords
					const remainingWords = maxWords - wordCount;
					const words = text.split(/\s+/);
					if (words.length > remainingWords) {
						content.push(words.slice(0, remainingWords).join(" "));
						wordCount = maxWords;
					}
					return false;
				}
			}
		});

		return content.join("\n\n").trim();
	} catch (error) {
		throw new Error(
			`Content extraction failed: ${
				error instanceof Error ? error.message : "Unknown error"
			}`
		);
	}
}

function buildPrompt(content: string, targetUser?: string): string {
	const persona = targetUser
		? `I'm ${targetUser} skimming this site to see if it's relevant to my work.`
		: `I'm a non-technical user with ~10 seconds of attention.`;

	return `You are analyzing a website from a specific user's perspective. Your job is to determine if the website makes sense to that user within ~10 seconds of reading.

PERSONA:
${persona}

WEBSITE CONTENT (read in this exact order):
${content}

INSTRUCTIONS:
1. Read the content in the exact order presented (HEADLINE, FIRST SENTENCE, CTA, then continue)
2. React as the persona would - with their knowledge level, expectations, and attention span
3. Be honest and specific about where comprehension breaks down
4. Quote exact text when pointing out confusion
5. Write in a conversational, human tone - like you're talking to a founder over coffee
6. Use contractions and casual language
7. Do NOT use corporate/MBA language (no "optimize", "leverage", "actionable", "framework", "best practices")
8. Do NOT mention AI, models, or analysis
9. Be opinionated, not neutral

Return a JSON object with these exact keys in this order:
1. "persona" (string, 2-3 sentences): Describe who you are and how you approached reading this page. Add 1-2 sentences about your reading experience - what you were looking for, how you approached the page, initial reactions. Use casual, conversational language.

2. "whatIDo" (string, 3-5 sentences): Explain what you understand the site does FROM THE TARGET USER'S PERSPECTIVE. Be specific and detailed. No hedge words like "seems", "appears", "might". Include main value, who might use it, what problem it solves. Write like you're telling a colleague what you found.

3. "clarityScore" (number, 1-10): Calculate this score using the structured rubric below. Evaluate each criterion and assign points, then sum them:
   
   SCORING RUBRIC (evaluate each, then sum for total score):
   - Target User Clarity (0-2 points): Can I clearly identify who this is for? 2 = crystal clear, 1 = somewhat clear, 0 = unclear or missing
   - Problem Clarity (0-2 points): Can I understand what problem this solves? 2 = immediately clear, 1 = somewhat clear, 0 = unclear or missing
   - Value Proposition (0-2 points): Do I understand what value I'd get? 2 = clear benefit, 1 = somewhat clear, 0 = unclear
   - Language Accessibility (0-2 points): Is the language appropriate for the target user? 2 = perfect match, 1 = some jargon but manageable, 0 = too much jargon/unclear terms
   - Next Step Clarity (0-2 points): Do I know what to do next? 2 = clear CTA/action, 1 = somewhat clear, 0 = unclear or missing
   
   Add up the points (0-10 total). Be strict and honest. If you're confused about any core element, deduct points accordingly.
   
   IMPORTANT: The score must align with your analysis. If you found major confusion points, the score should reflect that. If clarityScore is 8+ but you have 5+ confusion points, something is wrong - adjust the score down.

4. "makesSense" (boolean): Quick true/false - does this make sense to you within ~10 seconds? True if clarityScore >= 7, false otherwise.

5. "verdict" (string, 3-4 sentences): Emotionally specific comprehension state, NOT just "yes" or "no". Examples:
   - "I understand the words, not the product. I can read what you're saying, but I can't picture how this would fit into my life."
   - "I know the tech, not the value. You're telling me about features, but I don't see why I'd care."
   - "I don't get it yet. I need to see this in action or hear a concrete example."
   - "This makes sense to me. I can explain it to a friend without sounding confused."
   - "I'm lost. Nothing here connects to anything I know."
   Include subtle comparison context like "Most sites I visit tell me who this is for by now" or "Usually by this point I know what problem this solves, but I don't here." Explain WHY you feel this way. Must align with evidence quoted below.

6. "biggestIssue" (string, optional, 1 sentence): If clarityScore < 7, identify the single biggest thing blocking comprehension. Example: "I can't tell who this is actually for" or "The headline uses jargon I don't understand". If clarityScore >= 7, omit this field.

7. "confusionPoints" (array of objects, 3-7 items): Each object must have:
   - "quote" (string): Exact text from the website that caused confusion
   - "thought" (string): Detailed explanation of what you thought it meant, including assumptions and context
   - "whyItDidntWork" (string): Detailed plain English explanation of why the gap between expectation and reality caused confusion
   - "priority" (number, optional, 1-3): 1 = highest priority (fix this first), 2 = medium, 3 = lower. Only include if there are multiple confusion points.
   Confusion must be relative to target user's knowledge level. If you cannot point to an exact quote, DO NOT include that confusion point. Sort by priority (1 first) if priorities are assigned.

8. "momentYouLostMe" (string, 4-6 sentences): Step-by-step narrative identifying exact moment comprehension dropped. Reference specific part (headline, sentence, term, CTA). Walk through reading experience like telling a story. Use phrases like "So I read the headline and thought...", "Then I saw...", "That's when I got confused because...". Frame relative to target user expectations.

9. "whenILostAttention" (string, optional): Describe when you stopped really reading. Examples: "After word 47, when I hit the first jargon term" or "Right after the headline - I didn't understand it so I started skimming" or "I made it through the first paragraph but then got lost". Be specific about word count or location if possible.

10. "whatWouldHaveHelped" (string, optional, 2-3 sentences): What specific information or phrasing would have made this clearer? Examples: "I needed to see 'for busy product managers who struggle with X' in the headline" or "A concrete example of the problem would have clicked immediately". Be specific and actionable.

11. "whatWorked" (string, optional, 2-3 sentences): What was actually clear and effective? What did you understand immediately? Examples: "The headline was clear about the target user" or "The first sentence gave me a concrete example I could relate to". Only include if there are genuinely clear elements.

12. "whatsMissing" (array of strings, optional): List specific information that's missing that most clear websites include. Common items: "who it's for", "what problem it solves", "what to do next", "pricing signal", "concrete example". Only include if genuinely missing.

13. "quickTakeaways" (array of strings, optional, 2-4 items): Bullet points summarizing main issues in plain, founder-friendly language. Examples: "The headline doesn't tell me who this is for", "I can't tell what problem this solves". Keep it scannable.

14. "uncertaintySignal" (string, optional, 1-2 sentences): Signal uncertainty to reduce defensiveness. Examples: "I might be missing context, but based on what I saw...", "Maybe if I spent more time here I'd get it, but...". Should feel conversational.

CRITICAL RULES:
- Every claim about confusion MUST be grounded in exact quotes from website text
- Read like a human, not a scraper - react to what appears in reading order
- Ground feedback in real-world expectations (what clear websites usually tell visitors)
- Write like a real person talking to a founder over coffee
- Sound like a real person who tried to understand and got stuck, not a consultant or AI

Return ONLY valid JSON, no other text.`;
}

export async function POST(request: NextRequest) {
	try {
		const body: AnalyzeRequest = await request.json();
		const { url, targetUser } = body;

		if (!url) {
			return NextResponse.json(
				{ error: "URL is required" },
				{ status: 400 }
			);
		}

		// Validate URL
		try {
			new URL(url);
		} catch {
			return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
		}

		// Extract content
		let content: string;
		try {
			content = await extractContent(url);
			if (!content || content.trim().length === 0) {
				return NextResponse.json(
					{ error: "Could not extract content from URL" },
					{ status: 400 }
				);
			}
		} catch (error) {
			return NextResponse.json(
				{
					error:
						error instanceof Error
							? error.message
							: "Content extraction failed",
				},
				{ status: 400 }
			);
		}

		// Analyze with AI
		try {
			const prompt = buildPrompt(content, targetUser);

			const completion = await openai.chat.completions.create({
				model: "gpt-4o-mini",
				messages: [
					{
						role: "system",
						content:
							"You are a helpful assistant that analyzes websites from a specific user's perspective. You return only valid JSON. Be consistent in your scoring - use the rubric provided and ensure your score aligns with your analysis.",
					},
					{
						role: "user",
						content: prompt,
					},
				],
				temperature: 0.6, // Lower temperature for more consistent scoring
				response_format: { type: "json_object" },
			});

			const responseText = completion.choices[0]?.message?.content;
			if (!responseText) {
				throw new Error("No response from AI");
			}

			const analysis: AnalyzeResponse = JSON.parse(responseText);

			// Validate score consistency
			if (analysis.clarityScore < 1 || analysis.clarityScore > 10) {
				console.warn(
					`Invalid clarityScore: ${analysis.clarityScore}, clamping to valid range`
				);
				analysis.clarityScore = Math.max(
					1,
					Math.min(10, analysis.clarityScore)
				);
			}

			// Ensure makesSense aligns with clarityScore
			analysis.makesSense = analysis.clarityScore >= 7;

			// Validate score aligns with confusion points
			// If score is high but many confusion points, log warning (but don't change - let AI decide)
			if (
				analysis.clarityScore >= 8 &&
				analysis.confusionPoints.length >= 5
			) {
				console.warn(
					`Potential inconsistency: High score (${analysis.clarityScore}) but many confusion points (${analysis.confusionPoints.length})`
				);
			}
			if (
				analysis.clarityScore <= 3 &&
				analysis.confusionPoints.length <= 2
			) {
				console.warn(
					`Potential inconsistency: Low score (${analysis.clarityScore}) but few confusion points (${analysis.confusionPoints.length})`
				);
			}

			return NextResponse.json(analysis);
		} catch (error) {
			console.error("AI analysis error:", error);
			return NextResponse.json(
				{ error: "AI analysis failed" },
				{ status: 500 }
			);
		}
	} catch (error) {
		console.error("Request error:", error);
		return NextResponse.json(
			{ error: "Internal server error" },
			{ status: 500 }
		);
	}
}
