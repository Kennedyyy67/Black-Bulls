// Vercel Function: the whole GovPath API (Express) behind /api/*.
// vercel.json rewrites /api/(.*) here; Express still sees the original path.
import app from "../backend/src/app.js";

export default app;
