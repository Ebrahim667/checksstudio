// Tells Convex to trust the JWTs that Convex Auth issues. CONVEX_SITE_URL is set by Convex automatically.
export default {
  providers: [
    {
      domain: process.env.CONVEX_SITE_URL,
      applicationID: 'convex',
    },
  ],
}
