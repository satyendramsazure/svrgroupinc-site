// Vercel serverless function: POST /api/contact ("Send a message" form)
import { formEndpoint } from '../server/lib/handler.js';

export default formEndpoint('contact');
