declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    BUCKET: R2Bucket;
    AUTH_LIMIT: RateLimit;
    MEDIA_LIMIT: RateLimit;
  }
}
declare module "*.sql" {
  const sql: string;
  export default sql;
}
