// Vercel serverless function: GET /api/health (shows whether email/CRM delivery is configured)
import { healthEndpoint } from '../server/lib/handler.js';

export default healthEndpoint;
