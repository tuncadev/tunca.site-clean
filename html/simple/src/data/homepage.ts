// Editorial summaries grounded in each named case's English summary and focus.
// Engineering considerations are framed as concerns, never invented decisions/outcomes.
// This set is filtered to Python-stack projects for the homepage's Engineering depth slider.
export const depthSelections = [
  { slug: "pardus-voice-assistant", label: "Desktop AI", problem: "Make voice useful beyond transcription.", responsibility: "Speech recognition, intent interpretation, desktop actions and privacy-aware confirmations.", consideration: "The boundary between recognizing a request and acting on the desktop.", markers: ["Speech recognition", "Desktop actions", "Confirmations"] },
  { slug: "hr-manager", label: "AI recruitment", problem: "Compare a candidate honestly against a specific role.", responsibility: "CV parsing, vacancy comparison and role-specific suitability feedback.", consideration: "Producing useful feedback without turning it into an automated hiring decision.", markers: ["Parse CVs", "Compare vacancies", "Score suitability"] },
  { slug: "product-translator", label: "Python automation", problem: "Translate content without breaking its structure.", responsibility: "A CLI for selected product JSON fields, with exact key and path selection and document-structure preservation.", consideration: "Change the selected content while retaining the document around it.", markers: ["Select fields", "Translate content", "Preserve structure"] },
  { slug: "sitepeeker", label: "Site research", problem: "Turn a WordPress site's REST data into research-ready files.", responsibility: "Exporting metadata, content types, taxonomies and endpoint schemas into Markdown.", consideration: "Reading a site's structure through its REST API without touching the site itself.", markers: ["Inspect REST API", "Export content", "Generate Markdown"] },
  { slug: "pdf-reader", label: "Document processing", problem: "Extract usable text from PDFs that resist parsing.", responsibility: "Layered native parsing with OCR fallback for malformed or image-based documents.", consideration: "Falling back to OCR only when native extraction cannot recover the text.", markers: ["Native parsing", "OCR fallback", "Batch extraction"] },
];
export const workingApproach = [
  { title: "Maintainable by the next person.", text: "Reusable components and usable editing tools make a platform easier to own over time.", slug: "checkmarx", evidence: "Reusable Gutenberg & ACF blocks" },
  { title: "Clear boundaries. Connected systems.", text: "Keep responsibilities clear where interfaces meet business operations and integrations.", slug: "maruderm", evidence: "Headless commerce implementation" },
  { title: "A precise tool for the job.", text: "Choose technology around the task, with explicit controls over what changes and what stays intact.", slug: "product-translator", evidence: "Selected-field JSON translation" },
];
