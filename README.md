# doesitmakesense

Does this website make sense to a normal human in ~10 seconds?

A small, opinionated web app that analyzes website clarity from a specific user's perspective.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create a `.env.local` file in the root directory:

```
OPENAI_API_KEY=your_openai_api_key_here
```

3. Run the development server:

```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

1. Paste a website URL in the input field
2. Optionally specify a target user (e.g., "Frontend developers", "Product managers at B2B SaaS")
3. Click "check clarity" to analyze the website
4. Review the analysis results

## Tech Stack

-   **Framework:** Next.js 16 (App Router)
-   **Styling:** Tailwind CSS v3
-   **Language:** TypeScript
-   **HTML Parsing:** Cheerio
-   **AI:** OpenAI API (GPT-4o-mini)

## Project Structure

```
app/
  page.tsx              # Main page with form and results
  layout.tsx            # Root layout
  globals.css           # Global styles with Tailwind
  api/
    analyze/
      route.ts          # API route for analysis
```
