// Vercel serverless function: POST /api/pitch ("Submit a business plan" form, deck ≤ 4 MB)
import { formEndpoint } from '../server/lib/handler.js';

export default formEndpoint('pitch');
