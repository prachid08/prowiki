import { Configuration, LogLevel } from "@azure/msal-browser";

// Redirect URIs are dynamic so the app works on both production (https://proai)
// and local dev (http://localhost:8080). Both origins must be registered as
// "Single-page application" redirect URIs in Microsoft Entra ID / Azure App Registration.
const origin = window.location.origin;

export const msalConfig: Configuration = {
  auth: {
    clientId: "e574dc38-f1e3-44b9-a324-ea60e0281e44",
    authority: "https://login.microsoftonline.com/3ea8e2e3-b689-433f-a923-46244b2cde0a",
    redirectUri: `${origin}/auth/callback`,
    postLogoutRedirectUri: origin,
    // Keep auth on the host where sign-in started (localhost vs proai).
    navigateToLoginRequestUrl: false,
  },
  cache: {
    cacheLocation: "localStorage",
    storeAuthStateInCookie: false,
  },
  system: {
    loggerOptions: {
      loggerCallback: (level, message, containsPii) => {
        if (containsPii) return;
        switch (level) {
          case LogLevel.Error:
            console.error(message);
            break;
          case LogLevel.Warning:
            console.warn(message);
            break;
          default:
            break;
        }
      },
      logLevel: LogLevel.Warning,
    },
  },
};

export const loginRequest = {
  scopes: ["User.Read", "openid", "profile", "email"],
};

export const graphConfig = {
  graphMeEndpoint: "https://graph.microsoft.com/v1.0/me",
};
