// ---- WorkTrack configuration ----
// Demo mode (default): data is stored in this browser only, with sample employees.
// Live mode: create a free Firebase project, enable Google sign-in + Firestore,
// paste your web-app config below and set enabled:true. See README.md.
window.TM_CONFIG = {
  appName: 'WorkTrack',
  weeklyTargetHours: 40,
  // Anyone signing in with these emails becomes a manager (Analytics for the whole team).
  managerEmails: ['scalehype1226@gmail.com'],
  firebase: {
    enabled: false,
    config: {
      apiKey: '', authDomain: '', databaseURL: '', projectId: '', appId: ''
    }
  }
};
