import { MongoClient } from 'mongodb';
import { makeApp } from './app.js';

const env = process.env;
const needed = ['MONGODB_URI', 'ADMIN_USER', 'ADMIN_PASSWORD', 'TOKEN_SECRET'];
const missing = needed.filter((k) => !env[k]);
if (missing.length) {
  console.error('Missing environment variables: ' + missing.join(', '));
  process.exit(1);
}
if (env.TOKEN_SECRET.length < 32) {
  console.error('TOKEN_SECRET must be at least 32 characters');
  process.exit(1);
}

const client = new MongoClient(env.MONGODB_URI);
await client.connect();
const app = await makeApp(client.db(env.DB_NAME || 'kawthar_garden'), env);
const port = env.PORT || 4000;
app.listen(port, () => console.log('Server is running on port ' + port));
