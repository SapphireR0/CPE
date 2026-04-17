const appJson = require('./app.json');

const backendUrl = process.env.BACKEND_URL || 'http://58.8.171.24:4000';

module.exports = {
  ...appJson,
  expo: {
    ...appJson.expo,
    extra: {
      ...appJson.expo.extra,
      backendUrl,
    },
  },
};
