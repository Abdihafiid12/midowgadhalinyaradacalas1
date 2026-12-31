import { env } from 'cloudflare:workers';
import { httpServerHandler } from 'cloudflare:node';
import mongoose from 'mongoose/lib/index.js';
import { databaseScope, registerModels } from './models/index.js';

let application;
async function getHandler() {
  if (!application) {
    application = import('./app.js').then(({ createApp }) => {
      const app = createApp();
      app.listen(3000);
      return httpServerHandler({ port: 3000 });
    });
  }
  return application;
}

export default {
  async fetch(request, bindings, context) {
    if (!env.MONGO_URI || !env.JWT_SECRET) {
      return Response.json({ message: 'Application configuration is missing' }, { status: 503 });
    }
    const connection = mongoose.createConnection(env.MONGO_URI, { autoIndex: false });
    try {
      await connection.asPromise();
      registerModels(connection);
      return await databaseScope.run(connection, async () => {
        const handler = await getHandler();
        const response = await handler.fetch(request, bindings, context);
        const body = await response.arrayBuffer();
        return new Response(body, { status: response.status, headers: response.headers });
      });
    } finally {
      await connection.close();
    }
  },
};
