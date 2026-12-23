import type { AuthUser } from "../modules/auth/auth.interface.ts";

declare global {
  namespace NodeJS {
    interface ProcessEnv {
      [key: string]: string | undefined;
    }
  }

  namespace Express {
    interface Request {
      user?: AuthUser;
      rawBody?: Buffer;
    }
  }

}

declare module "node:http" {
  interface IncomingMessage {
    rawBody?: Buffer;
  }
}

export {};
