export default {
  e2e: {
    baseUrl: 'http://127.0.0.1:5173',
    video: true,
    videoCompression: false, // Don't over-compress, keep pristine quality
    videosFolder: 'cypress/videos',
    screenshotsFolder: 'cypress/screenshots',
    viewportWidth: 1280,
    viewportHeight: 800,
    defaultCommandTimeout: 10000,
    setupNodeEvents(on, config) {
      on('before:browser:launch', (browser = {}, launchOptions) => {
        if (browser.family === 'chromium') {
          launchOptions.args.push('--window-size=1280,800');
          launchOptions.args.push('--disable-gpu-sandbox');
        }
        return launchOptions;
      });
    },
  },
};
