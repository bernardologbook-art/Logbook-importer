/* Fill these in after registering the app with Google and Microsoft (see SETUP.md).
   They are public identifiers, not secrets. Leave a provider empty to hide it. */
window.CFG = {
  google: {
    android: { clientId: "621957881116-47sj652193uf1mofubbhjrrne6o9qec2.apps.googleusercontent.com", redirect: "com.pilotlogbook.app:/oauth2redirect" },
    ios:     { clientId: "", redirect: "" }   /* redirect = com.googleusercontent.apps.<IOS_CLIENT_ID_PREFIX>:/oauth2redirect */
  },
  microsoft: {
    clientId: "",
    redirect: "com.pilotlogbook.app://auth"
  }
supabase: { url: "", anonKey: "" }};
