import packageJson from "@/package.json"

/**
 * Get the current version from package.json
 * This automatically reads from package.json, so any version changes there
 * will be reflected throughout the application
 */
export function getAppVersion(): string {
  return packageJson.version
}

/**
 * Get app name from package.json
 */
export function getAppName(): string {
  return packageJson.name
}


