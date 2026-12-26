// Saves the latest results of the named questions to data/raw/<name>.json (never committed).
// Run: node --env-file=.env scripts/fetch-questions.mjs <name> <slug> [slug...]
import { get, save } from './lib/api.mjs';
const [name, ...slugs] = process.argv.slice(2);
save(name, await get('/questions/results?language=ko&slugs=' + slugs.join(',')));
