/** @type {import('next').NextConfig} */
const { version } = require('./package.json');

const withPWA = require('next-pwa')({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
  register: true,
  skipWaiting: true,
});

const nextConfig = {
  reactStrictMode: true,
  // Versão do app disponível no cliente via process.env.NEXT_PUBLIC_APP_VERSION
  // (ver src/version.ts). Fonte única: campo "version" do package.json.
  env: {
    NEXT_PUBLIC_APP_VERSION: version,
  },
};

module.exports = withPWA(nextConfig);
