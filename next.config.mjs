const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"),
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "media-src 'self' blob:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "base-uri 'self'",
    ].join("; "),
  },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  experimental: {
    serverComponentsExternalPackages: ["argon2", "@vladmandic/face-api", "@tensorflow/tfjs", "@tensorflow/tfjs-backend-wasm"],
    // Make sure argon2's prebuilt native binaries are shipped with every serverless function.
    outputFileTracingIncludes: {
      "/**/*": ["./node_modules/argon2/**/*", "./node_modules/node-gyp-build/**/*", "./node_modules/@phc/format/**/*"],
      // Face-matching model files and WebAssembly are read from disk at runtime.
      "/api/loans": [
        "./node_modules/@vladmandic/face-api/dist/face-api.node-wasm.js",
        "./node_modules/@vladmandic/face-api/model/ssd_mobilenetv1*",
        "./node_modules/@vladmandic/face-api/model/face_landmark_68_model*",
        "./node_modules/@vladmandic/face-api/model/face_recognition_model*",
        "./node_modules/@tensorflow/tfjs-backend-wasm/dist/*.wasm",
      ],
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
